export const PREFIJO_ADMIN = "/admin";

// TODO: confirmar con el equipo de backend cada ruta que agreguen las specs (BACKEND.md, SPEC 20).
export const ENDPOINTS = {
  sesion: {
    iniciar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/sesion` },
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/sesion` },
    cerrar: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/sesion` },
  },
} as const;
