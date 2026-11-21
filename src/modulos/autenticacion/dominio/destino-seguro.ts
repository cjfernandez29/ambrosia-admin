import { puedeVerRuta, rutaInicialDe } from "./permisos";
import type { RolEquipo } from "./rol-equipo";

export const LONGITUD_MAXIMA_DESTINO = 200;

const ORIGEN_INTERNO = "http://ambrosia-admin.interno";

function tieneCaracteresDeControl(texto: string): boolean {
  return Array.from(texto).some((caracter) => {
    const codigo = caracter.charCodeAt(0);
    return codigo < 32 || codigo === 127;
  });
}

export function esRutaInterna(valor: string): boolean {
  if (valor.length === 0 || valor.length > LONGITUD_MAXIMA_DESTINO) return false;
  if (!valor.startsWith("/") || valor.startsWith("//")) return false;
  if (valor.includes("\\") || tieneCaracteresDeControl(valor)) return false;
  try {
    return new URL(valor, ORIGEN_INTERNO).origin === ORIGEN_INTERNO;
  } catch {
    return false;
  }
}

export function destinoSeguro(volver: string | null | undefined, rol: RolEquipo): string {
  if (typeof volver === "string" && esRutaInterna(volver) && puedeVerRuta(rol, volver)) {
    return volver;
  }
  return rutaInicialDe(rol);
}
