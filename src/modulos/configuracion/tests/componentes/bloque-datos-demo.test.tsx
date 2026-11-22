import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { reiniciarDatosDemo } from "../../aplicacion/reiniciar-datos-demo";
import { BloqueDatosDemo } from "../../componentes/bloque-datos-demo";
import { textosConfiguracion as textos } from "../../componentes/configuracion.textos";
import { crearReiniciadorDatos } from "../../infraestructura/fabrica-reiniciador-datos";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("reiniciar datos de demostración", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    useAvisos.setState({ actual: null });
    ingresarComo("administrador@ambrosia.com");
  });

  it("el caso de uso delega en el reiniciador", async () => {
    let veces = 0;
    await reiniciarDatosDemo({
      async reiniciar() {
        veces += 1;
      },
    });
    expect(veces).toBe(1);
  });

  it("con mocks la fábrica entrega un reiniciador", () => {
    expect(crearReiniciadorDatos()).not.toBeNull();
  });

  it("pide confirmación, reinicia los datos y avisa", async () => {
    servidorMock.pagos.confirmar("pedido-am-0421");
    const { usuario } = renderizarConProveedores(<BloqueDatosDemo />);
    await usuario.click(screen.getByRole("button", { name: textos.datosDemo.boton }));
    const confirmacion = await screen.findByRole("dialog", {
      name: textos.datosDemo.confirmacion.titulo,
    });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.datosDemo.confirmacion.cancelar }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(servidorMock.pagos.pendientes()).toHaveLength(2);

    await usuario.click(screen.getByRole("button", { name: textos.datosDemo.boton }));
    const otra = await screen.findByRole("dialog", { name: textos.datosDemo.confirmacion.titulo });
    await usuario.click(
      within(otra).getByRole("button", { name: textos.datosDemo.confirmacion.confirmar }),
    );
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.datosDemo.aviso));
    expect(servidorMock.pagos.pendientes()).toHaveLength(3);
  });

  it("si el servidor rechaza muestra el aviso de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    const { usuario } = renderizarConProveedores(<BloqueDatosDemo />);
    await usuario.click(screen.getByRole("button", { name: textos.datosDemo.boton }));
    const confirmacion = await screen.findByRole("dialog", {
      name: textos.datosDemo.confirmacion.titulo,
    });
    await usuario.click(
      within(confirmacion).getByRole("button", { name: textos.datosDemo.confirmacion.confirmar }),
    );
    await waitFor(() => expect(useAvisos.getState().actual?.texto).toBe(textos.datosDemo.error));
  });
});
