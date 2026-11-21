export const TIPOS_IMAGEN_PERMITIDOS = ["image/png", "image/jpeg", "image/webp"] as const;

export type TipoImagen = (typeof TIPOS_IMAGEN_PERMITIDOS)[number];

export const TAMANO_MAXIMO_IMAGEN_BYTES = 5 * 1024 * 1024;

export const BYTES_CABECERA_IMAGEN = 16;

export const ERRORES_IMAGEN = {
  vacia: "vacia",
  tipoNoPermitido: "tipo_no_permitido",
  muyGrande: "muy_grande",
  firmaNoCoincide: "firma_no_coincide",
} as const;

export type ErrorImagen = (typeof ERRORES_IMAGEN)[keyof typeof ERRORES_IMAGEN];

export interface ArchivoImagen {
  tipo: string;
  tamanoBytes: number;
  cabecera: Uint8Array;
}

export type ResultadoImagen =
  { valida: true; tipo: TipoImagen } | { valida: false; error: ErrorImagen };

const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const FIRMA_JPEG = [0xff, 0xd8, 0xff];
const FIRMA_RIFF = [0x52, 0x49, 0x46, 0x46];
const FIRMA_WEBP = [0x57, 0x45, 0x42, 0x50];
const POSICION_WEBP = 8;

function empiezaCon(cabecera: Uint8Array, firma: readonly number[], desde = 0): boolean {
  return firma.every((byte, indice) => cabecera[desde + indice] === byte);
}

export function esTipoImagenPermitido(tipo: string): tipo is TipoImagen {
  return (TIPOS_IMAGEN_PERMITIDOS as readonly string[]).includes(tipo);
}

export function detectarFormatoPorFirma(cabecera: Uint8Array): TipoImagen | null {
  if (empiezaCon(cabecera, FIRMA_PNG)) return "image/png";
  if (empiezaCon(cabecera, FIRMA_JPEG)) return "image/jpeg";
  if (empiezaCon(cabecera, FIRMA_RIFF) && empiezaCon(cabecera, FIRMA_WEBP, POSICION_WEBP)) {
    return "image/webp";
  }
  return null;
}

export function validarImagen({ tipo, tamanoBytes, cabecera }: ArchivoImagen): ResultadoImagen {
  if (!Number.isInteger(tamanoBytes) || tamanoBytes <= 0) {
    return { valida: false, error: ERRORES_IMAGEN.vacia };
  }
  if (!esTipoImagenPermitido(tipo)) return { valida: false, error: ERRORES_IMAGEN.tipoNoPermitido };
  if (tamanoBytes > TAMANO_MAXIMO_IMAGEN_BYTES) {
    return { valida: false, error: ERRORES_IMAGEN.muyGrande };
  }
  const formato = detectarFormatoPorFirma(cabecera);
  if (formato !== tipo) return { valida: false, error: ERRORES_IMAGEN.firmaNoCoincide };
  return { valida: true, tipo: formato };
}
