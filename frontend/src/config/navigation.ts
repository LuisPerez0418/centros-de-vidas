import {
  LayoutDashboard,
  Users,
  ClipboardList,
  UserCheck,
  Building2,
  CalendarCheck2,
  ShieldCheck,
  Layers,
  LucideIcon,
} from 'lucide-react';
import { RolUsuario } from '../types/auth.types';

export type { RolUsuario };

export interface NavItem {
  nombre: string;
  ruta: string;
  icono: LucideIcon;
  rolesPermitidos: RolUsuario[];
  descripcion?: string;
}

export const NAVIGATION_ITEMS: NavItem[] = [
  {
    nombre: 'Dashboard',
    ruta: '/dashboard',
    icono: LayoutDashboard,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL', 'AUXILIAR', 'AUDITOR'],
  },
  {
    nombre: 'Adultos Mayores',
    ruta: '/adultos-mayores',
    icono: Users,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL', 'AUXILIAR', 'AUDITOR'],
  },
  {
    nombre: 'Valoraciones',
    ruta: '/valoraciones',
    icono: ClipboardList,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL'],
  },
  {
    nombre: 'Seguimiento Mensual',
    ruta: '/seguimiento',
    icono: CalendarCheck2,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL'],
  },
  {
    nombre: 'Gestión de Profesionales',
    ruta: '/profesionales',
    icono: UserCheck,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO'],
  },
  {
    nombre: 'Áreas de Atención',
    ruta: '/areas-atencion',
    icono: Layers,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO'],
  },
  {
    nombre: 'Sedes y Centros',
    ruta: '/centros-vida',
    icono: Building2,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO'],
  },
  {
    nombre: 'Auditoría del Sistema',
    ruta: '/auditoria',
    icono: ShieldCheck,
    rolesPermitidos: ['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'AUDITOR'],
  },
];

export const tieneAccesoModulo = (rolUsuario?: RolUsuario, rolesPermitidos: RolUsuario[] = []): boolean => {
  if (!rolUsuario) return false;
  return rolesPermitidos.includes(rolUsuario);
};
