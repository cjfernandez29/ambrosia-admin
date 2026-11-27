import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
  ErrorValidacion,
} from "@/shared/infraestructura/errors";
import { crearRepositorioEntregas } from "../../infraestructura/fabrica-repositorio-entregas";
import { crearRepositorioMisEntregas } from "../../infraestructura/fabrica-repositorio-mis-entregas";
import {
  aEntregaResuelta,
  aMisEntregas,
  aPedidosListos,
  aRepartidores,
} from "../../infraestructura/mappers/mapeador-entregas";
import { crearRepositorioEntregasMock } from "../../infraestructura/mocks/repositorio-entregas-mock";
import { crearRepositorioMisEntregasMock } from "../../infraestructura/mocks/repositorio-mis-entregas-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorios de entregas (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("el administrador lista, hace entrega directa y asigna", async () => {
    ingresarComo("administrador@ambrosia.com");
    const repositorio = crearRepositorioEntregasMock(0);
    expect(await repositorio.pedidosListos()).toHaveLength(2);
    expect(await repositorio.repartidoresActivos()).toHaveLength(3);
    expect((await repositorio.entregaDirecta("pedido-am-0414")).estado).toBe("entregado");
    expect((await repositorio.asignar("pedido-am-0415", "usuario-repartidor-2")).estado).toBe(
      "en_camino",
    );
  });

  it("traduce 409, 422 y 403", async () => {
    ingresarComo("administrador@ambrosia.com");
    const repositorio = crearRepositorioEntregasMock(0);
    await repositorio.entregaDirecta("pedido-am-0414");
    await expect(repositorio.entregaDirecta("pedido-am-0414")).rejects.toBeInstanceOf(
      ErrorConflicto,
    );
    await expect(repositorio.asignar("pedido-am-0415", "usuario-cocinero")).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.pedidosListos()).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("el repartidor ve y entrega lo suyo; lo ajeno es 404", async () => {
    ingresarComo("repartidor1@ambrosia.com");
    const repositorio = crearRepositorioMisEntregasMock(0);
    expect((await repositorio.obtener(1)).entregas.items).toHaveLength(1);
    await expect(repositorio.marcarEntregado("pedido-am-0412")).rejects.toBeInstanceOf(
      ErrorNoEncontrado,
    );
    expect((await repositorio.marcarEntregado("pedido-am-0413")).estado).toBe("entregado");
  });

  it("las fábricas entregan los adaptadores mock", async () => {
    ingresarComo("administrador@ambrosia.com");
    expect(await crearRepositorioEntregas().pedidosListos()).toHaveLength(2);
    ingresarComo("repartidor2@ambrosia.com");
    expect((await crearRepositorioMisEntregas().obtener(1)).porEntregar).toBe(1);
  });
});

describe("mapeadores de entregas", () => {
  it.each([aPedidosListos, aRepartidores, aEntregaResuelta, aMisEntregas])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
