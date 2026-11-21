# SPEC 02 · Sistema de diseño del admin

> Estado: **implementada** (21-nov-2026) · Depende de: 01 · Guía: `specs/00-guia-specs.md` · Cerebro: §6, §10, §12.1

## 1 · Objetivo

Tener en `shared/componentes/` y `src/styles/` todas las piezas visuales que repiten las pantallas del diseño del admin, probadas y visibles en `/sistema-diseno` (solo desarrollo).

## 2 · Alcance

**Entra:** tokens nuevos, tipografía en 4 tamaños, overrides MUI nuevos, componentes compartidos del admin, utilidad de paginación, página de muestra.
**No entra:** datos reales, pantallas de negocio, APIs (esta spec no agrega endpoints ni `// TODO:`).

## 3 · Tokens y tema (`src/styles/`)

- `colors.ts`: `fondoAdmin #EEF2E6` (fondo de la app: `background.default`), `textoMedio #3c5230`, `interruptorApagado #A9BE93`, `fondoAlerta #FFEFC9` / `textoAlerta #8a4b00`, `fondoIconoMiel`.
- `coloresEtapaPedido` (pastillas) y `coloresBloqueEtapa` (bloques del dashboard) por **etapa** (`CEREBRO.md` §12.1): `pago_por_confirmar`, `pago_rechazado`, `por_preparar`, `en_cocina`, `listo_para_entregar`, `en_camino`, `entregado`. Tipo `TonoEtapa`.
  - **Ajuste de contraste:** el diseño pone "En camino" en blanco sobre `#75a201` (3.0:1, no cumple AA); se usa blanco sobre `#4c6f00` (5.9:1). "Pago rechazado" usa `#F2D7D2 / #8c3b2b` tachado, como el diseño.
- `typography.ts`: `tamanoResponsivo` acepta `escritorioAmplio` (2xl; si falta, repite el de escritorio). Variantes nuevas: `tituloPagina` (19 / 22 / 22 / 24), `cifraIndicador` (28 / 36 / 40 / 44), `etiquetaAdmin`, `encabezadoTabla`, `textoTabla`.
- `spacing.ts`: márgenes de pantalla del admin en 4 tamaños (14 / 18 / 24×28 / 28×36), `anchoMaximo.admin` 1680, alturas del diseño (`botonAdmin` 44, `campoAdmin` 46, `chipFiltro` 38, `botonPagina` 36, `pastillaEstado` 28, `insignia` 22, barras 64 / 56) y anchos (`menuLateralAdmin` 232, `buscador` 300, `selectorFiltro` 220, mosaicos 46 / 34).
- `radii.ts`: `mosaicoIcono` 15, `mosaicoIconoPequeno` 11. `shadows.ts`: `pista`, `indicadorDestacado`, `menuDesplegable`.
- `styles/components/`: `table.ts` (`MuiTableCell`, `MuiTableRow`), `switch.ts`, `tooltip.ts`, `tabs.ts` (`MuiTabs`, `MuiTab`). Botones y campos usan las alturas del admin (44 / 46 px).
- `ContenedorPantalla` usa por defecto el ancho `admin` y los márgenes de 2xl.

## 4 · Componentes (`shared/componentes/`)

| Componente         | Qué hace                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `TablaPaginada`    | tabla con `th scope="col"`, filas, texto vacío, paginación al pie; en celular solo columnas `esencial`; en tablet desplazamiento horizontal |
| `Paginacion`       | "Mostrando x–y de n <unidad>", Anterior / Siguiente, páginas con "…" (`calcularPaginacion`); en celular solo íconos y sin resumen           |
| `TarjetaIndicador` | mosaico de ícono + etiqueta + cifra + detalle o enlace; tonos `hoja`, `miel`, `destacado` (verde bosque)                                    |
| `PastillaEstado`   | etapa del pedido con su par de colores                                                                                                      |
| `InsigniaContador` | contador miel con `role="status"` y nombre accesible; no se muestra con 0                                                                   |
| `FiltrosChips`     | chips con cantidad y `aria-pressed` en escritorio y 2xl; `select` en tablet y celular                                                       |
| `Buscador`         | campo `search` con ícono, botón limpiar y máximo de 80 caracteres                                                                           |
| `Interruptor`      | `Switch` con `role="switch"` y etiqueta "Activar / Desactivar <nombre>"                                                                     |
| `EtiquetaAlergia`  | "ALERGIA: …" con ícono y color de alerta; no se muestra sin alergias                                                                        |
| `AvisoBloqueo`     | "<Módulo> · Bloqueado" + motivo                                                                                                             |
| `Pista`            | pastilla enfocable con tooltip (`NOTA`, `ALERGIAS`)                                                                                         |
| `EncabezadoAdmin`  | título de página (`h1`), fecha larga de Lima (oculta en celular), descripción y acción principal                                            |

Utilidad nueva: `shared/utils/pagination.ts` (`calcularPaginacion`, `SALTO_PAGINAS`). Ayuda de pruebas: `shared/tests/setup/simular-ancho.ts`.

## 5 · Rutas

`src/app/(desarrollo)/sistema-diseno/` (404 en producción). Sin guarda de sesión hasta la SPEC 04 (entonces se envuelve en `RequiereSesion` + `RequiereRol(["administrador"])`).

## 6 · Pruebas

- `styles/tests`: contraste ≥ 4.5 de cada pastilla, bloque y pares nuevos; variantes, tamaños en los 4 puntos de quiebre y overrides nuevos.
- `shared/tests/utils/pagination.test.ts`: primera, intermedia, última, fuera de rango, vacía, valores inválidos.
- `shared/tests/componentes/piezas-admin.test.tsx` y `tabla-y-filtros.test.tsx`: cada componente (render, accesibilidad, teclado, chips ↔ select, columnas esenciales, paginación en escritorio y celular).

## 7 · Criterios de aceptación

- [x] `pnpm verificar` en verde (33 archivos, 210 pruebas); cobertura total 98.7 %.
- [x] `pnpm build` sin errores.
- [x] `/sistema-diseno` revisada a 375, 768, 1280 y 1536 px sin desborde horizontal ni errores en consola.
- [x] Ningún color fuera de `tokens/`; sin comentarios.

## 8 · Backend

Nada (sin APIs).

## 9 · Pendientes

Ninguno.
