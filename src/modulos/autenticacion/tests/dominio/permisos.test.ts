import { describe, expect, it } from "vitest";
import { RUTAS } from "@/shared/config/routes";
import {
  PERMISOS_POR_ROL,
  coincideRuta,
  puedeVerRuta,
  rolesQuePuedenVer,
  rutaInicialDe,
} from "../../dominio/permisos";
import { ROLES_EQUIPO } from "../../dominio/rol-equipo";

describe("PERMISOS_POR_ROL", () => {
  it("cada ruta permitida existe en RUTAS y la ruta inicial es una de ellas", () => {
    const rutasConocidas = Object.values(RUTAS).filter((ruta) => typeof ruta === "string");
    for (const rol of ROLES_EQUIPO) {
      const { rutaInicial, rutas } = PERMISOS_POR_ROL[rol];
      expect(rutas).toContain(rutaInicial);
      for (const ruta of rutas) expect(rutasConocidas).toContain(ruta);
    }
  });

  it("los tres roles pueden ver Mi perfil", () => {
    expect(rolesQuePuedenVer(RUTAS.miPerfil)).toEqual([...ROLES_EQUIPO]);
  });

  it("pantalla inicial por rol", () => {
    expect(rutaInicialDe("administrador")).toBe(RUTAS.dashboard);
    expect(rutaInicialDe("cocinero")).toBe(RUTAS.cocina);
    expect(rutaInicialDe("repartidor")).toBe(RUTAS.misEntregas);
  });
});

describe("puedeVerRuta", () => {
  it.each([
    ["administrador", "/dashboard", true],
    ["administrador", "/pedidos/pedido-1", true],
    ["administrador", "/clientes/cliente-1?pestana=historial", true],
    ["administrador", "/mis-entregas", false],
    ["cocinero", "/cocina", true],
    ["cocinero", "/produccion", true],
    ["cocinero", "/usuarios", false],
    ["cocinero", "/pedidos", false],
    ["repartidor", "/mis-entregas", true],
    ["repartidor", "/cocina", false],
    ["repartidor", "/dashboard", false],
  ] as const)("%s en %s → %s", (rol, ruta, esperado) => {
    expect(puedeVerRuta(rol, ruta)).toBe(esperado);
  });

  it("no confunde prefijos parecidos", () => {
    expect(coincideRuta("/cocinas", "/cocina")).toBe(false);
    expect(coincideRuta("/cocina#tabla", "/cocina")).toBe(true);
  });

  it("rolesQuePuedenVer lista los roles de una ruta", () => {
    expect(rolesQuePuedenVer("/cocina")).toEqual(["administrador", "cocinero"]);
    expect(rolesQuePuedenVer("/mis-entregas")).toEqual(["repartidor"]);
    expect(rolesQuePuedenVer("/desconocida")).toEqual([]);
  });
});
