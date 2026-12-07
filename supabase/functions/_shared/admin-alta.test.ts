import { assertEquals } from "jsr:@std/assert@1";
import { CORREO_YA_REGISTRADO, errorAltaAdmin } from "./admin-alta.ts";

Deno.test("correo ya registrado (por código) → 409 con mensaje claro", () => {
  assertEquals(errorAltaAdmin({ code: "email_exists", message: "x" }), {
    status: 409,
    error: CORREO_YA_REGISTRADO,
  });
});

Deno.test("correo ya registrado (por mensaje de Supabase) → 409", () => {
  const r = errorAltaAdmin({
    message: "A user with this email address has already been registered",
  });
  assertEquals(r.status, 409);
  assertEquals(r.error, CORREO_YA_REGISTRADO);
});

Deno.test("contraseña débil → mensaje en español", () => {
  const r = errorAltaAdmin({ code: "weak_password", message: "Password should be at least 6" });
  assertEquals(r.status, 400);
  assertEquals(r.error.startsWith("La contraseña"), true);
});

Deno.test("error desconocido → mensaje genérico sin texto en inglés", () => {
  assertEquals(
    errorAltaAdmin({ message: "boom" }).error,
    "No se pudo crear el usuario. Inténtalo de nuevo.",
  );
  assertEquals(errorAltaAdmin(null).status, 400);
});
