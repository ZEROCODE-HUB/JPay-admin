import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { Permiso, Recurso } from "@/lib/api/types";
import { usePermisos } from "./permissions";

type AdminMock = { id: string; rolId: string } | null;
let admin: AdminMock = null;
let recursos: Recurso[] = [];
let permisosPorRol: Record<string, Permiso[]> = {};
const listRecursos = vi.fn(async () => recursos);

vi.mock("@/lib/auth", () => ({ useAuth: () => ({ admin }) }));
vi.mock("@/lib/api/roles-permisos", () => ({
  listRecursos: () => listRecursos(),
  getPermisosByRol: async (rolId: string) => permisosPorRol[rolId] ?? [],
}));

const usuarios: Recurso = {
  id: "rec-usuarios",
  codigo: "usuarios",
  nombre: "Usuarios",
  modulo: "general",
};
const leer = (rolId: string): Permiso => ({
  id: `p-${rolId}`,
  rolId,
  recursoId: usuarios.id,
  puedeLeer: true,
  puedeCrear: false,
  puedeModificar: false,
  puedeBorrar: false,
});

function montar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePermisos(), { wrapper });
}

beforeEach(() => {
  sessionStorage.clear();
  listRecursos.mockClear();
});
afterEach(cleanup);

describe("usePermisos", () => {
  it("si antes entró una cuenta que veía los recursos vacíos, el Admin igual ve sus permisos", async () => {
    // Cuenta sin acceso a `recursos` (RLS): la lista llega vacía.
    admin = { id: "u-maestro", rolId: "r-maestro" };
    recursos = [];
    permisosPorRol = { "r-maestro": [leer("r-maestro")] };
    const sinAcceso = montar();
    await waitFor(() => expect(sinAcceso.result.current.isSuccess).toBe(true));
    expect(sinAcceso.result.current.data?.get("usuarios")).toBeUndefined();
    sinAcceso.unmount();

    // En la misma pestaña entra el Admin, que sí lee los recursos.
    admin = { id: "u-admin", rolId: "r-admin" };
    recursos = [usuarios];
    permisosPorRol = { "r-admin": [leer("r-admin")] };
    const deAdmin = montar();
    await waitFor(() => expect(deAdmin.result.current.isSuccess).toBe(true));
    expect(deAdmin.result.current.data?.get("usuarios")?.puedeLeer).toBe(true);
  });

  it("no reutiliza los recursos que guardó otro usuario", async () => {
    admin = { id: "u-1", rolId: "r-1" };
    recursos = [usuarios];
    permisosPorRol = { "r-1": [leer("r-1")], "r-2": [leer("r-2")] };
    const primero = montar();
    await waitFor(() => expect(primero.result.current.isSuccess).toBe(true));
    primero.unmount();
    expect(listRecursos).toHaveBeenCalledTimes(1);

    admin = { id: "u-2", rolId: "r-2" };
    const segundo = montar();
    await waitFor(() => expect(segundo.result.current.isSuccess).toBe(true));
    expect(listRecursos).toHaveBeenCalledTimes(2);
  });

  it("el mismo usuario reutiliza los recursos guardados en la sesión", async () => {
    admin = { id: "u-1", rolId: "r-1" };
    recursos = [usuarios];
    permisosPorRol = { "r-1": [leer("r-1")] };
    const primero = montar();
    await waitFor(() => expect(primero.result.current.isSuccess).toBe(true));
    primero.unmount();

    const segundo = montar();
    await waitFor(() => expect(segundo.result.current.isSuccess).toBe(true));
    expect(listRecursos).toHaveBeenCalledTimes(1);
    expect(segundo.result.current.data?.get("usuarios")?.puedeLeer).toBe(true);
  });
});
