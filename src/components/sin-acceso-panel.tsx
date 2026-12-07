import { LogOut, ShieldAlert } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { ErrorCarga } from "@/shared/ui/estado-carga";
import { TEXTOS_ACCESO } from "@/lib/acceso-backoffice";

/**
 * Sesión iniciada con una cuenta que no es del equipo (p. ej. una cuenta del portal de empresas)
 * o que no se pudo verificar. En lugar del panel vacío con «sin permiso» en cada sección, se
 * explica qué pasa y se ofrece cerrar la sesión.
 */
export function SinAccesoPanel({
  motivo,
  error = false,
  onReintentar,
  onSalir,
}: {
  motivo: string;
  error?: boolean;
  onReintentar: () => void;
  onSalir: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="flex justify-center mb-6">
          <BrandLogo />
        </div>
        {error ? (
          <ErrorCarga titulo={TEXTOS_ACCESO.errorVerificar} onRetry={onReintentar} />
        ) : (
          <>
            <ShieldAlert size={32} className="mx-auto text-amber-600" />
            <h1 className="mt-3 text-lg font-semibold">Sin acceso al panel</h1>
            <p className="mt-2 text-sm text-muted-foreground">{motivo}</p>
          </>
        )}
        <button
          type="button"
          onClick={onSalir}
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <LogOut size={16} /> Cerrar sesión
        </button>
      </div>
    </div>
  );
}
