import { describe, expect, it } from "vitest";
import type { AdminUser } from "@/lib/api/types";
import { accesoBackoffice, inicialesDe, TEXTOS_ACCESO } from "./acceso-backoffice";

const admin = (o: Partial<AdminUser> = {}): AdminUser => ({
  id: "u1",
  legajo: "ADMIN",
  email: "equipo@jpay.example",
  nombre: "Ana López",
  activo: true,
  rolId: "r1",
  createdAt: "2026-12-01",
  updatedAt: "2026-12-01",
  ...o,
});

describe("accesoBackoffice", () => {
  it("una cuenta del portal (sin fila en admin_users) no entra y se explica por qué", () => {
    expect(accesoBackoffice(null)).toEqual({ ok: false, motivo: TEXTOS_ACCESO.sinUsuario });
  });

  it("un usuario del panel desactivado no entra", () => {
    expect(accesoBackoffice(admin({ activo: false }))).toEqual({
      ok: false,
      motivo: TEXTOS_ACCESO.inactivo,
    });
  });

  it("un usuario del panel activo entra", () => {
    expect(accesoBackoffice(admin())).toEqual({ ok: true });
  });
});

describe("inicialesDe", () => {
  it("toma la primera letra del nombre y del último apellido", () => {
    expect(inicialesDe("Ana María López")).toBe("AL");
  });

  it("con una sola palabra usa sus dos primeras letras", () => {
    expect(inicialesDe("Administrador")).toBe("AD");
  });

  it("sin nombre muestra un signo", () => {
    expect(inicialesDe("  ")).toBe("?");
  });
});
