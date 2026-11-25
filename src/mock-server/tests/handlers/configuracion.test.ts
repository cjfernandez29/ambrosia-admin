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
      () => configuracion.guardarPuntosRecojo({}),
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
    expect(error(() => configuracion.guardarPuntosRecojo({ puntosRecojo: [] }))).toMatchObject({
      estado: 403,
    });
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

    it("asigna id a las franjas nuevas y las ordena por hora de inicio", () => {
      const franjas = configuracion.obtener().franjas;
      const respuesta = configuracion.guardarFranjas({
        franjas: [...franjas, { inicio: "11:30", fin: "12:00", activa: true }],
      });
      expect(respuesta.franjas.map(({ inicio }) => inicio)).toEqual([
        "11:30",
        "12:00",
        "12:30",
        "13:00",
        "13:30",
        "14:00",
      ]);
      expect(respuesta.franjas[0]?.id).toMatch(/^franja-/);
      expect(esquemaConfiguracionDto.safeParse(respuesta).success).toBe(true);
    });

    it("rechaza dos franjas con el mismo horario", () => {
      const franjas = configuracion.obtener().franjas;
      expect(
        error(() =>
          configuracion.guardarFranjas({
            franjas: [...franjas, { inicio: "12:00", fin: "12:30", activa: true }],
          }),
        ),
      ).toMatchObject({ estado: 422, campos: { franjas: "Hay franjas repetidas." } });
    });

    it("quita y agrega zonas y rechaza nombres repetidos", () => {
      const [primera] = configuracion.obtener().zonas;
      const respuesta = configuracion.guardarZonas({
        zonas: [primera!, { nombre: "Lambayeque", costoCentimos: 900, activa: true }],
      });
      expect(respuesta.zonas.map(({ nombre }) => nombre)).toEqual([
        "Chiclayo (cercado)",
        "Lambayeque",
      ]);
      expect(
        error(() =>
          configuracion.guardarZonas({
            zonas: [primera!, { nombre: "chiclayo (cercado)", costoCentimos: 0, activa: true }],
          }),
        ),
      ).toMatchObject({ estado: 422 });
    });

    it("guarda los puntos de recojo con nombre, dirección y estado", () => {
      const respuesta = configuracion.guardarPuntosRecojo({
        puntosRecojo: [
          {
            id: "recojo-local-centro",
            nombre: "Local Centro",
            direccion: "Av. Balta 123",
            estado: "activo",
          },
          { nombre: "Mercado Modelo", direccion: "Calle Arica 200", estado: "proximamente" },
        ],
      });
      expect(respuesta.puntosRecojo).toHaveLength(2);
      expect(respuesta.puntosRecojo[1]?.id).toMatch(/^recojo-/);
      expect(configuracion.obtener().puntosRecojo[0]?.direccion).toBe("Av. Balta 123");
      expect(error(() => configuracion.guardarPuntosRecojo({ puntosRecojo: [] }))).toMatchObject({
        estado: 422,
      });
    });

    it("acepta métodos de pago nuevos y permite quitar los existentes", () => {
      const respuesta = configuracion.guardarMetodosPago({
        metodosPago: [{ nombre: "Tunki", nota: "Con captura.", activo: true }],
      });
      expect(respuesta.metodosPago).toEqual([
        {
          id: expect.stringMatching(/^metodo-/),
          nombre: "Tunki",
          nota: "Con captura.",
          activo: true,
        },
      ]);
    });
  });
});
