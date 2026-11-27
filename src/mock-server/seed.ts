import type { ConfiguracionDto, RolEquipoDto } from "@/api";

export interface UsuarioEquipoSemilla {
  id: string;
  nombre: string;
  correo: string;
  contrasena: string;
  rol: RolEquipoDto;
  activo: boolean;
}

// TODO: reemplazar por GET /admin/usuarios y POST /admin/sesion del backend; la contraseña nunca viaja ni se guarda en el frontend (specs-backend/admin/BACKEND.md §2 y §3, SPEC 20).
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

// TODO: reemplazar por GET /admin/configuracion del backend (specs-backend/admin/BACKEND.md §4); los montos de zonas y el horario son de ejemplo (pendientes P3 y P4).
export const CONFIGURACION_DEMO: ConfiguracionDto = Object.freeze({
  pedidos: { horaInicio: "08:00", horaFin: "11:00", entregaInmediataMin: "35-45" },
  franjas: [
    { id: "franja-1200", inicio: "12:00", fin: "12:30", activa: true },
    { id: "franja-1230", inicio: "12:30", fin: "13:00", activa: true },
    { id: "franja-1300", inicio: "13:00", fin: "13:30", activa: true },
    { id: "franja-1330", inicio: "13:30", fin: "14:00", activa: true },
    { id: "franja-1400", inicio: "14:00", fin: "14:30", activa: false },
  ],
  zonas: [
    { id: "zona-chiclayo", nombre: "Chiclayo (cercado)", costoCentimos: 500, activa: true },
    {
      id: "zona-jose-leonardo-ortiz",
      nombre: "José Leonardo Ortiz",
      costoCentimos: 600,
      activa: true,
    },
    { id: "zona-la-victoria", nombre: "La Victoria", costoCentimos: 600, activa: true },
  ],
  puntosRecojo: [
    {
      id: "recojo-local-centro",
      nombre: "Local Ambrosía · Centro",
      direccion: "Dirección por definir",
      estado: "activo",
    },
    {
      id: "recojo-2",
      nombre: "Punto de recojo 2",
      direccion: "Próximamente",
      estado: "proximamente",
    },
    {
      id: "recojo-3",
      nombre: "Punto de recojo 3",
      direccion: "Próximamente",
      estado: "proximamente",
    },
  ],
  metodosPago: [
    { id: "yape", nombre: "Yape", nota: "Pago con captura de pantalla.", activo: true },
    { id: "plin", nombre: "Plin", nota: "Pago con captura de pantalla.", activo: true },
    {
      id: "transferencia",
      nombre: "Transferencia",
      nota: "Transferencia a cuenta con captura de la operación.",
      activo: true,
    },
  ],
});
