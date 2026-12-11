import { describe, expect, it, vi } from "vitest";
import { faltaPermisoRetiros } from "./paises";

vi.mock("@/lib/supabase", () => ({ requireSupabase: vi.fn() }));

describe("faltaPermisoRetiros", () => {
  it("marca las conexiones de Ecart Pay sin write_otp", () => {
    expect(faltaPermisoRetiros("ecartpay", ["read_withdrawals"])).toBe(true);
    expect(faltaPermisoRetiros("ecartpay", null)).toBe(true);
    expect(faltaPermisoRetiros("ecartpay", ["write_otp"])).toBe(false);
    expect(faltaPermisoRetiros("cobre", [])).toBe(false);
  });
});
