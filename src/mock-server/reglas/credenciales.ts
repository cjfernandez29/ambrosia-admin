import { USUARIOS_EQUIPO_DEMO } from "../seed";

export function contrasenaCorrecta(usuarioId: string, contrasena: string): boolean {
  // TODO: el backend compara con hashContrasena (Argon2id) en POST /admin/sesion (BACKEND.md §3).
  const semilla = USUARIOS_EQUIPO_DEMO.find(({ id }) => id === usuarioId);
  return semilla !== undefined && semilla.contrasena === contrasena;
}
