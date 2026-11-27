export const PREFIJO_ADMIN = "/admin";

// TODO: confirmar con el equipo de backend cada ruta que agreguen las specs (specs-backend/admin/BACKEND.md, SPEC 20).
export const ENDPOINTS = {
  sesion: {
    iniciar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/sesion` },
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/sesion` },
    cerrar: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/sesion` },
  },
  configuracion: {
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/configuracion` },
    guardarPedidos: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/pedidos` },
    guardarFranjas: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/franjas` },
    guardarZonas: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/zonas` },
    guardarPuntosRecojo: {
      metodo: "PUT",
      ruta: `${PREFIJO_ADMIN}/configuracion/puntos-recojo`,
    },
    guardarMetodosPago: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/metodos-pago` },
  },
  platos: {
    listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos` },
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
    crear: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/platos` },
    editar: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
    eliminar: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
    siguienteCodigo: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos/siguiente-codigo` },
  },
  categoriasPlato: {
    listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/categorias-plato` },
    crear: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/categorias-plato` },
    editar: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/categorias-plato/{id}` },
    eliminar: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/categorias-plato/{id}` },
  },
  menuDelDia: {
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/menu-del-dia` },
    agregarPlato: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/menu-del-dia/{seccion}/platos` },
    quitarPlato: {
      metodo: "DELETE",
      ruta: `${PREFIJO_ADMIN}/menu-del-dia/{seccion}/platos/{platoId}`,
    },
    cambiarDisponibilidad: {
      metodo: "PATCH",
      ruta: `${PREFIJO_ADMIN}/menu-del-dia/{seccion}/platos/{platoId}`,
    },
  },
  clientes: {
    listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/clientes` },
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/clientes/{id}` },
    historial: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/clientes/{id}/pedidos` },
    comentarios: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/clientes/{id}/comentarios` },
  },
  pedidos: {
    listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pedidos` },
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pedidos/{id}` },
    cambiarEstado: { metodo: "PATCH", ruta: `${PREFIJO_ADMIN}/pedidos/{id}/estado` },
    contadoresPorEstado: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pedidos/contadores-por-estado` },
  },
  pagos: {
    pendientes: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pagos/pendientes` },
    confirmar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/pagos/{pedidoId}/confirmar` },
    rechazar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/pagos/{pedidoId}/rechazar` },
    confirmados: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pagos/confirmados` },
    captura: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/pagos/{pedidoId}/captura` },
  },
  cocina: {
    pedidos: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/cocina/pedidos` },
    empezar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/cocina/pedidos/{id}/empezar` },
    listo: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/cocina/pedidos/{id}/listo` },
    etiqueta: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/cocina/pedidos/{id}/etiqueta` },
  },
  produccion: {
    obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/produccion` },
  },
  entregas: {
    listos: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/entregas/listos` },
    asignados: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/entregas/asignados` },
    repartidores: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/repartidores` },
    entregaDirecta: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/entregas/{id}/entrega-directa` },
    asignar: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/entregas/{id}/asignar` },
    misEntregas: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/mis-entregas` },
    marcarEntregado: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/mis-entregas/{id}/entregado` },
  },
  dashboard: {
    resumen: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/dashboard` },
    contadores: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/contadores` },
  },
  usuarios: {
    listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/usuarios` },
    crear: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/usuarios` },
    editar: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/usuarios/{id}` },
    cambiarEstado: { metodo: "PATCH", ruta: `${PREFIJO_ADMIN}/usuarios/{id}/estado` },
  },
  cuenta: {
    cambiarContrasena: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/me/contrasena` },
  },
} as const;
