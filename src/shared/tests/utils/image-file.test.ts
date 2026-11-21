import { describe, expect, it } from "vitest";
import {
  detectarFormatoPorFirma,
  esTipoImagenPermitido,
  TAMANO_MAXIMO_IMAGEN_BYTES,
  validarImagen,
} from "@/shared/utils/image-file";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
const RIFF_NO_WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45]);
const TEXTO = new TextEncoder().encode("hola, no soy una imagen");
const EXE = Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0]);

describe("detectarFormatoPorFirma", () => {
  it.each([
    ["PNG", PNG, "image/png"],
    ["JPEG", JPEG, "image/jpeg"],
    ["WebP", WEBP, "image/webp"],
  ])("reconoce %s por sus bytes mágicos", (_nombre, cabecera, tipo) => {
    expect(detectarFormatoPorFirma(cabecera)).toBe(tipo);
  });

  it.each([
    ["texto", TEXTO],
    ["un ejecutable", EXE],
    ["un RIFF que no es WebP (WAV)", RIFF_NO_WEBP],
    ["una cabecera vacía", new Uint8Array()],
  ])("no reconoce %s", (_nombre, cabecera) => {
    expect(detectarFormatoPorFirma(cabecera)).toBeNull();
  });
});

describe("validarImagen", () => {
  it("acepta PNG, JPEG y WebP cuya firma coincide con el tipo", () => {
    expect(validarImagen({ tipo: "image/png", tamanoBytes: 2048, cabecera: PNG })).toEqual({
      valida: true,
      tipo: "image/png",
    });
    expect(validarImagen({ tipo: "image/jpeg", tamanoBytes: 2048, cabecera: JPEG }).valida).toBe(
      true,
    );
    expect(validarImagen({ tipo: "image/webp", tamanoBytes: 2048, cabecera: WEBP }).valida).toBe(
      true,
    );
  });

  it("5 MB exactos se aceptan; 5 MB + 1 byte no", () => {
    expect(
      validarImagen({ tipo: "image/png", tamanoBytes: TAMANO_MAXIMO_IMAGEN_BYTES, cabecera: PNG }),
    ).toEqual({ valida: true, tipo: "image/png" });
    expect(
      validarImagen({
        tipo: "image/png",
        tamanoBytes: TAMANO_MAXIMO_IMAGEN_BYTES + 1,
        cabecera: PNG,
      }),
    ).toEqual({ valida: false, error: "muy_grande" });
  });

  it("un archivo vacío es un error", () => {
    expect(validarImagen({ tipo: "image/png", tamanoBytes: 0, cabecera: PNG })).toEqual({
      valida: false,
      error: "vacia",
    });
  });

  it.each(["image/gif", "image/svg+xml", "application/pdf", ""])(
    "el tipo %s no está permitido",
    (tipo) => {
      expect(validarImagen({ tipo, tamanoBytes: 100, cabecera: PNG })).toEqual({
        valida: false,
        error: "tipo_no_permitido",
      });
    },
  );

  it("un .png con contenido de texto o un .exe renombrado no pasan: firma_no_coincide", () => {
    expect(validarImagen({ tipo: "image/png", tamanoBytes: 100, cabecera: TEXTO })).toEqual({
      valida: false,
      error: "firma_no_coincide",
    });
    expect(validarImagen({ tipo: "image/png", tamanoBytes: 100, cabecera: EXE }).valida).toBe(
      false,
    );
  });

  it("un PNG declarado como JPEG tampoco pasa: el tipo declarado no basta", () => {
    expect(validarImagen({ tipo: "image/jpeg", tamanoBytes: 100, cabecera: PNG })).toEqual({
      valida: false,
      error: "firma_no_coincide",
    });
  });

  it("esTipoImagenPermitido distingue los tipos de la lista", () => {
    expect(esTipoImagenPermitido("image/webp")).toBe(true);
    expect(esTipoImagenPermitido("image/bmp")).toBe(false);
  });
});
