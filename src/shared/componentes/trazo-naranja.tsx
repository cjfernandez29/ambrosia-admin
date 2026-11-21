import { colores } from "@/styles";

export interface PropsTrazoNaranja {
  ancho?: number;
}

export function TrazoNaranja({ ancho = 96 }: PropsTrazoNaranja) {
  const alto = 12;
  return (
    <svg
      width={ancho}
      height={alto}
      viewBox={`0 0 ${ancho} ${alto}`}
      fill="none"
      aria-hidden
      focusable="false"
      style={{ display: "block" }}
    >
      <path
        d={`M2 ${alto - 3} Q ${ancho / 2} -1 ${ancho - 2} ${alto - 4}`}
        stroke={colores.naranja}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </svg>
  );
}
