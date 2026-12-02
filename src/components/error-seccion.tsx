import { useEffect } from "react";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { ErrorCarga } from "@/shared/ui/estado-carga";
import { reportLovableError } from "@/lib/lovable-error-reporting";

/**
 * Error de una pantalla: se muestra dentro de su sección (el menú y las pestañas siguen) en vez
 * de tumbar todo el panel. El detalle queda a la vista para poder reportarlo.
 */
export function ErrorSeccion({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_route_error_component" });
  }, [error]);

  return (
    <ErrorCarga
      titulo="Esta sección no se pudo mostrar"
      error={error}
      onRetry={() => {
        void router.invalidate();
        reset();
      }}
    />
  );
}
