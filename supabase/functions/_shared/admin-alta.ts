// Mensajes del alta de usuarios del panel (`crear-admin`). El panel y el portal de empresas
// comparten Supabase Auth: un correo que ya se registró en el portal no puede volver a crearse.

export const CORREO_YA_REGISTRADO =
  "Ese correo ya tiene una cuenta (por ejemplo, se registró en el portal de empresas). Para el panel usa otro correo de la persona.";

/** Traduce el error de `auth.admin.createUser` a una respuesta clara en español. */
export function errorAltaAdmin(e: { code?: string; message?: string } | null): {
  status: number;
  error: string;
} {
  const mensaje = e?.message ?? "";
  if (e?.code === "email_exists" || /already (been )?registered/i.test(mensaje)) {
    return { status: 409, error: CORREO_YA_REGISTRADO };
  }
  if (e?.code === "weak_password" || /password/i.test(mensaje)) {
    return {
      status: 400,
      error: "La contraseña no cumple los requisitos: usa al menos 8 caracteres.",
    };
  }
  if (e?.code === "email_address_invalid" || /invalid.*email|email.*invalid/i.test(mensaje)) {
    return { status: 400, error: "El correo no es válido." };
  }
  return { status: 400, error: "No se pudo crear el usuario. Inténtalo de nuevo." };
}
