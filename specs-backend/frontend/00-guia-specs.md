# SPEC 00 · Guía común de las specs

> Se aplica a TODAS las specs (02 a 15). Cada spec solo describe lo propio y remite aquí para lo común.
> Fuente de verdad: `ambrosia-frontend/CEREBRO.md`. Si algo de una spec contradice el cerebro, gana el cerebro y se corrige la spec.

## 1 · Plantilla de una spec

1. **Objetivo** — qué queda funcionando, en una frase de usuario.
2. **Alcance** — entra / no entra.
3. **Contrato de API** (`src/api/<recurso>.contrato.ts`) — DTO, esquemas Zod, endpoints.
4. **Servidor mock** (`src/mock-server/`) — sección de `db.ts`, semilla, escenarios, handler, cálculos.
5. **Dominio** — entidades, esquemas, reglas puras, puertos.
6. **Aplicación** — casos de uso.
7. **Infraestructura** — mapeador, adaptador mock, fábrica, stores.
8. **Componentes y rutas** — pantallas, hooks, textos, rutas de `src/app`.
9. **Pruebas** — qué se prueba en cada capa.
10. **Criterios de aceptación**.
11. **Supuestos y pendientes**.

## 2 · Camino dorado (orden para implementar un recurso de punta a punta)

```
 1. src/api/<recurso>.contrato.ts            DTO + esquemas Zod + ENDPOINTS
 2. src/mock-server/db.ts                     agrega su sección al esquema de la base
 3. src/mock-server/seed.ts + scenarios.ts    datos ficticios por escenario
 4. src/mock-server/handlers/<recurso>.ts     valida entrada, aplica reglas del backend, responde DTO / ErrorApi
 5. src/mock-server/index.ts                  lo expone en servidorMock.<recurso>
 6. modulos/<m>/dominio/                      entidad + esquema (satisfies) + reglas + PUERTO
 7. modulos/<m>/infraestructura/mappers/      DTO → entidad (valida con el esquema del dominio)
 8. modulos/<m>/infraestructura/mocks/        adaptador: esperar() + servidorMock + mapeador + ErrorApi → error de dominio
 9. modulos/<m>/infraestructura/fabrica-*.ts  elige mock / http con USAR_MOCKS
10. modulos/<m>/aplicacion/                   un caso de uso por archivo, recibe el puerto
11. modulos/<m>/componentes/hooks/            TanStack Query (claves en claves-consulta.ts)
12. modulos/<m>/componentes/                  pantalla + piezas + <modulo>.textos.ts
13. modulos/<m>/index.ts                      barril: solo lo que otros necesitan
14. src/app/(app)/<ruta>/page.tsx             ruta delgada: importa la pantalla del barril
15. tests/ en cada capa + src/mock-server/tests/
```

### Forma de un adaptador mock

```ts
// modulos/perfil/infraestructura/mocks/repositorio-perfil-mock.ts
export function crearRepositorioPerfilMock(retrasoMs = env.retrasoMockMs): RepositorioPerfil {
  return {
    async obtener() {
      await esperar(retrasoMs);
      return conErroresDeDominio(() => aPerfil(servidorMock.perfil.obtener()));
    },
    // …
  };
}
```

- Funciones fábrica que devuelven objetos (no clases).
- `conErroresDeDominio()` (en `shared/infraestructura/`, SPEC 03) traduce `ErrorApi` → `ErrorNoEncontrado` / `ErrorValidacion` / `ErrorConflicto` / `ErrorAplicacion`.
- El mapeador **siempre** valida con Zod lo que llega (también desde el mock).

### Forma de una fábrica

```ts
export function crearRepositorioPerfil(): RepositorioPerfil {
  return USAR_MOCKS ? crearRepositorioPerfilMock() : crearRepositorioPerfilHttp();
}
```

`USAR_MOCKS` (de `shared/config/flags.ts`, SPEC 03) es una comparación literal de `process.env.NEXT_PUBLIC_USAR_MOCKS`: así el build de producción sin mocks elimina el servidor mock del bundle.

### Forma de un hook

```ts
// componentes/hooks/claves-consulta.ts
export const clavesPerfil = { todo: ["perfil"] as const };

// componentes/hooks/use-perfil.ts
const repositorio = crearRepositorioPerfil(); // raíz de composición: una vez por módulo
export function usePerfil() {
  return useQuery({ queryKey: clavesPerfil.todo, queryFn: () => obtenerPerfil(repositorio) });
}
```

Mutaciones: `useMutation` → en `onSuccess` se escribe la respuesta del servidor con `setQueryData` (o se invalida la clave) y se muestra el aviso breve. Nada de actualizaciones optimistas salvo que la spec lo pida.

## 3 · Reglas de pantallas

- Cada pantalla de datos maneja **cuatro estados**: cargando (`Cargando` o esqueleto del tamaño final), error (`EstadoError` con "Reintentar"), vacío (`EstadoVacio`) y datos.
- Las pantallas son Client Components (`"use client"`) porque leen del servidor mock (vive en el navegador). La ruta `page.tsx` sigue siendo Server Component y solo importa la pantalla.
- Un solo **botón principal** (naranja) por pantalla.
- Todo texto visible en `<modulo>.textos.ts`; todo color/radio/sombra desde el tema.
- Íconos de Lucide con `strokeWidth={1.9}` (vía `Icono` de `shared/componentes`).
- `metadata` con título por ruta: `"<Pantalla> · Ambrosía"`.
- Accesibilidad: botones reales, `aria-label` en botones de solo ícono, `aria-current="page"` en navegación, foco visible, áreas táctiles ≥ 44 px, `aria-live="polite"` en contenido que cambia solo.

## 4 · Reglas de seguridad que se repiten

- Toda entrada del usuario pasa por un esquema Zod del dominio (formularios con React Hook Form + `zodResolver`).
- Todo parámetro de ruta (`[id]`) y de búsqueda (`?volver=`) se valida antes de usarse.
- Redirecciones solo a rutas internas (empiezan con `/`, no con `//`, sin esquema).
- El servidor mock revalida todo (el frontend nunca es la única barrera).
- Nada de `dangerouslySetInnerHTML`; textos con negrita vía `TextoConNegritas`.

## 5 · Definición de terminado (cada spec)

- [ ] `pnpm verificar` en verde (tipos + lint + pruebas).
- [ ] `pnpm test:cobertura` ≥ 90 % en `dominio/`, `aplicacion/`, `shared/utils/` y `src/mock-server/`.
- [ ] `pnpm build` sin errores.
- [ ] Probado a 375, 768 y 1280 px sin desborde horizontal ni errores en consola.
- [ ] Recorrido con teclado de la pantalla nueva (Tab, Enter, Escape en ventanas).
- [ ] Sin colores hex fuera de `src/styles/tokens/`; sin textos fijos fuera de `*.textos.ts`.
- [ ] Sin comentarios en el código; solo `// TODO:` donde falte el backend real (`CEREBRO.md` §4).
- [ ] Módulo nuevo registrado en `MODULOS` de `eslint.config.mjs` (ya están los 12 originales; `legal` se agrega en la SPEC 14).
- [ ] `CEREBRO.md` actualizado si cambió una decisión; estado en `CLAUDE.md`; spec marcada como implementada.
- [ ] Un commit por spec: `SPEC NN: <título>` (solo cuando el dueño lo pida).

## 6 · Datos ficticios de referencia

Los números siguen las decisiones de negocio del cerebro (§12): reparto 35/40/25 sobre el gasto total del día. Reemplazan a los números del diseño original (582, 742, 2,488), que ya no aplican.

| Dato               | Valor                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Usuario            | Carlos Ramírez · carlos.ramirez@gmail.com · iniciales CR                                                                                           |
| Medidas            | Hombre · 53 años · 180 cm · 85.5 kg · sedentario (×1.2) · sin báscula                                                                              |
| Plan (sin control) | IMC 26.4 (sobrepeso) · GER 1,720 · **gasto total base 2,064** · objetivo "Bajar de peso" (−10 % en 6 meses) · proteína 1.6 g/kg = 137 g            |
| Reparto base       | Desayuno 722 (07:30) · **Almuerzo 826** (13:00) · Cena 516 (19:30)                                                                                 |
| Control de hoy     | Correr moderado (MET 7.3) · 60 min · +624 kcal · **gasto total de hoy 2,688**                                                                      |
| Reparto de hoy     | Desayuno 941 · **Almuerzo de hoy 1,075** · Cena 672                                                                                                |
| Perfil             | Alergia: Lechuga · No me gusta: Cebolla                                                                                                            |
| Menú               | Seco de pollo S/ 17.90 · Pescado a la plancha S/ 18.90 · Lomo saltado S/ 19.90 · Ensalada César con pollo S/ 16.90 (lleva lechuga → no disponible) |
| Pedido             | Delivery Chiclayo S/ 5.00 · Av. Luis Gonzales 1250 · Ref.: frente al parque · total S/ 22.90 · #AM-1024                                            |
| Local              | Local Ambrosía · Centro · Av. Balta 1020, Chiclayo (ficticio)                                                                                      |
| Atención           | 123 123 123 · pedidos hasta las 11:00 a. m.                                                                                                        |

Los cálculos del servidor mock (que imitan a la API de Metabolica) reproducen estos números con estos datos de entrada y se prueban en `src/mock-server/tests/calculos/`:

- IMC = 85.5 / 1.80² = **26.4** · GER Mifflin-St Jeor = 10·85.5 + 6.25·180 − 5·53 + 5 = **1,720**
- Gasto total base = 1,720 × 1.2 = **2,064** → 35 % / 40 % / 25 % = 722.4 / 825.6 / 516 → **722 / 826 / 516**
- Gasto total de hoy = 2,064 + 624 = **2,688** → 940.8 / 1,075.2 / 672 → **941 / 1,075 / 672**

Los escenarios guardan estos mismos valores (calculados, no escritos a mano).
