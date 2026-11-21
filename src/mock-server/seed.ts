import type { RolEquipoDto } from "@/api";

export interface UsuarioEquipoSemilla {
  id: string;
  nombre: string;
  correo: string;
  contrasena: string;
  rol: RolEquipoDto;
  activo: boolean;
}

// TODO: reemplazar por GET /admin/usuarios y POST /admin/sesion del backend; la contraseña nunca viaja ni se guarda en el frontend (SPEC 20).
export const USUARIOS_EQUIPO_DEMO: readonly UsuarioEquipoSemilla[] = Object.freeze([
  {
    id: "usuario-administrador",
    nombre: "Ana Castillo",
    correo: "administrador@ambrosia.com",
    contrasena: "12345",
    rol: "administrador",
    activo: true,
  },
  {
    id: "usuario-cocinero",
    nombre: "Luis Mendoza",
    correo: "cocinero@ambrosia.com",
    contrasena: "12345",
    rol: "cocinero",
    activo: true,
  },
  {
    id: "usuario-repartidor-1",
    nombre: "Pedro Silva",
    correo: "repartidor1@ambrosia.com",
    contrasena: "12345",
    rol: "repartidor",
    activo: true,
  },
  {
    id: "usuario-repartidor-2",
    nombre: "Jorge Ruiz",
    correo: "repartidor2@ambrosia.com",
    contrasena: "12345",
    rol: "repartidor",
    activo: true,
  },
  {
    id: "usuario-repartidor-3",
    nombre: "Hugo Vega",
    correo: "repartidor3@ambrosia.com",
    contrasena: "12345",
    rol: "repartidor",
    activo: true,
  },
]);
