import { USUARIOS_EQUIPO_DEMO } from "../seed";

const contrasenasDeSesion = new Map<string, string>();

export function registrarContrasena(usuarioId: string, contrasena: string): void {
  contrasenasDeSesion.set(usuarioId, contrasena);
}

export function olvidarContrasenas(): void {
  contrasenasDeSesion.clear();
}

export function contrasenaCorrecta(usuarioId: string, contrasena: string): boolean {
  // TODO: el backend compara con hashContrasena (Argon2id) en POST /admin/sesion (specs-backend/admin/BACKEND.md §3).
  const registrada = contrasenasDeSesion.get(usuarioId);
  if (registrada !== undefined) return registrada === contrasena;
  const semilla = USUARIOS_EQUIPO_DEMO.find(({ id }) => id === usuarioId);
  return semilla !== undefined && semilla.contrasena === contrasena;
}
