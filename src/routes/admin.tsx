import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Users,
  Activity,
  Bell,
  Headphones,
  Shield,
  FileBarChart2,
  BookOpen,
  Puzzle,
  Link2,
  Receipt,
  Code2,
  Settings,
  Cable,
  BellRing,
  UserCog,
  Store,
  MapPinned,
  Repeat,
  FlaskConical,
  PhoneCall,
} from "lucide-react";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import { useDemoMode } from "@/contexts/demo-mode";
import { usePaisConModulos } from "@/shared/modulos-pais";
import { filtrarPorModulo } from "@/shared/pais";
import { RouteSkeleton } from "@/shared/ui/route-skeleton";
import { AdminChatbot } from "@/components/admin-chatbot";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { accesoBackoffice } from "@/lib/acceso-backoffice";
import { SinAccesoPanel } from "@/components/sin-acceso-panel";
import { brand } from "@/brand/brand";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
  pendingComponent: RouteSkeleton,
});

// Cada ítem con `modulo` aparece solo si el país lo tiene prendido (`paises.modulos`).
const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  {
    label: "General",
    icon: Activity,
    items: [
      { to: "/admin/general/usuarios", label: "Usuarios", icon: Users },
      { to: "/admin/general/movimientos", label: "Movimientos", icon: Activity },
      { to: "/admin/general/solicitudes", label: "Solicitudes de contacto", icon: PhoneCall },
      {
        to: "/admin/general/alertas",
        label: "Alertas",
        icon: Bell,
        modulo: "monitoreo_automatico",
      },
    ],
  },
  {
    label: "Comercios",
    icon: Store,
    items: [
      { to: "/admin/comercios/gestion", label: "Gestión de comercios", icon: Store },
      { to: "/admin/comercios/link-pago", label: "Enlaces de pago", icon: Link2 },
      { to: "/admin/comercios/pos", label: "POS físico", icon: MapPinned, modulo: "pos" },
      {
        to: "/admin/comercios/recurrentes",
        label: "Suscripciones y domiciliación",
        icon: Repeat,
        modulo: "suscripciones",
      },
      {
        to: "/admin/comercios/comisiones-jpay",
        label: `Comisiones de ${brand.name}`,
        icon: Receipt,
      },
      { to: "/admin/comercios/apis", label: "APIs externas", icon: Code2 },
    ],
  },
  {
    label: "Administración",
    icon: Shield,
    items: [
      { to: "/admin/administracion/usuarios", label: "Usuarios backoffice", icon: UserCog },
      { to: "/admin/administracion/reportes", label: "Reportes", icon: FileBarChart2 },
      { to: "/admin/administracion/registros", label: "Registros", icon: BookOpen },
      { to: "/admin/administracion/soporte", label: "Soporte", icon: Headphones },
    ],
  },
  {
    label: "Sistema",
    icon: Settings,
    items: [
      { to: "/admin/modulos", label: "Salud de módulos", icon: Puzzle },
      { to: "/admin/configuracion", label: "Integraciones", icon: Cable },
      { to: "/admin/notificaciones", label: "Notificaciones", icon: BellRing },
      { to: "/admin/sistema/pruebas", label: "Herramientas de prueba", icon: FlaskConical },
    ],
  },
  { to: "/admin/incidentes", label: "Comunicación", icon: Bell },
];

function AdminLayout() {
  const pais = usePaisConModulos();
  const nav = useMemo(() => filtrarPorModulo(NAV, pais), [pais]);
  const { role, setRole } = useDemoMode();
  const navigate = useNavigate();
  const { loading, session, admin, adminError, reintentarAdmin, signOut } = useAuth();

  useEffect(() => {
    if (role !== "admin" && role !== "operador") setRole("admin");
  }, [role, setRole]);

  useEffect(() => {
    if (isSupabaseConfigured && !loading && !session) navigate({ to: "/" });
  }, [loading, session, navigate]);

  if (isSupabaseConfigured) {
    if (loading || !session) return <RouteSkeleton />;
    const acceso = accesoBackoffice(admin);
    if (!acceso.ok) {
      return (
        <SinAccesoPanel
          motivo={acceso.motivo}
          error={adminError}
          onReintentar={reintentarAdmin}
          onSalir={() => void signOut().then(() => navigate({ to: "/" }))}
        />
      );
    }
  }

  return (
    <PortalShell nav={nav} title={`Backoffice ${brand.name}`}>
      <Outlet />
      <AdminChatbot />
    </PortalShell>
  );
}
