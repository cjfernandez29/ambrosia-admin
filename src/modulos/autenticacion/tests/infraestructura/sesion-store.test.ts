import { beforeEach, describe, expect, it } from "vitest";
import {
  CLAVE_SESION,
  hidratarSesion,
  useSesionStore,
} from "../../infraestructura/stores/sesion.store";
import { crearSesionDePrueba } from "../fakes/proveedor-sesion-fake";

const FUTURO = new Date(Date.now() + 24 * 60 * 60 * 1000);
const PASADO = new Date(Date.now() - 24 * 60 * 60 * 1000);

function guardarCrudo(valor: unknown) {
  localStorage.setItem(CLAVE_SESION, typeof valor === "string" ? valor : JSON.stringify(valor));
}

function sesionPersistida(expiraEn: Date) {
  const sesion = crearSesionDePrueba("cocinero", expiraEn);
  return { state: { sesion: { ...sesion, expiraEn: expiraEn.toISOString() } }, version: 1 };
}

function sesionEnAlmacenamiento(): unknown {
  const crudo = localStorage.getItem(CLAVE_SESION);
  return crudo ? (JSON.parse(crudo) as { state: { sesion: unknown } }).state.sesion : null;
}

describe("useSesionStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useSesionStore.setState({ sesion: null, hidratada: false, cerradaPorUsuario: false });
  });

  it("hidrata una sesión válida y vigente con su rol", async () => {
    guardarCrudo(sesionPersistida(FUTURO));
    await useSesionStore.persist.rehydrate();
    const { sesion, hidratada } = useSesionStore.getState();
    expect(hidratada).toBe(true);
    expect(sesion?.usuario.rol).toBe("cocinero");
    expect(sesion?.expiraEn).toEqual(FUTURO);
  });

  it.each([
    ["JSON roto", "{roto"],
    ["forma desconocida", { state: { sesion: { usuario: "yo" } }, version: 1 }],
    [
      "rol inventado",
      (() => {
        const base = sesionPersistida(FUTURO);
        return {
          ...base,
          state: {
            sesion: {
              ...base.state.sesion,
              usuario: { ...base.state.sesion.usuario, rol: "dueno" },
            },
          },
        };
      })(),
    ],
    ["versión distinta", { ...sesionPersistida(FUTURO), version: 9 }],
  ])("descarta lo guardado con %s", async (_caso, valor) => {
    guardarCrudo(valor);
    await useSesionStore.persist.rehydrate();
    expect(useSesionStore.getState()).toMatchObject({ sesion: null, hidratada: true });
    expect(sesionEnAlmacenamiento()).toBeNull();
  });

  it("descarta la sesión vencida al hidratar", async () => {
    guardarCrudo(sesionPersistida(PASADO));
    await useSesionStore.persist.rehydrate();
    expect(useSesionStore.getState().sesion).toBeNull();
    expect(sesionEnAlmacenamiento()).toBeNull();
  });

  it("guardar persiste solo el usuario y la expiración, sin contraseña ni token", () => {
    useSesionStore.getState().guardar(crearSesionDePrueba("cocinero", FUTURO));
    const crudo = localStorage.getItem(CLAVE_SESION) ?? "";
    expect(JSON.parse(crudo)).toEqual({
      state: {
        sesion: {
          usuario: crearSesionDePrueba("cocinero").usuario,
          expiraEn: FUTURO.toISOString(),
        },
      },
      version: 1,
    });
    expect(crudo).not.toMatch(/contrasena|token/i);
  });

  it("limpiar recuerda si la cerró el usuario", () => {
    const { guardar, limpiar } = useSesionStore.getState();
    guardar(crearSesionDePrueba());
    limpiar({ porUsuario: true });
    expect(useSesionStore.getState()).toMatchObject({ sesion: null, cerradaPorUsuario: true });
    guardar(crearSesionDePrueba());
    expect(useSesionStore.getState().cerradaPorUsuario).toBe(false);
    limpiar();
    expect(useSesionStore.getState().cerradaPorUsuario).toBe(false);
  });

  it("hidratarSesion no vuelve a hidratar si ya lo hizo", async () => {
    await useSesionStore.persist.rehydrate();
    guardarCrudo(sesionPersistida(FUTURO));
    hidratarSesion();
    expect(useSesionStore.getState().sesion).toBeNull();
  });
});
