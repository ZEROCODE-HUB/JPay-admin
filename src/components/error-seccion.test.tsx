import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { ErrorSeccion } from "./error-seccion";

afterEach(cleanup);

function routerConPantallaRota() {
  const raiz = createRootRoute({
    component: () => (
      <div>
        <nav>Menú del panel</nav>
        <Outlet />
      </div>
    ),
  });
  const rota = createRoute({
    getParentRoute: () => raiz,
    path: "/comisiones",
    component: () => {
      throw new Error("The node before which the new node is to be inserted is not a child");
    },
  });
  return createRouter({
    routeTree: raiz.addChildren([rota]),
    history: createMemoryHistory({ initialEntries: ["/comisiones"] }),
    defaultErrorComponent: ErrorSeccion,
  });
}

describe("ErrorSeccion", () => {
  it("un error en una pantalla se muestra dentro de su sección y el menú sigue", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<RouterProvider router={routerConPantallaRota()} />);

    expect(await screen.findByText("Esta sección no se pudo mostrar")).toBeTruthy();
    expect(screen.getByText(/not a child/)).toBeTruthy();
    expect(screen.getByText("Menú del panel")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reintentar/ })).toBeTruthy();
  });
});
