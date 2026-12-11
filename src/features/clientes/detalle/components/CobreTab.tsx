import { toast } from "sonner";
import { Badge, BtnOutline, BtnPrimary } from "@/components/portal-shell";
import { useCobreCliente } from "@/hooks/useCobre";
import { formatDateTime } from "@/shared/format";
import { KybCobreForm } from "@/shared/ui/kyb-cobre";
import { SectionCard } from "./SectionCard";
import { ConexionCobreSection } from "./ConexionCobreSection";
import { EstadosCuentaSection } from "./EstadosCuentaSection";
import { ConexionTarjetaSection } from "./ConexionTarjetaSection";
import { usePaisConModulos } from "@/shared/modulos-pais";
import { InfoTip } from "@/shared/ui/info-tip";
import { brand } from "@/brand/brand";

const ALTA: Record<string, { label: string; tone: "success" | "warn" | "danger" | "neutral" }> = {
  enviando: { label: "Enviando", tone: "warn" },
  processing: { label: "En revisión (KYB)", tone: "warn" },
  approved: { label: "Aprobado", tone: "success" },
  rejected: { label: "Rechazado", tone: "danger" },
  failed: { label: "Con error", tone: "danger" },
  error_envio: { label: "No enviado", tone: "danger" },
};

const avisar = (e: unknown) => toast.error((e as Error).message);

/**
 * Conexiones del cliente con los proveedores (solo las hace un administrador):
 * - Cobros con tarjeta (Ecart Pay): una conexión por comercio.
 * - Cuenta SPEI (Cobre), modelo mixto: su cuenta Cobre propia conectada con sus claves, o el alta
 *   como Subcliente de la plataforma (datos KYB, Cobre Balance y CLABE).
 */
export function CobreTab({ legajo }: { legajo: string }) {
  const c = useCobreCliente(legajo);
  const a = c.alta.data;
  const bloqueado = !!a?.alta && ["enviando", "processing", "approved"].includes(a.alta.estado);
  const pais = usePaisConModulos();

  return (
    <div className="space-y-4">
      {pais.modulos.pagos_proveedor && <ConexionTarjetaSection legajo={legajo} />}
      <ConexionCobreSection legajo={legajo} />
      <EstadosCuentaSection legajo={legajo} />
      <SectionCard title="Alta en Cobre (Subcliente)">
        {c.alta.isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : c.alta.error ? (
          <p className="text-sm text-danger-600">{(c.alta.error as Error).message}</p>
        ) : a ? (
          <div className="space-y-3 text-sm">
            {a.instanciaPropia ? (
              <p>
                El comercio opera con{" "}
                <span className="font-medium">su propia instancia de Cobre</span>: no lleva
                Subcliente bajo {brand.name}.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {a.alta ? (
                    <>
                      <Badge tone={ALTA[a.alta.estado]?.tone ?? "neutral"}>
                        {ALTA[a.alta.estado]?.label ?? a.alta.estado}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {a.alta.subcliente_externo_id ?? "sin id"} · enviado{" "}
                        {formatDateTime(a.alta.created_at)} · actualizado{" "}
                        {formatDateTime(a.alta.updated_at)}
                      </span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">Todavía no se envió el alta.</span>
                  )}
                  <InfoTip>
                    Estado del alta del comercio como Subcliente en Cobre. Se actualiza con los
                    avisos (webhooks) de Cobre, con la revisión automática de pendientes cada pocos
                    minutos o al tocar «Consultar estado».
                  </InfoTip>
                </div>
                {a.alta?.motivo && <p className="text-danger-600">{a.alta.motivo}</p>}
                {a.alta?.motivo?.includes("G005") && (
                  <p className="rounded-md border border-border p-3">
                    Cobre todavía no tiene activada la función de Subclientes en la cuenta de{" "}
                    {brand.name}, así que esta alta no se puede completar. Si el cliente ya tiene su
                    propia cuenta en Cobre, conéctala arriba en «Cuenta Cobre propia del cliente»
                    con «Conectar cuenta».
                  </p>
                )}
                {a.alta?.revocado_at && (
                  <div className="rounded-md border border-danger-200 p-3">
                    <p className="text-danger-600">
                      Cobre rechazó el alta el {formatDateTime(a.alta.revocado_at)}, después de
                      aprobarla (revisión de cumplimiento)
                      {a.alta.revocado_motivo ? `: ${a.alta.revocado_motivo}` : ""}. Sus cuentas
                      siguen operando; consulta con el KAM qué hacer.
                    </p>
                    {!a.alta.revocado_revisado && (
                      <BtnOutline
                        className="mt-2"
                        disabled={c.revocadoRevisado.isPending}
                        onClick={() =>
                          c.revocadoRevisado.mutate(undefined, {
                            onSuccess: () => toast.success("Marcado como revisado"),
                            onError: avisar,
                          })
                        }
                      >
                        Marcar como revisado
                      </BtnOutline>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {!bloqueado && (
                    <BtnPrimary
                      disabled={a.faltan.length > 0 || c.enviar.isPending}
                      onClick={() =>
                        c.enviar.mutate(undefined, {
                          onSuccess: (r) => toast.success(`Alta enviada: ${r.resultado}`),
                          onError: avisar,
                        })
                      }
                    >
                      {c.enviar.isPending
                        ? "Enviando…"
                        : a.alta
                          ? "Enviar un alta nueva"
                          : "Enviar alta a Cobre"}
                    </BtnPrimary>
                  )}
                  {a.alta?.subcliente_externo_id && (
                    <BtnOutline
                      disabled={c.consultar.isPending}
                      onClick={() =>
                        c.consultar.mutate(undefined, {
                          onSuccess: (r) => toast.success(`Estado: ${r.resultado}`),
                          onError: avisar,
                        })
                      }
                    >
                      {c.consultar.isPending ? "Consultando…" : "Consultar estado"}
                    </BtnOutline>
                  )}
                </div>
              </>
            )}
            {a.cuenta && (
              <p>
                Cobre Balance <span className="font-mono">{a.cuenta.cuenta_externa_id}</span> ·
                CLABE <span className="font-mono">{a.cuenta.clabe ?? "—"}</span>{" "}
                <Badge tone={a.cuenta.conectividad === "connected" ? "success" : "warn"}>
                  {a.cuenta.conectividad ?? "sin dato"}
                </Badge>{" "}
                <InfoTip>
                  Conectividad del Cobre Balance del comercio según Cobre: solo opera SPEI cuando
                  dice «connected». Se guarda al crear la cuenta o al consultar su saldo en Cobre.
                </InfoTip>
              </p>
            )}
          </div>
        ) : null}
      </SectionCard>

      <SectionCard title="Datos KYB para Cobre">
        {c.kyb.isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : c.kyb.error ? (
          <p className="text-sm text-danger-600">{(c.kyb.error as Error).message}</p>
        ) : c.kyb.data ? (
          <KybCobreForm
            key={c.kyb.dataUpdatedAt}
            empresa={c.kyb.data.empresa}
            personas={c.kyb.data.personas}
            faltan={bloqueado || a?.instanciaPropia ? [] : a?.faltan}
            soloLectura={bloqueado}
            onGuardarEmpresa={async (e) => {
              await c.guardarEmpresa(e);
              toast.success("Datos guardados");
            }}
            onGuardarPersona={async (p) => {
              await c.guardarPersona(p);
              toast.success("Persona agregada");
            }}
            onBorrarPersona={c.borrarPersona}
            onError={(m) => toast.error(m)}
          />
        ) : null}
      </SectionCard>
    </div>
  );
}
