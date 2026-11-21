import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { useAvisos } from "@/shared/hooks";
import { avisarNoAutenticado } from "@/shared/infraestructura/auth-events";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { textosAutenticacion } from "../../componentes/autenticacion.textos";
import { useCerrarSesion } from "../../componentes/hooks/use-cerrar-sesion";
import { RedireccionInicial } from "../../componentes/redireccion-inicial";
import { RequiereInvitado } from "../../componentes/requiere-invitado";
import { RequiereRol } from "../../componentes/requiere-rol";
import { RequiereSesion } from "../../componentes/requiere-sesion";
import type { RolEquipo } from "../../dominio/rol-equipo";
import { useSesionStore } from "../../infraestructura/stores/sesion.store";
import { crearSesionDePrueba, crearSesionVigente } from "../fakes/proveedor-sesion-fake";
import { navegacion, reiniciarNavegacion } from "./navegacion-falsa";

vi.mock("next/navigation", async () =>
  (await import("./navegacion-falsa")).moduloNavegacionFalso(),
);

const CORREOS: Record<RolEquipo, string> = {
  administrador: "administrador@ambrosia.com",
  cocinero: "cocinero@ambrosia.com",
  repartidor: "repartidor1@ambrosia.com",
};

function conSesion(rol: RolEquipo = "administrador") {
  servidorMock.sesion.iniciar({ correo: CORREOS[rol], contrasena: "12345" });
  useSesionStore.setState({ sesion: crearSesionVigente(rol) });
}

function Protegido() {
  const { cerrarSesion } = useCerrarSesion();
  return (
    <div>
      <p>Contenido protegido</p>
      <button type="button" onClick={cerrarSesion}>
        Salir
      </button>
    </div>
  );
}

describe("guardas de sesión y de rol", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    reiniciarNavegacion();
    useSesionStore.setState({ sesion: null, hidratada: true, cerradaPorUsuario: false });
    useAvisos.setState({ actual: null });
  });
  afterEach(() => vi.restoreAllMocks());

  describe("RequiereSesion", () => {
    it("mientras hidrata muestra cargando y no redirige", () => {
      useSesionStore.setState({ hidratada: false });
      vi.spyOn(useSesionStore.persist, "hasHydrated").mockReturnValue(true);
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.queryByText("Contenido protegido")).not.toBeInTheDocument();
      expect(navegacion.replace).not.toHaveBeenCalled();
    });

    it("sin sesión redirige a /ingresar con volver a la ruta actual", async () => {
      reiniciarNavegacion("/pedidos", "?estado=en_cocina");
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      await waitFor(() =>
        expect(navegacion.replace).toHaveBeenCalledWith(
          `/ingresar?volver=${encodeURIComponent("/pedidos?estado=en_cocina")}`,
        ),
      );
    });

    it("con sesión vigente muestra el contenido", async () => {
      conSesion();
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      expect(screen.getByText("Contenido protegido")).toBeInTheDocument();
      await new Promise((resolver) => setTimeout(resolver, 0));
      expect(navegacion.replace).not.toHaveBeenCalled();
    });

    it("descarta la sesión vencida y redirige", async () => {
      useSesionStore.setState({
        sesion: crearSesionDePrueba("cocinero", new Date("2020-01-01T00:00:00Z")),
      });
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalled());
      expect(useSesionStore.getState().sesion).toBeNull();
    });

    it("si el servidor ya no tiene la sesión, la limpia y redirige", async () => {
      useSesionStore.setState({ sesion: crearSesionVigente() });
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      await waitFor(() => expect(useSesionStore.getState().sesion).toBeNull());
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalled());
    });

    it("un 401 global limpia la sesión, avisa y lleva a /ingresar", async () => {
      conSesion();
      renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      act(() => avisarNoAutenticado());
      expect(useSesionStore.getState().sesion).toBeNull();
      expect(useAvisos.getState().actual?.texto).toBe(textosAutenticacion.sesionTerminada);
      await waitFor(() =>
        expect(navegacion.replace).toHaveBeenCalledWith("/ingresar?volver=%2Fdashboard"),
      );
    });

    it("al cerrar sesión va a /ingresar sin volver y el servidor queda sin sesión", async () => {
      conSesion();
      const { usuario } = renderizarConProveedores(
        <RequiereSesion>
          <Protegido />
        </RequiereSesion>,
      );
      await usuario.click(screen.getByRole("button", { name: "Salir" }));
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith("/ingresar"));
      expect(navegacion.replace).not.toHaveBeenCalledWith(expect.stringContaining("volver"));
      expect(() => servidorMock.sesion.obtener()).toThrow();
    });
  });

  describe("RequiereInvitado", () => {
    it("sin sesión muestra el contenido", () => {
      renderizarConProveedores(
        <RequiereInvitado>
          <p>Pantalla de ingreso</p>
        </RequiereInvitado>,
      );
      expect(screen.getByText("Pantalla de ingreso")).toBeInTheDocument();
      expect(navegacion.replace).not.toHaveBeenCalled();
    });

    it.each([
      ["administrador", "/dashboard"],
      ["cocinero", "/cocina"],
      ["repartidor", "/mis-entregas"],
    ] as const)("con sesión de %s lleva a %s", async (rol, destino) => {
      useSesionStore.setState({ sesion: crearSesionVigente(rol) });
      renderizarConProveedores(
        <RequiereInvitado>
          <p>Pantalla de ingreso</p>
        </RequiereInvitado>,
      );
      expect(screen.queryByText("Pantalla de ingreso")).not.toBeInTheDocument();
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith(destino));
    });

    it("no redirige por su cuenta cuando la sesión llega después de ingresar", async () => {
      renderizarConProveedores(
        <RequiereInvitado>
          <p>Pantalla de ingreso</p>
        </RequiereInvitado>,
      );
      act(() => useSesionStore.getState().guardar(crearSesionVigente()));
      await new Promise((resolver) => setTimeout(resolver, 0));
      expect(navegacion.replace).not.toHaveBeenCalled();
    });
  });

  describe("RequiereRol", () => {
    it("el rol permitido ve el contenido", () => {
      useSesionStore.setState({ sesion: crearSesionVigente("cocinero") });
      renderizarConProveedores(
        <RequiereRol roles={["administrador", "cocinero"]}>
          <p>Cocina</p>
        </RequiereRol>,
      );
      expect(screen.getByText("Cocina")).toBeInTheDocument();
      expect(navegacion.replace).not.toHaveBeenCalled();
    });

    it("un cocinero en /usuarios vuelve a /cocina sin ver la pantalla", async () => {
      reiniciarNavegacion("/usuarios");
      useSesionStore.setState({ sesion: crearSesionVigente("cocinero") });
      renderizarConProveedores(
        <RequiereRol roles={["administrador"]}>
          <p>Usuarios y roles</p>
        </RequiereRol>,
      );
      expect(screen.queryByText("Usuarios y roles")).not.toBeInTheDocument();
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith("/cocina"));
    });

    it("un repartidor en /cocina vuelve a /mis-entregas", async () => {
      useSesionStore.setState({ sesion: crearSesionVigente("repartidor") });
      renderizarConProveedores(
        <RequiereRol roles={["administrador", "cocinero"]}>
          <p>Cocina</p>
        </RequiereRol>,
      );
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith("/mis-entregas"));
    });

    it("sin sesión muestra cargando y no redirige (lo hace RequiereSesion)", async () => {
      renderizarConProveedores(
        <RequiereRol roles={["administrador"]}>
          <p>Dashboard</p>
        </RequiereRol>,
      );
      expect(screen.getByRole("status")).toBeInTheDocument();
      await new Promise((resolver) => setTimeout(resolver, 0));
      expect(navegacion.replace).not.toHaveBeenCalled();
    });
  });

  describe("RedireccionInicial", () => {
    it("sin sesión va a /ingresar", async () => {
      renderizarConProveedores(<RedireccionInicial />);
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith("/ingresar"));
    });

    it.each([
      ["administrador", "/dashboard"],
      ["cocinero", "/cocina"],
      ["repartidor", "/mis-entregas"],
    ] as const)("con sesión de %s va a %s", async (rol, destino) => {
      useSesionStore.setState({ sesion: crearSesionVigente(rol) });
      renderizarConProveedores(<RedireccionInicial />);
      await waitFor(() => expect(navegacion.replace).toHaveBeenCalledWith(destino));
    });
  });
});
