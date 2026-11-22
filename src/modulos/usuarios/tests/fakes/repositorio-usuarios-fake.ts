import type { UsuarioEquipo } from "../../dominio/usuario-equipo";
import type { RepositorioUsuarios } from "../../dominio/repositorio-usuarios";

export function crearUsuarioDePrueba(cambios: Partial<UsuarioEquipo> = {}): UsuarioEquipo {
  return {
    id: "usuario-1",
    nombre: "Ana Prueba",
    correo: "ana@ambrosia.com",
    rol: "administrador",
    activo: true,
    creadoEn: "2026-11-21T10:00:00-05:00",
    ...cambios,
  };
}

export interface RepositorioUsuariosFake extends RepositorioUsuarios {
  llamadas: string[];
}

export function crearRepositorioUsuariosFake(): RepositorioUsuariosFake {
  const fake: RepositorioUsuariosFake = {
    llamadas: [],
    async listar(filtro) {
      fake.llamadas.push(`listar:${filtro.q ?? ""}:${filtro.pagina}`);
      return { items: [crearUsuarioDePrueba()], total: 1, pagina: filtro.pagina, tamano: 10 };
    },
    async crear(datos) {
      fake.llamadas.push(`crear:${datos.correo}`);
      return crearUsuarioDePrueba({ nombre: datos.nombre, correo: datos.correo, rol: datos.rol });
    },
    async editar(id, cambios) {
      fake.llamadas.push(`editar:${id}:${Object.keys(cambios).join(",")}`);
      return crearUsuarioDePrueba({ id });
    },
    async cambiarEstado(id, activo) {
      fake.llamadas.push(`estado:${id}:${activo}`);
      return crearUsuarioDePrueba({ id, activo });
    },
  };
  return fake;
}
