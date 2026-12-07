import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PermissionGuard } from "./permission-guard";

const refetch = vi.fn();
let permisos: Record<string, unknown> = {};

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ admin: { id: "u1", rolId: "r1", activo: true } }),
}));
vi.mock("@/lib/permissions", () => ({
  usePermisos: () => permisos,
}));

afterEach(() => {
  cleanup();
  refetch.mockClear();
});

describe("PermissionGuard", () => {
  it("si no se pudieron leer los permisos muestra el error y Reintentar, no «sin permiso»", () => {
    permisos = {
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("timeout"),
      refetch,
    };
    render(
      <PermissionGuard recurso="usuarios">
        <p>Listado</p>
      </PermissionGuard>,
    );
    expect(screen.getByText("No se pudieron verificar tus permisos")).toBeTruthy();
    expect(screen.queryByText(/No tienes permiso/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Reintentar/ }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("con permiso de lectura muestra la sección", () => {
    permisos = {
      data: new Map([["usuarios", { puedeLeer: true }]]),
      isLoading: false,
      isError: false,
      refetch,
    };
    render(
      <PermissionGuard recurso="usuarios">
        <p>Listado</p>
      </PermissionGuard>,
    );
    expect(screen.getByText("Listado")).toBeTruthy();
  });

  it("sin permiso de lectura dice que no tiene permiso", () => {
    permisos = { data: new Map(), isLoading: false, isError: false, refetch };
    render(
      <PermissionGuard recurso="usuarios">
        <p>Listado</p>
      </PermissionGuard>,
    );
    expect(screen.getByText(/No tienes permiso/)).toBeTruthy();
  });
});
