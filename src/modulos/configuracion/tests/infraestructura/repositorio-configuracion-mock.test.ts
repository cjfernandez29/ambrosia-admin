import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorSinPermiso, ErrorValidacion } from "@/shared/infraestructura/errors";
import { crearRepositorioConfiguracion } from "../../infraestructura/fabrica-repositorio-configuracion";
import { aConfiguracion } from "../../infraestructura/mappers/mapeador-configuracion";
import { crearRepositorioConfiguracionMock } from "../../infraestructura/mocks/repositorio-configuracion-mock";

function iniciar(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de configuración (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    iniciar("administrador@ambrosia.com");
  });

  it("obtiene la configuración de la semilla", async () => {
    const configuracion = await crearRepositorioConfiguracionMock(0).obtener();
    expect(configuracion.franjas.length).toBeGreaterThan(0);
    expect(configuracion.metodosPago.map(({ id }) => id)).toEqual([
      "yape",
      "plin",
      "transferencia",
    ]);
  });

  it("guarda cada bloque y lo conserva al volver a leer", async () => {
    const repositorio = crearRepositorioConfiguracionMock(0);
    await repositorio.guardarPedidos({
      horaInicio: "07:00",
      horaFin: "10:30",
      entregaInmediataMin: "45-60",
    });
    const actual = await repositorio.obtener();
    expect(actual.pedidos.horaFin).toBe("10:30");

    const franjas = actual.franjas.map((franja) => ({
      ...franja,
      activa: franja.id === "franja-1200",
    }));
    const conFranjas = await repositorio.guardarFranjas(franjas);
    expect(conFranjas.franjas.filter((franja) => franja.activa)).toHaveLength(1);

    const zonas = actual.zonas.map((zona) => ({ ...zona, costoCentimos: 800 }));
    expect((await repositorio.guardarZonas(zonas)).zonas[0]?.costoCentimos).toBe(800);

    const metodos = actual.metodosPago.map((metodo) => ({
      ...metodo,
      activo: metodo.id === "yape",
    }));
    expect((await repositorio.guardarMetodosPago(metodos)).metodosPago[1]?.activo).toBe(false);

    const conPuntos = await repositorio.guardarPuntosRecojo([
      { ...actual.puntosRecojo[0]!, direccion: "Av. Balta 123" },
    ]);
    expect(conPuntos.puntosRecojo).toEqual([
      { ...actual.puntosRecojo[0]!, direccion: "Av. Balta 123" },
    ]);
    expect((await repositorio.obtener()).puntosRecojo).toHaveLength(1);
  });

  it("agrega elementos nuevos y el servidor les asigna un id", async () => {
    const repositorio = crearRepositorioConfiguracionMock(0);
    const actual = await repositorio.obtener();

    const conFranja = await repositorio.guardarFranjas([
      ...actual.franjas,
      { inicio: "11:30", fin: "12:00", activa: true },
    ]);
    expect(conFranja.franjas[0]).toMatchObject({ inicio: "11:30", id: expect.any(String) });

    const conZona = await repositorio.guardarZonas([
      ...actual.zonas,
      { nombre: "Lambayeque", costoCentimos: 900, activa: true },
    ]);
    expect(conZona.zonas.at(-1)?.id).toMatch(/^zona-/);

    const conMetodo = await repositorio.guardarMetodosPago([
      { nombre: "Tunki", nota: "Con captura.", activo: true },
    ]);
    expect(conMetodo.metodosPago).toEqual([
      {
        id: expect.stringMatching(/^metodo-/),
        nombre: "Tunki",
        nota: "Con captura.",
        activo: true,
      },
    ]);
  });

  it("traduce el 403 a ErrorSinPermiso para el cocinero", async () => {
    iniciar("cocinero@ambrosia.com");
    await expect(crearRepositorioConfiguracionMock(0).obtener()).rejects.toBeInstanceOf(
      ErrorSinPermiso,
    );
  });

  it("traduce el 422 a ErrorValidacion", async () => {
    await expect(
      crearRepositorioConfiguracionMock(0).guardarFranjas([
        { id: "f", inicio: "12:00", fin: "12:30", activa: false },
      ]),
    ).rejects.toBeInstanceOf(ErrorValidacion);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioConfiguracion().obtener()).pedidos.horaInicio).toBe("08:00");
  });
});

describe("aConfiguracion", () => {
  it("rechaza respuestas inválidas con ErrorAplicacion", () => {
    expect(() => aConfiguracion({ pedidos: null })).toThrow(ErrorAplicacion);
  });
});
