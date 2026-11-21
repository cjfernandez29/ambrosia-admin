import { describe, expect, it } from "vitest";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import { ErrorIngreso } from "../../dominio/error-ingreso";
import { aErrorIngreso } from "../../infraestructura/mappers/mapeador-error-ingreso";
import { CODIGO_RESPUESTA_INVALIDA, aSesion } from "../../infraestructura/mappers/mapeador-sesion";

const dtoValido = {
  usuario: {
    id: "usuario-cocinero",
    nombre: "Luis Mendoza",
    correo: "cocinero@ambrosia.com",
    rol: "cocinero",
    iniciales: "LM",
  },
  expiraEn: "2026-11-21T22:00:00.000Z",
};

function capturar(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return null;
}

describe("aSesion", () => {
  it("convierte el DTO en Sesion con fecha Date", () => {
    expect(aSesion(dtoValido)).toEqual({
      usuario: dtoValido.usuario,
      expiraEn: new Date("2026-11-21T22:00:00.000Z"),
    });
  });

  it.each([
    ["nulo", null],
    ["sin usuario", { ...dtoValido, usuario: undefined }],
    ["rol desconocido", { ...dtoValido, usuario: { ...dtoValido.usuario, rol: "cajero" } }],
    ["fecha inválida", { ...dtoValido, expiraEn: "mañana" }],
  ])("rechaza un DTO %s con RESPUESTA_INVALIDA", (_caso, dto) => {
    const error = capturar(() => aSesion(dto));
    expect(error).toBeInstanceOf(ErrorAplicacion);
    expect((error as ErrorAplicacion).codigo).toBe(CODIGO_RESPUESTA_INVALIDA);
  });
});

describe("aErrorIngreso", () => {
  it.each([
    ["CREDENCIALES_INVALIDAS", "credenciales"],
    ["USUARIO_INACTIVO", "inactivo"],
  ])("%s → %s", (codigo, motivo) => {
    const error = aErrorIngreso(new ErrorAplicacion(codigo, "x"));
    expect(error).toBeInstanceOf(ErrorIngreso);
    expect((error as ErrorIngreso).motivo).toBe(motivo);
  });

  it("DEMASIADOS_INTENTOS lee reintentarEn de los campos y tolera campos inválidos", () => {
    const conFecha = aErrorIngreso(
      new ErrorAplicacion("DEMASIADOS_INTENTOS", "x", {
        campos: { reintentarEn: "2026-11-21T15:15:00.000Z" },
      }),
    ) as ErrorIngreso;
    expect(conFecha.reintentarEn).toEqual(new Date("2026-11-21T15:15:00.000Z"));
    const sinFecha = aErrorIngreso(new ErrorAplicacion("DEMASIADOS_INTENTOS", "x")) as ErrorIngreso;
    expect(sinFecha).toMatchObject({ motivo: "bloqueado", reintentarEn: null });
  });

  it("deja pasar los demás errores", () => {
    const interno = new ErrorAplicacion("INTERNO", "x");
    const otro = new TypeError("x");
    expect(aErrorIngreso(interno)).toBe(interno);
    expect(aErrorIngreso(otro)).toBe(otro);
  });
});
