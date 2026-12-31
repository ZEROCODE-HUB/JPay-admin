import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getAdminUser } from "@/lib/api/admin-users";
import type { AdminUser } from "@/lib/api/types";
import { borrarCachesSesion } from "@/lib/cache-sesion";

type AuthContextValue = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  /** Fila de admin_users del backoffice para el usuario autenticado (si existe). */
  admin: AdminUser | null;
  /** No se pudo leer la fila de admin_users (red, sesión vencida…): no es «sin acceso». */
  adminError: boolean;
  /** Vuelve a leer la fila de admin_users de la sesión actual. */
  reintentarAdmin: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [adminError, setAdminError] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const activo = useRef(true);
  const queryClient = useQueryClient();
  // `undefined` hasta la primera lectura de la sesión; luego el id del usuario (o null).
  const usuarioActual = useRef<string | null | undefined>(undefined);

  // Lo que dejó otra cuenta (permisos, catálogos, listados) no se le muestra a la siguiente.
  const olvidarSesionAnterior = useCallback(() => {
    borrarCachesSesion();
    queryClient.removeQueries();
  }, [queryClient]);

  const load = useCallback(
    async (s: Session | null) => {
      const nuevoUsuario = s?.user?.id ?? null;
      const previo = usuarioActual.current;
      usuarioActual.current = nuevoUsuario;
      if (previo !== undefined && previo !== nuevoUsuario) {
        olvidarSesionAnterior();
        setAdmin(null);
        if (nuevoUsuario) setLoading(true);
      }
      setSession(s);
      if (!s?.user) {
        setAdmin(null);
        setAdminError(false);
        setLoading(false);
        return;
      }
      const userId = s.user.id;
      try {
        const a = await getAdminUser(userId);
        if (!activo.current) return;
        setAdmin(a);
        setAdminError(false);
      } catch {
        if (!activo.current) return;
        // Un fallo pasajero (p. ej. al renovar el token) no le quita el acceso a quien ya lo tenía.
        setAdmin((prev) => (prev?.id === userId ? prev : null));
        setAdminError(true);
      } finally {
        if (activo.current) setLoading(false);
      }
    },
    [olvidarSesionAnterior],
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    activo.current = true;
    supabase.auth.getSession().then(({ data }) => load(data.session));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      void load(s);
    });

    return () => {
      activo.current = false;
      sub.subscription.unsubscribe();
    };
  }, [load]);

  const reintentarAdmin = useCallback(() => {
    setLoading(true);
    void load(session);
  }, [load, session]);

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    usuarioActual.current = null;
    olvidarSesionAnterior();
    setSession(null);
    setAdmin(null);
    setAdminError(false);
  };

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        user: session?.user ?? null,
        admin,
        adminError,
        reintentarAdmin,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
