import { crearQueryClient } from "@/shared/query-client";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ErrorSeccion } from "@/components/error-seccion";

export const getRouter = () => {
  const queryClient = crearQueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 5 * 60 * 1000,
    defaultPendingMs: 0,
    defaultPendingMinMs: 200,
    defaultErrorComponent: ErrorSeccion,
  });

  return router;
};
