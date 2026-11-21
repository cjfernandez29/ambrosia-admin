import Image from "next/image";
import { textosComponentes } from "./componentes.textos";

const LOGOS = {
  completo: { src: "/images/logo/logo-completo.png", ancho: 1180, alto: 1221 },
  texto: { src: "/images/logo/logo-texto.png", ancho: 1140, alto: 340 },
} as const;

export interface PropsLogoAmbrosia {
  ancho: number;
  variante?: keyof typeof LOGOS;
  prioridad?: boolean;
}

export function LogoAmbrosia({ ancho, variante = "texto", prioridad = false }: PropsLogoAmbrosia) {
  const logo = LOGOS[variante];
  const alto = Math.round((ancho * logo.alto) / logo.ancho);

  return (
    <Image
      src={logo.src}
      alt={textosComponentes.logo.alternativo}
      width={ancho}
      height={alto}
      priority={prioridad}
      style={{ display: "block", width: ancho, height: "auto" }}
    />
  );
}
