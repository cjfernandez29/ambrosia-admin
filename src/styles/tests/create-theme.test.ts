import { describe, expect, it } from "vitest";
import { colores, radios, sombras, temaClaro } from "@/styles";

describe("temaClaro", () => {
  it("usa los puntos de quiebre de Ambrosía", () => {
    expect(temaClaro.breakpoints.values).toMatchObject({
      movil: 0,
      tablet: 768,
      escritorio: 1200,
      escritorioAmplio: 1536,
    });
  });

  it("pone texto verde bosque sobre el naranja principal", () => {
    expect(temaClaro.palette.primary.main).toBe(colores.naranja);
    expect(temaClaro.palette.primary.contrastText).toBe(colores.verdeBosque);
    expect(temaClaro.palette.secondary.main).toBe(colores.verdeBosque);
    expect(temaClaro.palette.background.default).toBe(colores.fondoAdmin);
  });

  it("expone colores propios en la paleta", () => {
    expect(temaClaro.palette.miel).toBe(colores.miel);
    expect(temaClaro.palette.verdeTexto).toBe(colores.verdeTexto);
  });

  it("incluye radios, sombras y espacios propios", () => {
    expect(temaClaro.radios).toEqual(radios);
    expect(temaClaro.sombras).toEqual(sombras);
    expect(temaClaro.espacios.anchoMaximo.contenido).toBe(768);
  });

  it("define las variantes tipográficas del diseño", () => {
    for (const variante of [
      "heroe",
      "nombrePlato",
      "cifra",
      "cuerpo",
      "destacado",
      "etiqueta",
      "tituloPagina",
      "cifraIndicador",
      "etiquetaAdmin",
      "encabezadoTabla",
      "textoTabla",
    ] as const) {
      expect(temaClaro.typography[variante]).toBeDefined();
    }
    expect(temaClaro.typography.cifra.fontVariantNumeric).toBe("tabular-nums");
    expect(temaClaro.typography.cifraIndicador.fontVariantNumeric).toBe("tabular-nums");
  });

  it("ajusta los tamaños de letra en los cuatro tamaños de pantalla", () => {
    const titulo = temaClaro.typography.tituloPagina as Record<string, unknown>;
    expect(titulo.fontSize).toBe(19);
    expect(titulo["@media (min-width:768px)"]).toEqual({ fontSize: 22 });
    expect(titulo["@media (min-width:1200px)"]).toEqual({ fontSize: 22 });
    expect(titulo["@media (min-width:1536px)"]).toEqual({ fontSize: 24 });
    const cifra = temaClaro.typography.cifra as Record<string, unknown>;
    expect(cifra["@media (min-width:1536px)"]).toEqual({ fontSize: 38 });
  });

  it("personaliza los componentes MUI clave", () => {
    expect(temaClaro.components?.MuiButton?.styleOverrides).toBeDefined();
    expect(temaClaro.components?.MuiChip?.styleOverrides).toBeDefined();
    expect(temaClaro.components?.MuiSnackbar?.defaultProps?.autoHideDuration).toBe(2400);
    for (const componente of [
      "MuiTableCell",
      "MuiTableRow",
      "MuiSwitch",
      "MuiTooltip",
      "MuiTabs",
      "MuiTab",
      "MuiMenu",
      "MuiMenuItem",
    ] as const) {
      expect(temaClaro.components?.[componente]?.styleOverrides).toBeDefined();
    }
  });
});
