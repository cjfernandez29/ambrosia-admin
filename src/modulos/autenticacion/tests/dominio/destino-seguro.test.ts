import { describe, expect, it } from "vitest";
import {
  LONGITUD_MAXIMA_DESTINO,
  destinoSeguro,
  esRutaInterna,
} from "../../dominio/destino-seguro";

describe("destinoSeguro", () => {
  it.each([
    ["administrador", "/pedidos?estado=en_cocina"],
    ["administrador", "/clientes/cliente-1"],
    ["cocinero", "/produccion"],
    ["repartidor", "/mis-entregas#hoy"],
  ] as const)("%s puede volver a %s", (rol, destino) => {
    expect(destinoSeguro(destino, rol)).toBe(destino);
  });

  it("si el rol no puede ver el destino va a su pantalla inicial", () => {
    expect(destinoSeguro("/usuarios", "cocinero")).toBe("/cocina");
    expect(destinoSeguro("/cocina", "repartidor")).toBe("/mis-entregas");
  });

  it.each([
    ["protocolo relativo", "//evil.com"],
    ["URL absoluta", "https://evil.com/pedidos"],
    ["barra invertida", "/\\evil.com"],
    ["javascript:", "javascript:alert(1)"],
    ["sin barra inicial", "pedidos"],
    ["tabulador", "/\t/evil.com"],
    ["salto de línea", "/pedidos\n"],
    ["vacío", ""],
    ["demasiado larga", `/pedidos/${"a".repeat(LONGITUD_MAXIMA_DESTINO)}`],
  ])("rechaza %s", (_caso, destino) => {
    expect(esRutaInterna(destino)).toBe(false);
    expect(destinoSeguro(destino, "administrador")).toBe("/dashboard");
  });

  it("sin valor usa la pantalla inicial del rol", () => {
    expect(destinoSeguro(null, "cocinero")).toBe("/cocina");
    expect(destinoSeguro(undefined, "repartidor")).toBe("/mis-entregas");
  });
});
