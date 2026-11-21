import { beforeEach, describe, expect, it } from "vitest";
import { useAvisos } from "@/shared/hooks";

describe("useAvisos", () => {
  beforeEach(() => {
    useAvisos.getState().cerrar();
  });

  it("empieza sin aviso", () => {
    expect(useAvisos.getState().actual).toBeNull();
  });

  it("muestra un aviso", () => {
    useAvisos.getState().mostrar("Control guardado");
    expect(useAvisos.getState().actual?.texto).toBe("Control guardado");
  });

  it("reemplaza el aviso actual con uno nuevo (id distinto)", () => {
    useAvisos.getState().mostrar("Control guardado");
    const primero = useAvisos.getState().actual;
    useAvisos.getState().mostrar("Menú del día desbloqueado");
    const segundo = useAvisos.getState().actual;

    expect(segundo?.texto).toBe("Menú del día desbloqueado");
    expect(segundo?.id).not.toBe(primero?.id);
  });

  it("cierra el aviso", () => {
    useAvisos.getState().mostrar("Pedido entregado");
    useAvisos.getState().cerrar();
    expect(useAvisos.getState().actual).toBeNull();
  });
});
