import { describe, expect, it } from "vitest";
import { esIdDeRuta } from "@/shared/utils/route-params";

describe("esIdDeRuta", () => {
  it.each(["pedido-am-0142", "cliente-1", "a"])("acepta %s", (valor) => {
    expect(esIdDeRuta(valor)).toBe(true);
  });

  it.each(["", "Pedido", "../etc", "a b", "%2F", "a".repeat(65), 12, null, undefined])(
    "rechaza %s",
    (valor) => {
      expect(esIdDeRuta(valor)).toBe(false);
    },
  );
});
