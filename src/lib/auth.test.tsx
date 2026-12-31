import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { AuthProvider, useAuth } from "./auth";

type Cambio = (evento: string, s: Session | null) => void;
const mocks = vi.hoisted(() => ({
  escuchar: null as Cambio | null,
  actual: null as Session | null,
  signOut: vi.fn(async () => ({ error: null })),
}));

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: mocks.actual } }),
      onAuthStateChange: (cb: Cambio) => {
        mocks.escuchar = cb;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      signOut: () => mocks.signOut(),
    },
  },
}));
vi.mock("@/lib/api/admin-users", () => ({
  getAdminUser: async (id: string) => ({ id, rolId: `rol-${id}`, activo: true }),
}));

const sesion = (id: string) => ({ user: { id } }) as unknown as Session;

function Sesion() {
  const { admin, signOut } = useAuth();
  return (
    <>
      <p>{admin ? `admin:${admin.id}` : "sin-admin"}</p>
      <button onClick={() => void signOut()}>Salir</button>
    </>
  );
}

async function montar() {
  const qc = new QueryClient();
  render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <Sesion />
      </AuthProvider>
    </QueryClientProvider>,
  );
  // Que termine la lectura inicial de la sesión (sin sesión) antes de seguir.
  await act(async () => {});
  return qc;
}

async function entrar(id: string) {
  mocks.actual = sesion(id);
  await act(async () => mocks.escuchar?.("SIGNED_IN", mocks.actual));
  await waitFor(() => expect(screen.getByText(`admin:${id}`)).toBeTruthy());
}

beforeEach(() => {
  sessionStorage.clear();
  mocks.actual = null;
});
afterEach(cleanup);

describe("AuthProvider: lo de una sesión no pasa a la siguiente", () => {
  it("al entrar otra cuenta se borran las cachés de la anterior", async () => {
    const qc = await montar();
    await entrar("u-maestro");
    sessionStorage.setItem(
      "cache:recursos",
      JSON.stringify({ t: Date.now(), u: "u-maestro", v: [] }),
    );
    qc.setQueryData(["permisos-guard", "u-maestro", "rol-u-maestro"], new Map());

    await entrar("u-admin");

    expect(sessionStorage.getItem("cache:recursos")).toBeNull();
    expect(qc.getQueryData(["permisos-guard", "u-maestro", "rol-u-maestro"])).toBeUndefined();
  });

  it("al renovar el token del mismo usuario no se borra nada", async () => {
    const qc = await montar();
    await entrar("u-admin");
    sessionStorage.setItem("cache:recursos", "x");
    qc.setQueryData(["permisos-guard", "u-admin", "rol-u-admin"], new Map());

    await entrar("u-admin");

    expect(sessionStorage.getItem("cache:recursos")).toBe("x");
    expect(qc.getQueryData(["permisos-guard", "u-admin", "rol-u-admin"])).toBeDefined();
  });

  it("al cerrar sesión se borran las cachés, sin tocar otras claves", async () => {
    const qc = await montar();
    await entrar("u-admin");
    sessionStorage.setItem("cache:estados_movimiento", "x");
    sessionStorage.setItem("otra-cosa", "y");
    qc.setQueryData(["clientes"], []);

    await act(async () => screen.getByText("Salir").click());

    expect(mocks.signOut).toHaveBeenCalled();
    expect(sessionStorage.getItem("cache:estados_movimiento")).toBeNull();
    expect(sessionStorage.getItem("otra-cosa")).toBe("y");
    expect(qc.getQueryData(["clientes"])).toBeUndefined();
  });
});
