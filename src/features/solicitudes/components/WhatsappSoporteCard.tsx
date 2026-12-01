import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BtnPrimary, Card, Input, Label } from "@/components/portal-shell";
import { requireSupabase } from "@/lib/supabase";

const KEY = ["whatsapp-soporte"] as const;

/**
 * Número de WhatsApp de atención (migración 1080). Con número, los formularios del portal
 * muestran «Enviar por WhatsApp» (abre WhatsApp con el mensaje listo) y una nota con el número.
 * Vacío: los formularios solo dejan la solicitud aquí.
 */
export function WhatsappSoporteCard() {
  const qc = useQueryClient();
  const actual = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc("whatsapp_soporte");
      if (error) throw error;
      return (data as string | null) ?? "";
    },
  });
  const [numero, setNumero] = useState("");
  useEffect(() => {
    if (actual.data !== undefined) setNumero(actual.data);
  }, [actual.data]);

  const guardar = useMutation({
    mutationFn: async () => {
      const { data, error } = await requireSupabase().rpc("whatsapp_soporte_fijar", {
        p_numero: numero,
      });
      if (error) throw new Error(error.message);
      return (data as string | null) ?? "";
    },
    onSuccess: (n) => {
      toast.success(n ? "Número de WhatsApp guardado" : "WhatsApp desactivado");
      setNumero(n);
      void qc.invalidateQueries({ queryKey: KEY });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <Card className="mb-6">
      <div className="flex items-start gap-3">
        <MessageCircle className="mt-0.5 shrink-0 text-success" size={20} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">WhatsApp de atención</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Con un número, el cliente ve el botón «Enviar por WhatsApp» en los formularios de
            activación y soporte: se abre WhatsApp con su mensaje listo para mandar a este número.
            La solicitud igual queda en esta lista. Déjalo vacío para no mostrarlo.
          </p>
          <form
            className="mt-3 flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              guardar.mutate();
            }}
          >
            <div className="w-64">
              <Label htmlFor="wa-soporte">Número (10 dígitos o con lada de país)</Label>
              <Input
                id="wa-soporte"
                inputMode="tel"
                placeholder="55 1234 5678"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
              />
            </div>
            <BtnPrimary type="submit" disabled={guardar.isPending || actual.isLoading}>
              {guardar.isPending ? "Guardando…" : "Guardar"}
            </BtnPrimary>
            {numero && /^\d{11,15}$/.test(numero) && (
              <a
                className="text-sm font-semibold text-secondary hover:underline"
                href={`https://wa.me/${numero}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Probar enlace
              </a>
            )}
          </form>
        </div>
      </div>
    </Card>
  );
}
