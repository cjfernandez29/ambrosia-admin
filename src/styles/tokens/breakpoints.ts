export const puntosQuiebre = {
  movil: 0,
  tablet: 768,
  escritorio: 1200,
  escritorioAmplio: 1536,
} as const;

export type PuntoQuiebre = keyof typeof puntosQuiebre;

export const anchoMenuLateralFijo = 1350;

export const consultaMenuLateralFijo = `@media (min-width:${anchoMenuLateralFijo}px)` as const;
