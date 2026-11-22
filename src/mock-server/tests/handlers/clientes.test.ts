import { beforeEach, describe, expect, it } from "vitest";
import {
  esErrorApi,
  esquemaClienteFichaDto,
  esquemaClienteResumenDto,
  esquemaComentarioClienteDto,
  esquemaPedidoHistorialDto,
} from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { calcularImc } from "@/mock-server/calculos/cliente";

const clientes = servidorMock.clientes;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("calcularImc", () => {
  it("calcula el IMC con un decimal", () => {
    expect(calcularImc(175, 82)).toBe(26.8);
    expect(calcularImc(160, 68)).toBe(26.6);
  });
});

describe("handlerClientes", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401", () => {
    expect(error(() => clientes.listar({}))).toMatchObject({ estado: 401 });
    expect(error(() => clientes.obtener("cliente-carlos-ramirez"))).toMatchObject({ estado: 401 });
    expect(error(() => clientes.historial("cliente-carlos-ramirez", {}))).toMatchObject({
      estado: 401,
    });
    expect(error(() => clientes.comentarios("cliente-carlos-ramirez", {}))).toMatchObject({
      estado: 401,
    });
  });

  it.each(["cocinero@ambrosia.com", "repartidor1@ambrosia.com"])("%s recibe 403", (correo) => {
    ingresarComo(correo);
    expect(error(() => clientes.listar({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => clientes.obtener("cliente-carlos-ramirez"))).toMatchObject({ estado: 403 });
    expect(error(() => clientes.historial("cliente-carlos-ramirez", {}))).toMatchObject({
      estado: 403,
    });
    expect(error(() => clientes.comentarios("cliente-carlos-ramirez", {}))).toMatchObject({
      estado: 403,
    });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista a los clientes del más reciente al más antiguo y paginados", () => {
      const pagina = clientes.listar({ pagina: 1, tamano: 5 });
      expect(pagina).toMatchObject({ total: 12, pagina: 1, tamano: 5 });
      expect(pagina.items.every((c) => esquemaClienteResumenDto.safeParse(c).success)).toBe(true);
      const fechas = pagina.items.map(({ registradoEn }) => registradoEn);
      expect(fechas).toEqual([...fechas].sort().reverse());
      expect(clientes.listar({ pagina: 3, tamano: 5 }).items).toHaveLength(2);
    });

    it("busca por nombre sin tildes ni mayúsculas", () => {
      expect(clientes.listar({ q: "ramirez" }).items.map(({ nombre }) => nombre)).toEqual([
        "Carlos Ramírez",
      ]);
      expect(clientes.listar({ q: "zzz" }).total).toBe(0);
    });

    it("rechaza consultas inválidas con 422", () => {
      expect(error(() => clientes.listar({ pagina: 0 }))).toMatchObject({ estado: 422 });
      expect(error(() => clientes.listar({ tamano: 99 }))).toMatchObject({ estado: 422 });
    });

    it("la ficha trae alergias y no le gusta tal como los guardó el cliente", () => {
      const ficha = clientes.obtener("cliente-carlos-ramirez");
      expect(esquemaClienteFichaDto.safeParse(ficha).success).toBe(true);
      expect(ficha.alergias).toEqual(["Maní"]);
      expect(ficha.noMeGusta).toEqual(["Hígado", "Cebolla cruda"]);
      expect(ficha.imc).toBe(26.8);
      expect(JSON.stringify(ficha)).not.toContain("comentarios");
    });

    it("un cliente inexistente o con id inválido responde 404 / 422", () => {
      expect(error(() => clientes.obtener("no-existe"))).toMatchObject({ estado: 404 });
      expect(error(() => clientes.historial("no-existe", {}))).toMatchObject({ estado: 404 });
      expect(error(() => clientes.comentarios("no-existe", {}))).toMatchObject({ estado: 404 });
      expect(error(() => clientes.obtener("../x"))).toMatchObject({ estado: 422 });
    });

    it("pagina el historial y los comentarios del más nuevo al más viejo", () => {
      const primera = clientes.historial("cliente-carlos-ramirez", { pagina: 1, tamano: 5 });
      const segunda = clientes.historial("cliente-carlos-ramirez", { pagina: 2, tamano: 5 });
      expect(primera).toMatchObject({ total: 7, pagina: 1 });
      expect(primera.items).toHaveLength(5);
      expect(segunda.items).toHaveLength(2);
      expect(primera.items.every((p) => esquemaPedidoHistorialDto.safeParse(p).success)).toBe(true);
      expect(primera.items[0]!.fecha > segunda.items[0]!.fecha).toBe(true);

      const comentarios = clientes.comentarios("cliente-carlos-ramirez", { pagina: 1, tamano: 5 });
      expect(comentarios.total).toBe(6);
      expect(comentarios.items.every((c) => esquemaComentarioClienteDto.safeParse(c).success)).toBe(
        true,
      );
    });

    it("un cliente sin pedidos ni comentarios devuelve listas vacías", () => {
      expect(clientes.historial("cliente-valeria-rojas", {}).total).toBe(0);
      expect(clientes.comentarios("cliente-valeria-rojas", {}).items).toEqual([]);
      expect(clientes.obtener("cliente-valeria-rojas").ultimoPedidoEn).toBeNull();
    });
  });
});
