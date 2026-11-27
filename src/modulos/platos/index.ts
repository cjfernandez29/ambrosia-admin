export { PantallaPlatos } from "./componentes/pantalla-platos";
export {
  VentanaCrearCategoriaDiferida as VentanaCrearCategoria,
  VentanaDetallePlatoDiferida as VentanaDetallePlato,
} from "./componentes/ventanas-diferidas";
export type { PropsVentanaDetallePlato } from "./componentes/ventana-detalle-plato";
export type { PropsVentanaCrearCategoria } from "./componentes/ventana-crear-categoria";
export { usePlatosDelCatalogo } from "./componentes/hooks/use-platos";
export {
  useCategoriasPlato,
  useEliminarCategoriaPlato,
} from "./componentes/hooks/use-categorias-plato";
export { textosPlatos } from "./componentes/platos.textos";
export type { CategoriaPlato, PlatoCatalogo, UnidadPlato } from "./dominio/plato";
