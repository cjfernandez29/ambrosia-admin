import { vi } from "vitest";
import type * as ModuloAutenticacion from "@/modulos/autenticacion";
import type { RolEquipo, UsuarioSesion } from "@/modulos/autenticacion";

const USUARIOS: Record<RolEquipo, UsuarioSesion> = {
  administrador: {
    id: "usuario-administrador",
    nombre: "Ana Castillo",
    correo: "administrador@ambrosia.com",
    rol: "administrador",
    iniciales: "AC",
  },
  cocinero: {
    id: "usuario-cocinero",
    nombre: "Luis Mendoza",
    correo: "cocinero@ambrosia.com",
    rol: "cocinero",
    iniciales: "LM",
  },
  repartidor: {
    id: "usuario-repartidor-1",
    nombre: "Pedro Silva",
    correo: "repartidor1@ambrosia.com",
    rol: "repartidor",
    iniciales: "PS",
  },
};

export const dobles = {
  ruta: "/dashboard",
  usuario: USUARIOS.administrador as UsuarioSesion | null,
  replace: vi.fn<(ruta: string) => void>(),
  cerrarSesion: vi.fn<() => void>(),
};

export function reiniciarDobles(rol: RolEquipo | null = "administrador", ruta = "/dashboard") {
  dobles.ruta = ruta;
  dobles.usuario = rol ? USUARIOS[rol] : null;
  dobles.replace.mockReset();
  dobles.cerrarSesion.mockReset();
}

export const moduloNavegacionFalso = () => ({
  useRouter: () => ({ replace: dobles.replace, push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => dobles.ruta,
});

export async function moduloAutenticacionFalso(
  original: () => Promise<typeof ModuloAutenticacion>,
) {
  return {
    ...(await original()),
    useSesion: () => ({ sesion: null, usuario: dobles.usuario, hidratada: true }),
    useCerrarSesion: () => ({ cerrarSesion: dobles.cerrarSesion, cerrando: false }),
  };
}
