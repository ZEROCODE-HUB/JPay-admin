import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { getPermisosByRol, listRecursos } from "@/lib/api/roles-permisos";
import type { Permiso } from "@/lib/api/types";
import { escribirCacheSesion, leerCacheSesion } from "@/lib/cache-sesion";

export type Accion = "leer" | "crear" | "modificar" | "borrar";

// Caché de sesión de los recursos (atada al usuario) y de la matriz de permisos del rol activo.
const REC_CACHE_KEY = "recursos";
const PERM_TTL = 1000 * 60 * 60; // 1h

type PermMap = Map<string, Permiso>;
type RecursoSlim = { id: string; codigo: string };

async function getRecursosCached(usuarioId: string): Promise<RecursoSlim[]> {
  const cached = leerCacheSesion<RecursoSlim>(REC_CACHE_KEY, usuarioId, PERM_TTL);
  if (cached) return cached;
  const recs = await listRecursos();
  const slim = recs.map((r) => ({ id: r.id, codigo: r.codigo }));
  escribirCacheSesion(REC_CACHE_KEY, usuarioId, slim);
  return slim;
}

/**
 * Matriz de permisos del rol del usuario logueado, indexada por
 * recurso.codigo. La ÚNICA fuente de verdad es la tabla `permisos`:
 * no se hace ningún atajo por nombre de rol.
 */
export function usePermisos() {
  const { admin } = useAuth();
  const usuarioId = admin?.id;
  const rolId = admin?.rolId;
  return useQuery<PermMap>({
    // Usuario y rol en la clave: la matriz de otra sesión nunca se reutiliza.
    queryKey: ["permisos-guard", usuarioId, rolId],
    enabled: !!usuarioId && !!rolId,
    queryFn: async () => {
      const recursos = await getRecursosCached(usuarioId as string);
      const recById = new Map(recursos.map((r) => [r.id, r.codigo]));
      const perms = await getPermisosByRol(rolId as string);
      const map: PermMap = new Map();
      for (const p of perms) {
        const codigo = recById.get(p.recursoId);
        if (codigo) map.set(codigo, p);
      }
      return map;
    },
    staleTime: PERM_TTL,
  });
}

/** Helper: ¿el rol activo puede `accion` sobre el `recurso` (código)? */
export function useCan() {
  const { data, isLoading, isError } = usePermisos();
  const can = (accion: Accion, codigo: string): boolean => {
    if (!data) return false;
    const p = data.get(codigo);
    if (!p) return false;
    if (accion === "leer") return p.puedeLeer;
    if (accion === "crear") return p.puedeCrear;
    if (accion === "modificar") return p.puedeModificar;
    return p.puedeBorrar;
  };
  return { can, isLoading, isError };
}
