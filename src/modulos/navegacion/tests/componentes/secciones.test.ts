import { describe, expect, it } from "vitest";
import { metadataDeSeccion } from "../../componentes/metadata-seccion";
import { obtenerSeccionActiva } from "../../componentes/seccion-activa";
import {
  agruparSecciones,
  grupoDeSeccion,
  gruposNavegacion,
  seccionesDe,
  seccionesNavegacion,
  seccionesSinGrupo,
} from "../../componentes/secciones-navegacion";

describe("seccionesDe", () => {
  it("el administrador ve sus 13 secciones en el orden de los grupos", () => {
    expect(seccionesDe("administrador").map(({ etiqueta }) => etiqueta)).toEqual([
      "Dashboard",
      "Pedidos",
      "Pagos por confirmar",
      "Cocina",
      "Producción del día",
      "Asignar entregas",
      "Pedidos asignados",
      "Menú del día",
      "Platos y calorías",
      "Clientes",
      "Suscripciones",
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

describe("agruparSecciones", () => {
  function resumen(rol: Parameters<typeof seccionesDe>[0]) {
    const { sueltas, grupos } = agruparSecciones(seccionesDe(rol));
    return {
      sueltas: sueltas.map(({ id }) => id),
      grupos: grupos.map(({ id, secciones }) => [id, secciones.map((seccion) => seccion.id)]),
    };
  }

  it("el administrador tiene Dashboard suelto y seis grupos", () => {
    expect(resumen("administrador")).toEqual({
      sueltas: ["dashboard"],
      grupos: [
        ["pedidos", ["pedidos", "pagos"]],
        ["cocina", ["cocina", "produccion"]],
        ["seguimientoEntregas", ["asignar", "pedidosAsignados"]],
        ["catalogo", ["menuDelDia", "platos"]],
        ["clientes", ["clientes", "suscripciones"]],
        ["administracion", ["usuarios", "configuracion"]],
      ],
    });
  });

  it("descarta los grupos sin secciones visibles para el rol", () => {
    expect(resumen("cocinero")).toEqual({
      sueltas: [],
      grupos: [["cocina", ["cocina", "produccion"]]],
    });
    expect(resumen("repartidor")).toEqual({
      sueltas: [],
      grupos: [["seguimientoEntregas", ["misEntregas"]]],
    });
  });

  it("cada sección está en un grupo o suelta, nunca en dos", () => {
    const enGrupos = gruposNavegacion.flatMap(({ secciones }) => [...secciones]);
    const todas = [...seccionesSinGrupo, ...enGrupos];
    expect(new Set(todas).size).toBe(todas.length);
    expect([...todas].sort()).toEqual(seccionesNavegacion.map(({ id }) => id).sort());
  });

  it.each([
    ["pagos", "pedidos"],
    ["pedidosAsignados", "seguimientoEntregas"],
    ["configuracion", "administracion"],
    ["dashboard", null],
    [null, null],
  ] as const)("grupoDeSeccion(%s) → %s", (seccion, esperado) => {
    expect(grupoDeSeccion(seccion)).toBe(esperado);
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
    ["/pedidos-asignados", "pedidosAsignados"],
    ["/pedidos-asignados?repartidor=usuario-repartidor-1", "pedidosAsignados"],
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
