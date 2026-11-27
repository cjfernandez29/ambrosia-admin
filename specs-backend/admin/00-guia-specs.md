# SPEC 00 · Guía común de las specs

> Se aplica a TODAS las specs. Cada spec solo describe lo propio y remite aquí para lo común.
> Fuente de verdad: `ambrosia-admin/CEREBRO.md`. Si una spec contradice el cerebro, gana el cerebro y se corrige la spec.

## 1 · Plantilla de una spec

1. **Objetivo** — qué queda funcionando, en una frase de usuario.
2. **Alcance** — entra / no entra.
3. **Roles** — quién la usa y qué ve cada rol.
4. **Contrato de API** (`src/api/<recurso>.contrato.ts`) — DTO, esquemas Zod, endpoints.
5. **Servidor mock** (`src/mock-server/`) — sección de `db.ts`, semilla, handler, reglas, permisos.
6. **Dominio** — entidades, esquemas, reglas puras, puertos.
7. **Aplicación** — casos de uso.
8. **Infraestructura** — mapeador, adaptador mock (con `// TODO:` del endpoint), fábrica, stores.
9. **Componentes y rutas** — pantallas, hooks, textos, rutas, comportamiento en los 4 tamaños.
10. **Pruebas**.
11. **Criterios de aceptación**.
12. **Backend** — lo que se agrega a `BACKEND.md`.
13. **Supuestos y pendientes**.

## 2 · Camino dorado

```
 1. src/api/<recurso>.contrato.ts            DTO + esquemas Zod + ENDPOINTS
 2. src/mock-server/db.ts                     agrega su sección al esquema
 3. src/mock-server/seed.ts + scenarios.ts    datos ficticios del escenario demo  (// TODO: vendrá de la BD)
 4. src/mock-server/handlers/<recurso>.ts     sesión (401) + rol (403) + validación + reglas → DTO / ErrorApi
 5. src/mock-server/index.ts                  servidorMock.<recurso>
 6. modulos/<m>/dominio/                      entidad + esquema + reglas + PUERTO
 7. modulos/<m>/infraestructura/mappers/      DTO → entidad (valida con Zod)
 8. modulos/<m>/infraestructura/mocks/        esperar() + servidorMock + mapeador   (// TODO: <MÉTODO> <ruta>)
 9. modulos/<m>/infraestructura/fabrica-*.ts  mock / http con USAR_MOCKS
10. modulos/<m>/aplicacion/                   un caso de uso por archivo
11. modulos/<m>/componentes/hooks/            TanStack Query (claves en claves-consulta.ts)
12. modulos/<m>/componentes/                  pantalla + piezas + <modulo>.textos.ts
13. modulos/<m>/index.ts                      barril
14. src/app/(admin)/<ruta>/page.tsx           ruta delgada con <RequiereRol>
15. tests/ en cada capa + src/mock-server/tests/
16. BACKEND.md                                endpoints, DTO, reglas y permisos de la spec
```

### Forma de un adaptador mock

```ts
export function crearRepositorioPedidosMock(retrasoMs = env.retrasoMockMs): RepositorioPedidos {
  return {
    async listar(filtro) {
      await esperar(retrasoMs);
      // TODO: GET /admin/pedidos?estado=&q=&pagina= (BACKEND.md §Pedidos)
      return conErroresDeDominio(() => aPaginaPedidos(servidorMock.pedidos.listar(filtro)));
    },
  };
}
```

El ejemplo lleva el único tipo de comentario permitido. Funciones fábrica que devuelven objetos; `conErroresDeDominio()` traduce `ErrorApi`; el mapeador siempre valida con Zod.

### Forma de un hook

```ts
const repositorio = crearRepositorioPedidos();
export function usePedidos(filtro: FiltroPedidos) {
  return useQuery({
    queryKey: clavesPedidos.lista(filtro),
    queryFn: () => listarPedidos(repositorio, filtro),
  });
}
```

Mutaciones: `useMutation` → `onSuccess` invalida la clave (prefijo `["pedidos"]` para todo lo que cambia un pedido) y muestra el aviso breve. Sin actualizaciones optimistas salvo que la spec lo pida. Sondeo: `refetchInterval: 15_000` y `refetchIntervalInBackground: false` donde el cerebro lo indica.

## 3 · Reglas de pantallas

- Cuatro estados: cargando (esqueleto del tamaño final), error (`EstadoError` con "Reintentar"), vacío (`EstadoVacio` con el texto del diseño) y datos.
- Pantallas `"use client"` (leen del servidor mock del navegador); `page.tsx` es Server Component, exporta `metadata` (`"<Pantalla> · Ambrosía Admin"`) y envuelve la pantalla en `<RequiereRol roles={[...]}>`.
- Un solo botón principal (naranja) por pantalla.
- Todo texto visible en `<modulo>.textos.ts`; todo color/radio/sombra desde el tema.
- Paginación en tablas largas (tamaño de página que indique la spec; por defecto 10).
- **4 tamaños**: probar a 375, 768, 1280 y 1536 px sin desborde horizontal de la página.
- Accesibilidad: botones reales, `aria-label` en botones de ícono, `aria-current="page"`, foco visible, áreas ≥ 44 px, `aria-live="polite"` en contadores y avisos, tablas con `<th scope>`.

## 4 · Reglas de seguridad que se repiten

- Toda entrada pasa por Zod (React Hook Form + `zodResolver`).
- Todo parámetro de ruta (`[id]`) y de búsqueda (`?estado=`, `?pagina=`) se valida; si no es válido se usa el valor por defecto o se muestra 404.
- Redirecciones solo a rutas internas (`/` y no `//`).
- El servidor mock revalida sesión, rol y reglas en cada handler.
- Nada de `dangerouslySetInnerHTML`.
- Nada sensible en `localStorage` (ni contraseña ni token); lo persistido se valida al leer.

## 5 · Definición de terminado

- [ ] `pnpm verificar` en verde.
- [ ] `pnpm test:cobertura` ≥ 90 % en `dominio/`, `aplicacion/`, `shared/utils/`, `src/api/` y `src/mock-server/`.
- [ ] `pnpm build` sin errores.
- [ ] Probado a 375, 768, 1280 y 1536 px, sin errores en consola.
- [ ] Probado con cada rol: el que puede la usa; los otros son redirigidos y el mock responde 403.
- [ ] Recorrido con teclado (Tab, Enter, Escape en ventanas).
- [ ] Sin colores hex fuera de `src/styles/tokens/`; sin textos fijos fuera de `*.textos.ts`.
- [ ] Sin comentarios; `// TODO:` en cada punto donde irá una API.
- [ ] `BACKEND.md` actualizado con la sección de la spec.
- [ ] `CEREBRO.md` (si cambió una decisión), estado en `CLAUDE.md`, spec marcada como implementada.
- [ ] `pnpm audit` sin vulnerabilidades altas.
- [ ] Un commit por spec `SPEC NN: <título>` (solo cuando el dueño lo pida).

## 6 · Datos ficticios de referencia (escenario `demo`)

| Dato               | Valor                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Equipo             | Ana Castillo (administrador) · Luis Mendoza (cocinero) · Pedro Silva, Jorge Ruiz, Hugo Vega (repartidores)                  |
| Accesos            | `administrador@ambrosia.com`, `cocinero@ambrosia.com`, `repartidor1@`…`repartidor3@ambrosia.com` · `12345`                  |
| Fecha del diseño   | Sábado 31 de octubre (el mock usa el día real de Lima)                                                                      |
| Platos             | Seco de pollo, Lomo saltado, Pescado a la plancha, César de pollo, Estofado de pollo, Crema de zapallo… (códigos `PLA001`…) |
| Secciones del menú | Menús - Almuerzos · Carbohidratos · Ensaladas · Bebidas naturales · con stevia                                              |
| Clientes           | Carlos Ramírez, Rosa Díaz, Lucía Torres, Diego Paredes, María López…                                                        |
| Franjas            | Inmediata · 12:00 – 12:30 · 12:30 – 1:00 · 1:00 – 1:30 · 1:30 – 2:00 (2:00 – 2:30 desactivada)                              |
| Métodos de pago    | Yape · Plin · Transferencia                                                                                                 |
| Local              | Local Ambrosía · Centro (dirección pendiente: `[DIRECCIÓN DEL LOCAL]` en el diseño)                                         |

Los nombres y montos son ficticios; los que dependen de un pendiente (`CEREBRO.md` §12) no se fijan hasta que el dueño responda.
