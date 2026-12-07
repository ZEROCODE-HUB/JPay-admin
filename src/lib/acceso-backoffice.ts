import type { AdminUser } from "@/lib/api/types";

/**
 * El panel y el portal de empresas comparten el mismo inicio de sesión (Supabase Auth): una
 * cuenta del portal puede iniciar sesión aquí. Solo entra quien tiene fila activa en
 * `admin_users`; el resto ve por qué no y se le cierra la sesión.
 */
export const TEXTOS_ACCESO = {
  sinUsuario:
    "Esta cuenta no tiene acceso al panel de administración. Si es una cuenta de empresa, entra al portal de empresas. Si eres del equipo, pide a un administrador que te cree un usuario en Administración › Usuarios backoffice.",
  inactivo: "Tu usuario del panel está desactivado. Pide a un administrador que lo active.",
  errorVerificar:
    "No se pudo verificar tu acceso al panel. Revisa tu conexión e inténtalo de nuevo.",
} as const;

export type AccesoBackoffice = { ok: true } | { ok: false; motivo: string };

export function accesoBackoffice(admin: AdminUser | null): AccesoBackoffice {
  if (!admin) return { ok: false, motivo: TEXTOS_ACCESO.sinUsuario };
  if (!admin.activo) return { ok: false, motivo: TEXTOS_ACCESO.inactivo };
  return { ok: true };
}

/** Dos letras para el avatar de la sesión («Ana López» → «AL»). */
export function inicialesDe(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const letras =
    partes.length === 1 ? partes[0].slice(0, 2) : `${partes[0][0]}${partes[partes.length - 1][0]}`;
  return letras.toUpperCase();
}
