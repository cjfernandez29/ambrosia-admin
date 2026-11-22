import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaUsuarioEquipoDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";

const usuarios = servidorMock.usuarios;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string, contrasena = "12345") {
  return servidorMock.sesion.iniciar({ correo, contrasena });
}

const NUEVO = {
  nombre: "Marta Quispe",
  correo: "Marta@Ambrosia.com ",
  contrasena: "contrasena-segura-1",
  rol: "cocinero",
};

describe("handlerUsuarios", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y cocinero o repartidor 403", () => {
    expect(error(() => usuarios.listar({}))).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => usuarios.listar({}))).toMatchObject({
        estado: 403,
        codigo: "SIN_PERMISO",
      });
      expect(error(() => usuarios.crear(NUEVO))).toMatchObject({ estado: 403 });
      expect(error(() => usuarios.editar("usuario-cocinero", { nombre: "X Y" }))).toMatchObject({
        estado: 403,
      });
      expect(
        error(() => usuarios.cambiarEstado("usuario-cocinero", { activo: false })),
      ).toMatchObject({
        estado: 403,
      });
    }
  });

  describe("como administrador", () => {
    beforeEach(() => {
      ingresarComo("administrador@ambrosia.com");
    });

    it("lista a los usuarios por nombre sin ninguna contraseña", () => {
      const pagina = usuarios.listar({});
      expect(pagina.total).toBe(5);
      expect(pagina.items.map(({ nombre }) => nombre)).toEqual([
        "Ana Castillo",
        "Hugo Vega",
        "Jorge Ruiz",
        "Luis Mendoza",
        "Pedro Silva",
      ]);
      expect(pagina.items.every((u) => esquemaUsuarioEquipoDto.safeParse(u).success)).toBe(true);
      const texto = JSON.stringify(pagina).toLowerCase();
      expect(texto).not.toContain("contrasena");
      expect(texto).not.toContain("hash");
      expect(texto).not.toContain("12345");
    });

    it("busca por nombre o correo y pagina", () => {
      expect(usuarios.listar({ q: "repartidor2" }).items.map(({ nombre }) => nombre)).toEqual([
        "Jorge Ruiz",
      ]);
      expect(usuarios.listar({ q: "CASTILLO" }).total).toBe(1);
      expect(usuarios.listar({ pagina: 2, tamano: 3 }).items).toHaveLength(2);
      expect(error(() => usuarios.listar({ pagina: 0 }))).toMatchObject({ estado: 422 });
    });

    it("crea un usuario con correo normalizado, activo y sin devolver la contraseña", () => {
      const creado = usuarios.crear(NUEVO);
      expect(creado).toMatchObject({
        nombre: "Marta Quispe",
        correo: "marta@ambrosia.com",
        rol: "cocinero",
        activo: true,
      });
      expect(JSON.stringify(creado)).not.toContain(NUEVO.contrasena);
      expect(usuarios.listar({}).total).toBe(6);
      expect(localStorage.getItem("ambrosia-admin:servidor-mock:v1")).not.toContain(
        NUEVO.contrasena,
      );
    });

    it("el usuario nuevo puede ingresar con su contraseña y no con otra", () => {
      usuarios.crear(NUEVO);
      expect(ingresarComo("marta@ambrosia.com", NUEVO.contrasena).usuario.rol).toBe("cocinero");
      expect(() => ingresarComo("marta@ambrosia.com", "12345")).toThrow();
    });

    it("rechaza correo repetido (409), contraseña corta y datos inválidos (422)", () => {
      expect(
        error(() => usuarios.crear({ ...NUEVO, correo: "COCINERO@ambrosia.com" })),
      ).toMatchObject({
        estado: 409,
        campos: { correo: expect.any(String) },
      });
      expect(error(() => usuarios.crear({ ...NUEVO, contrasena: "corta" }))).toMatchObject({
        estado: 422,
        campos: { contrasena: expect.any(String) },
      });
      expect(error(() => usuarios.crear({ ...NUEVO, correo: "no-es-correo" }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => usuarios.crear({ ...NUEVO, rol: "cajero" }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => usuarios.crear({ ...NUEVO, nombre: "A" }))).toMatchObject({ estado: 422 });
    });

    it("edita nombre, correo y rol conservando lo demás", () => {
      const editado = usuarios.editar("usuario-cocinero", {
        nombre: "Luis Mendoza Paz",
        correo: "luis@ambrosia.com",
        rol: "repartidor",
      });
      expect(editado).toMatchObject({
        id: "usuario-cocinero",
        nombre: "Luis Mendoza Paz",
        correo: "luis@ambrosia.com",
        rol: "repartidor",
        activo: true,
      });
    });

    it("cambia la contraseña de un usuario existente", () => {
      usuarios.editar("usuario-cocinero", { contrasena: "otra-contrasena-larga" });
      expect(() => ingresarComo("cocinero@ambrosia.com", "12345")).toThrow();
      expect(ingresarComo("cocinero@ambrosia.com", "otra-contrasena-larga").usuario.rol).toBe(
        "cocinero",
      );
    });

    it("valida ediciones: sin cambios, correo repetido, id inexistente o inválido", () => {
      expect(error(() => usuarios.editar("usuario-cocinero", {}))).toMatchObject({ estado: 422 });
      expect(
        error(() => usuarios.editar("usuario-cocinero", { correo: "administrador@ambrosia.com" })),
      ).toMatchObject({ estado: 409 });
      expect(error(() => usuarios.editar("no-existe", { nombre: "Ana Pérez" }))).toMatchObject({
        estado: 404,
      });
      expect(error(() => usuarios.editar("../x", { nombre: "Ana Pérez" }))).toMatchObject({
        estado: 422,
      });
    });

    it("puede quedarse con su propio correo y editar su propio nombre", () => {
      const editado = usuarios.editar("usuario-administrador", {
        nombre: "Ana Castillo Ruiz",
        correo: "administrador@ambrosia.com",
      });
      expect(editado.nombre).toBe("Ana Castillo Ruiz");
    });

    it("no puede cambiarse el rol a sí mismo", () => {
      expect(
        error(() => usuarios.editar("usuario-administrador", { rol: "cocinero" })),
      ).toMatchObject({
        estado: 422,
        codigo: "REGLA_NEGOCIO",
      });
    });

    it("no puede desactivarse a sí mismo ni al último administrador activo", () => {
      expect(
        error(() => usuarios.cambiarEstado("usuario-administrador", { activo: false })),
      ).toMatchObject({ estado: 422, codigo: "REGLA_NEGOCIO" });
      usuarios.crear({ ...NUEVO, rol: "administrador" });
      const segundo = ingresarComo("marta@ambrosia.com", NUEVO.contrasena);
      expect(segundo.usuario.rol).toBe("administrador");
      expect(usuarios.cambiarEstado("usuario-administrador", { activo: false }).activo).toBe(false);
      expect(
        error(() => usuarios.cambiarEstado(segundo.usuario.id, { activo: false })),
      ).toMatchObject({ estado: 422 });
    });

    it("desactivar a un usuario le impide ingresar y activarlo lo devuelve", () => {
      expect(usuarios.cambiarEstado("usuario-repartidor-3", { activo: false }).activo).toBe(false);
      expect(error(() => ingresarComo("repartidor3@ambrosia.com"))).toMatchObject({
        estado: 403,
        codigo: "USUARIO_INACTIVO",
      });
      ingresarComo("administrador@ambrosia.com");
      expect(usuarios.cambiarEstado("usuario-repartidor-3", { activo: true }).activo).toBe(true);
      expect(ingresarComo("repartidor3@ambrosia.com").usuario.rol).toBe("repartidor");
    });

    it("valida el cambio de estado", () => {
      expect(
        error(() => usuarios.cambiarEstado("usuario-cocinero", { activo: "si" })),
      ).toMatchObject({
        estado: 422,
      });
      expect(error(() => usuarios.cambiarEstado("no-existe", { activo: false }))).toMatchObject({
        estado: 404,
      });
    });
  });
});
