import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { cambiarEstadoUsuario } from "../../aplicacion/cambiar-estado-usuario";
import { crearUsuario } from "../../aplicacion/crear-usuario";
import { editarUsuario } from "../../aplicacion/editar-usuario";
import { listarUsuarios } from "../../aplicacion/listar-usuarios";
import { crearRepositorioUsuariosFake } from "../fakes/repositorio-usuarios-fake";

const NUEVO = {
  nombre: "Marta Quispe",
  correo: "marta@ambrosia.com",
  contrasena: "contrasena-segura-1",
  rol: "cocinero",
};

describe("casos de uso de usuarios", () => {
  it("listarUsuarios recorta la búsqueda", async () => {
    const repositorio = crearRepositorioUsuariosFake();
    await listarUsuarios(repositorio, { q: "  ana ", pagina: 2 });
    await listarUsuarios(repositorio, { q: "  ", pagina: 1 });
    expect(repositorio.llamadas).toEqual(["listar:ana:2", "listar::1"]);
  });

  it("crearUsuario valida antes de llamar al repositorio", async () => {
    const repositorio = crearRepositorioUsuariosFake();
    await expect(
      crearUsuario(repositorio, { ...NUEVO, contrasena: "corta" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect((await crearUsuario(repositorio, NUEVO)).nombre).toBe("Marta Quispe");
    expect(repositorio.llamadas).toEqual(["crear:marta@ambrosia.com"]);
  });

  it("editarUsuario exige id válido y al menos un cambio", async () => {
    const repositorio = crearRepositorioUsuariosFake();
    await expect(
      editarUsuario(repositorio, "../x", { nombre: "Ana Pérez" }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await expect(editarUsuario(repositorio, "usuario-1", {})).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await editarUsuario(repositorio, "usuario-1", { rol: "repartidor" });
    expect(repositorio.llamadas).toEqual(["editar:usuario-1:rol"]);
  });

  it("cambiarEstadoUsuario valida el id y el valor", async () => {
    const repositorio = crearRepositorioUsuariosFake();
    expect((await cambiarEstadoUsuario(repositorio, "usuario-1", false)).activo).toBe(false);
    await expect(cambiarEstadoUsuario(repositorio, "usuario-1", "no")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(cambiarEstadoUsuario(repositorio, "", true)).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    expect(repositorio.llamadas).toEqual(["estado:usuario-1:false"]);
  });
});
