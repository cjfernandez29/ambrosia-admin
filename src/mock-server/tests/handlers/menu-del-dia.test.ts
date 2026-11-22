import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaMenuDelDiaAdminDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";

const menu = servidorMock.menuDelDia;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function seccion(respuesta: ReturnType<typeof menu.obtener>, id: string) {
  return respuesta.secciones.find((candidata) => candidata.id === id)!;
}

describe("handlerMenuDelDia", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y los demás roles 403", () => {
    expect(error(() => menu.obtener({}))).toMatchObject({ estado: 401 });
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => menu.obtener({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => menu.agregarPlato("bebidas", { platoId: "plato-maracuya" }))).toMatchObject({
      estado: 403,
    });
    expect(error(() => menu.quitarPlato("bebidas", "plato-maracuya"))).toMatchObject({
      estado: 403,
    });
    expect(
      error(() => menu.cambiarDisponibilidad("bebidas", "plato-maracuya", { activo: false })),
    ).toMatchObject({ estado: 403 });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("devuelve el menú de hoy con las cuatro secciones", () => {
      const respuesta = menu.obtener({});
      expect(esquemaMenuDelDiaAdminDto.safeParse(respuesta).success).toBe(true);
      expect(respuesta.dia).toBe("2026-11-21");
      expect(respuesta.secciones.map(({ id }) => id)).toEqual([
        "almuerzos",
        "carbohidratos",
        "ensaladas",
        "bebidas",
      ]);
      expect(seccion(respuesta, "almuerzos").platos).toHaveLength(4);
      expect(seccion(respuesta, "almuerzos").platos[2]).toMatchObject({ activo: false });
    });

    it("un día sin menú devuelve las secciones vacías", () => {
      const respuesta = menu.obtener({ dia: "2026-11-22" });
      expect(respuesta.secciones.every(({ platos }) => platos.length === 0)).toBe(true);
      expect(error(() => menu.obtener({ dia: "ayer" }))).toMatchObject({ estado: 422 });
    });

    it("agrega un plato de la categoría de la sección, activo", () => {
      const respuesta = menu.agregarPlato("almuerzos", { platoId: "plato-crema-de-zapallo" });
      const agregado = seccion(respuesta, "almuerzos").platos.at(-1)!;
      expect(agregado).toMatchObject({ platoId: "plato-crema-de-zapallo", activo: true });
      expect(agregado.kcal).toBe(113);
    });

    it("rechaza un plato de otra categoría (422), duplicado (409) o inexistente (404)", () => {
      expect(
        error(() => menu.agregarPlato("bebidas", { platoId: "plato-crema-de-zapallo" })),
      ).toMatchObject({ estado: 422, codigo: "REGLA_NEGOCIO" });
      expect(
        error(() => menu.agregarPlato("almuerzos", { platoId: "plato-seco-de-pollo" })),
      ).toMatchObject({ estado: 409, codigo: "CONFLICTO" });
      expect(error(() => menu.agregarPlato("almuerzos", { platoId: "no-existe" }))).toMatchObject({
        estado: 404,
      });
      expect(error(() => menu.agregarPlato("postres", { platoId: "x" }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => menu.agregarPlato("almuerzos", {}))).toMatchObject({ estado: 422 });
    });

    it("quita un plato del menú sin borrarlo del catálogo", () => {
      const respuesta = menu.quitarPlato("bebidas", "plato-limonada");
      expect(seccion(respuesta, "bebidas").platos.map(({ platoId }) => platoId)).not.toContain(
        "plato-limonada",
      );
      expect(servidorMock.platos.obtener("plato-limonada").nombre).toBe("Limonada con stevia");
      expect(error(() => menu.quitarPlato("bebidas", "plato-limonada"))).toMatchObject({
        estado: 404,
      });
    });

    it("activa y desactiva un plato", () => {
      const apagado = menu.cambiarDisponibilidad("bebidas", "plato-maracuya", { activo: false });
      expect(seccion(apagado, "bebidas").platos.at(-1)).toMatchObject({ activo: false });
      const prendido = menu.cambiarDisponibilidad("bebidas", "plato-maracuya", { activo: true });
      expect(seccion(prendido, "bebidas").platos.at(-1)).toMatchObject({ activo: true });
      expect(
        error(() => menu.cambiarDisponibilidad("bebidas", "plato-maracuya", { activo: "si" })),
      ).toMatchObject({ estado: 422 });
      expect(
        error(() => menu.cambiarDisponibilidad("bebidas", "plato-quinua", { activo: false })),
      ).toMatchObject({ estado: 404 });
    });

    it("el menú de otro día se arma aparte", () => {
      menu.agregarPlato("ensaladas", { platoId: "plato-ensalada-fresca", dia: "2026-11-22" });
      expect(seccion(menu.obtener({ dia: "2026-11-22" }), "ensaladas").platos).toHaveLength(1);
      expect(seccion(menu.obtener({}), "ensaladas").platos).toHaveLength(2);
      expect(
        seccion(menu.quitarPlato("ensaladas", "plato-ensalada-fresca", "2026-11-22"), "ensaladas")
          .platos,
      ).toHaveLength(0);
    });

    it("un plato editado en el catálogo se refleja en el menú", () => {
      const original = servidorMock.platos.obtener("plato-arroz-blanco");
      servidorMock.platos.editar(original.id, {
        nombre: "Arroz integral",
        categoria: "carbohidrato",
        precioCentimos: 700,
        componentes: original.componentes,
      });
      const plato = seccion(menu.obtener({}), "carbohidratos").platos[0]!;
      expect(plato).toMatchObject({ nombre: "Arroz integral", precioCentimos: 700 });
    });
  });
});
