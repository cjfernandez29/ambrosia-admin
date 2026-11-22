import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaConfiguracionDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";

const configuracion = servidorMock.configuracion;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("handlerConfiguracion", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 en todos los endpoints", () => {
    for (const llamada of [
      () => configuracion.obtener(),
      () => configuracion.guardarPedidos({}),
      () => configuracion.guardarFranjas({}),
      () => configuracion.guardarZonas({}),
      () => configuracion.guardarMetodosPago({}),
    ]) {
      expect(error(llamada)).toMatchObject({ estado: 401, codigo: "NO_AUTENTICADO" });
    }
  });

  it.each(["cocinero@ambrosia.com", "repartidor1@ambrosia.com"])("%s recibe 403", (correo) => {
    ingresarComo(correo);
    expect(error(() => configuracion.obtener())).toMatchObject({
      estado: 403,
      codigo: "SIN_PERMISO",
    });
    expect(error(() => configuracion.guardarZonas({ zonas: [] }))).toMatchObject({ estado: 403 });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("devuelve la configuración válida de la semilla", () => {
      const respuesta = configuracion.obtener();
      expect(esquemaConfiguracionDto.safeParse(respuesta).success).toBe(true);
      expect(respuesta.franjas.filter((franja) => !franja.activa)).toHaveLength(1);
    });

    it("guarda el horario y rechaza fin antes del inicio con 422", () => {
      const nuevo = { horaInicio: "07:30", horaFin: "10:00", entregaInmediataMin: "25-35" };
      expect(configuracion.guardarPedidos(nuevo).pedidos).toEqual(nuevo);
      expect(configuracion.obtener().pedidos).toEqual(nuevo);
      expect(
        error(() => configuracion.guardarPedidos({ ...nuevo, horaFin: "07:00" })),
      ).toMatchObject({
        estado: 422,
        codigo: "VALIDACION",
        campos: { horaFin: expect.any(String) },
      });
    });

    it("exige al menos una franja activa", () => {
      const franjas = configuracion.obtener().franjas.map((f) => ({ ...f, activa: false }));
      expect(error(() => configuracion.guardarFranjas({ franjas }))).toMatchObject({ estado: 422 });
      franjas[0]!.activa = true;
      expect(configuracion.guardarFranjas({ franjas }).franjas[0]?.activa).toBe(true);
    });

    it("limita el costo de cada zona a 0–5000 céntimos", () => {
      const zonas = configuracion.obtener().zonas;
      expect(
        error(() => configuracion.guardarZonas({ zonas: [{ ...zonas[0]!, costoCentimos: 5001 }] })),
      ).toMatchObject({ estado: 422 });
      expect(
        configuracion.guardarZonas({ zonas: [{ ...zonas[0]!, costoCentimos: 0 }] }).zonas,
      ).toHaveLength(1);
    });

    it("exige al menos un método de pago activo", () => {
      const metodosPago = configuracion
        .obtener()
        .metodosPago.map((metodo) => ({ ...metodo, activo: false }));
      expect(error(() => configuracion.guardarMetodosPago({ metodosPago }))).toMatchObject({
        estado: 422,
      });
    });

    it("rechaza ids repetidos", () => {
      const zona = configuracion.obtener().zonas[0]!;
      expect(error(() => configuracion.guardarZonas({ zonas: [zona, zona] }))).toMatchObject({
        estado: 422,
      });
    });
  });
});
