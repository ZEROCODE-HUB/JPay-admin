import { describe, expect, it } from "vitest";
import { MOTIVO_ACTIVAR_SIN_COMISION, puedeTransicionar } from "./cliente-estados";

const ctx = { tieneCuenta: false, hasMovimientos: false };

describe("activar un cliente preactivado", () => {
  it("sin comisión no se activa y el motivo dice dónde cargarla", () => {
    const r = puedeTransicionar("preactivado", "activado", { ...ctx, hasComision: false });
    expect(r).toEqual({ ok: false, motivo: MOTIVO_ACTIVAR_SIN_COMISION });
    expect(MOTIVO_ACTIVAR_SIN_COMISION).toContain("Carga de comisiones");
  });

  it("con comisión se activa aunque todavía no tenga CLABE", () => {
    expect(puedeTransicionar("preactivado", "activado", { ...ctx, hasComision: true })).toEqual({
      ok: true,
    });
  });
});
