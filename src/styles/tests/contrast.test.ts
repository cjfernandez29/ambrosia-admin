import { describe, expect, it } from "vitest";
import { calcularContraste } from "@/shared/utils/contrast";
import { coloresBloqueEtapa, coloresEtapaPedido, colores } from "@/styles";

const AA_TEXTO = 4.5;

describe("contraste de la paleta (WCAG AA)", () => {
  it.each([
    [
      "verde bosque sobre naranja (texto del botón principal)",
      colores.verdeBosque,
      colores.naranja,
    ],
    [
      "blanco sobre verde bosque (chips y burbujas del usuario)",
      colores.blanco,
      colores.verdeBosque,
    ],
    ["miel sobre verde bosque (cifras de kcal)", colores.miel, colores.verdeBosque],
    ["verde texto sobre blanco", colores.verdeTexto, colores.blanco],
    ["texto suave sobre fondo", colores.textoSuave, colores.fondo],
    ["verde bosque sobre fondo", colores.verdeBosque, colores.fondo],
  ])("%s ≥ 4.5", (_nombre, texto, fondo) => {
    expect(calcularContraste(texto, fondo)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each(Object.entries(coloresEtapaPedido))("pastilla %s ≥ 4.5", (_etapa, { texto, fondo }) => {
    expect(calcularContraste(texto, fondo)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each(Object.entries(coloresBloqueEtapa))("bloque %s ≥ 4.5", (_etapa, { texto, fondo }) => {
    expect(calcularContraste(texto, fondo)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it.each([
    ["texto de alerta sobre su fondo", colores.textoAlerta, colores.fondoAlerta],
    ["texto suave sobre fondo del admin", colores.textoSuave, colores.fondoAdmin],
    ["texto medio sobre blanco", colores.textoMedio, colores.blanco],
    ["verde bosque sobre miel (insignia)", colores.verdeBosque, colores.miel],
    ["texto sobre verde en el indicador destacado", colores.textoSobreVerde, colores.verdeBosque],
  ])("%s ≥ 4.5", (_nombre, texto, fondo) => {
    expect(calcularContraste(texto, fondo)).toBeGreaterThanOrEqual(AA_TEXTO);
  });

  it("confirma las reglas de lo que NO se hace", () => {
    expect(calcularContraste(colores.blanco, colores.naranja)).toBeLessThan(AA_TEXTO);
    expect(calcularContraste(colores.miel, colores.blanco)).toBeLessThan(AA_TEXTO);
    expect(calcularContraste(colores.verdeHoja, colores.blanco)).toBeLessThan(AA_TEXTO);
  });

  it("calcula los extremos y valida el formato", () => {
    expect(calcularContraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(calcularContraste("#FFFFFF", "#FFFFFF")).toBe(1);
    expect(() => calcularContraste("verde", "#FFFFFF")).toThrow();
  });
});
