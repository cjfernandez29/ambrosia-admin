import { describe, expect, it } from "vitest";
import { metadataDeSeccion } from "../../componentes/metadata-seccion";
import { obtenerSeccionActiva } from "../../componentes/seccion-activa";
import { seccionesDe, seccionesNavegacion } from "../../componentes/secciones-navegacion";

describe("seccionesDe", () => {
  it("el administrador ve sus 12 secciones en el orden del diseño", () => {
    expect(seccionesDe("administrador").map(({ etiqueta }) => etiqueta)).toEqual([
      "Dashboard",
      "Pedidos",
      "Pagos por confirmar",
      "Menú del día",
      "Platos y calorías",
      "Clientes",
      "Suscripciones",
      "Cocina",
      "Asignar entregas",
      "Producción del día",
      "Usuarios y roles",
      "Configuración",
    ]);
  });

  it("el cocinero ve Cocina y Producción del día", () => {
    expect(seccionesDe("cocinero").map(({ id }) => id)).toEqual(["cocina", "produccion"]);
  });

  it("el repartidor ve solo Mis entregas", () => {
    expect(seccionesDe("repartidor").map(({ id }) => id)).toEqual(["misEntregas"]);
  });

  it("solo Suscripciones está bloqueada y las insignias son pagos, cocina y asignar", () => {
    expect(seccionesNavegacion.filter(({ bloqueada }) => bloqueada).map(({ id }) => id)).toEqual([
      "suscripciones",
    ]);
    expect(
      seccionesNavegacion.flatMap(({ id, claveContador }) =>
        claveContador ? [[id, claveContador]] : [],
      ),
    ).toEqual([
      ["pagos", "pagosPorConfirmar"],
      ["cocina", "porPreparar"],
      ["asignar", "listos"],
    ]);
  });
});

describe("obtenerSeccionActiva", () => {
  it.each([
    ["/dashboard", "dashboard"],
    ["/pedidos", "pedidos"],
    ["/pedidos/pedido-am-0142", "pedidos"],
    ["/pedidos?estado=en_cocina", "pedidos"],
    ["/clientes/cliente-1", "clientes"],
    ["/asignar-entregas", "asignar"],
    ["/mis-entregas", "misEntregas"],
    ["/menu-del-dia", "menuDelDia"],
    ["/pedidosx", null],
    ["/desconocida", null],
  ])("%s → %s", (ruta, esperada) => {
    expect(obtenerSeccionActiva(ruta)).toBe(esperada);
  });
});

describe("metadataDeSeccion", () => {
  it("usa el formato '<Pantalla> · Ambrosía Admin'", () => {
    expect(metadataDeSeccion("produccion")).toEqual({
      title: "Producción del día · Ambrosía Admin",
    });
  });
});
