import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string, contrasena = "12345") {
  servidorMock.sesion.iniciar({ correo, contrasena });
}

describe("handlerDemo", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y los demás roles 403", () => {
    expect(error(() => servidorMock.demo.reiniciarDatos())).toMatchObject({ estado: 401 });
    for (const correo of ["cocinero@ambrosia.com", "repartidor1@ambrosia.com"]) {
      ingresarComo(correo);
      expect(error(() => servidorMock.demo.reiniciarDatos())).toMatchObject({
        estado: 403,
        codigo: "SIN_PERMISO",
      });
    }
  });

  it("el administrador vuelve los datos a la semilla sin perder su sesión", () => {
    ingresarComo("administrador@ambrosia.com");
    servidorMock.pagos.confirmar("pedido-am-0421");
    servidorMock.usuarios.crear({
      nombre: "Marta Quispe",
      correo: "marta@ambrosia.com",
      contrasena: "contrasena-segura-1",
      rol: "cocinero",
    });
    servidorMock.platos.crear({
      nombre: "Ají de gallina",
      categoria: "plato",
      precioCentimos: 1890,
      componentes: [
        {
          nombre: "Gallina",
          gramos: 120,
          kcalPor100g: 180,
          proteinaPor100g: 25,
          carbohidratosPor100g: 0,
          grasaPor100g: 8,
        },
      ],
    });
    servidorMock.demo.reiniciarDatos();
    expect(servidorMock.sesion.obtener().usuario.rol).toBe("administrador");
    expect(servidorMock.pagos.pendientes()).toHaveLength(3);
    expect(servidorMock.usuarios.listar({}).total).toBe(5);
    expect(servidorMock.platos.listar({}).total).toBe(13);
    expect(() => ingresarComo("marta@ambrosia.com", "contrasena-segura-1")).toThrow();
  });
});
