/**
 * Caché en sessionStorage para catálogos que no cambian durante la sesión.
 * Cada entrada queda atada al usuario que la pidió: otra cuenta en la misma pestaña no la usa.
 * Las listas vacías no se guardan, porque vacío suele ser «esta cuenta no tenía acceso».
 */
const PREFIJO = "cache:";

type Entrada<T> = { t: number; u: string; v: T };

export function leerCacheSesion<T>(clave: string, usuarioId: string, ttlMs: number): T[] | null {
  try {
    const raw = sessionStorage.getItem(PREFIJO + clave);
    if (!raw) return null;
    const e = JSON.parse(raw) as Entrada<T[]>;
    if (e.u !== usuarioId || Date.now() - e.t > ttlMs) return null;
    if (!Array.isArray(e.v) || e.v.length === 0) return null;
    return e.v;
  } catch {
    return null;
  }
}

export function escribirCacheSesion<T>(clave: string, usuarioId: string, v: T[]): void {
  if (v.length === 0) return;
  try {
    const e: Entrada<T[]> = { t: Date.now(), u: usuarioId, v };
    sessionStorage.setItem(PREFIJO + clave, JSON.stringify(e));
  } catch {
    /* sessionStorage no disponible */
  }
}

/** Borra todo lo guardado por la sesión anterior (al cerrar sesión o cambiar de usuario). */
export function borrarCachesSesion(): void {
  try {
    const claves: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(PREFIJO)) claves.push(k);
    }
    for (const k of claves) sessionStorage.removeItem(k);
  } catch {
    /* sessionStorage no disponible */
  }
}
