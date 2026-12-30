import { useQuery } from "@tanstack/react-query";
import { listEstadosMovimiento, listEstadosPorTipo } from "@/lib/api/roles-permisos";
import type { EstadoMovimiento } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { escribirCacheSesion, leerCacheSesion } from "@/lib/cache-sesion";

// Caché de sesión para catálogos estáticos (atada al usuario), evita un round-trip en cada montaje.
const CACHE_KEY = "estados_movimiento";
const CACHE_TTL = 1000 * 60 * 60; // 1h

/** Catálogo de estados de movimiento (cacheado en la sesión). */
export function useEstadosMovimiento() {
  const { user } = useAuth();
  const usuarioId = user?.id ?? "";
  return useQuery({
    queryKey: ["estados-movimiento", usuarioId],
    queryFn: async () => {
      const cached = leerCacheSesion<EstadoMovimiento>(CACHE_KEY, usuarioId, CACHE_TTL);
      if (cached) return cached;
      const v = await listEstadosMovimiento();
      escribirCacheSesion(CACHE_KEY, usuarioId, v);
      return v;
    },
    staleTime: CACHE_TTL,
  });
}

/** Estados válidos para un tipo de movimiento dado (tabla estados_por_tipo). */
export function useEstadosPorTipo(tipo?: string) {
  return useQuery({
    queryKey: ["estados-por-tipo", tipo ?? "all"],
    queryFn: () => listEstadosPorTipo(tipo),
    staleTime: CACHE_TTL,
  });
}
