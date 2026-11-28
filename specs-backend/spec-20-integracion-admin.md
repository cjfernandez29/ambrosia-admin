# SPEC 20 · Integración de `ambrosia-admin` con el backend

> Estado: **pendiente** · Repositorio: `ambrosia-admin` (no toca `ambrosia-backend`) · Depende de: backend con las SPEC 01–18 publicadas (en particular 02, 04, 06, 07, 08, 14, 15, 16 y 18) · Cerebro: `ambrosia-admin/CEREBRO.md` §2.1, §7, §8 "Fase backend" y §11; `ambrosia-backend/CEREBRO.md` §5 y §6 (spec-01) · Reconciliación: SPEC 00 (`spec-00-reconciliacion.md`) R1–R4, R6, R8, R10, R16, R17, R20

Es la spec del lado web. No toca el backend: lo consume tal como lo describen las SPEC 01–18 y la reconciliación R1–R20 de la SPEC 00 (`spec-00-reconciliacion.md`). Si una spec del backend contradice esta, manda la reconciliación; las diferencias que quedan abiertas están en §13.

La plantilla de 13 secciones se adapta a una web: el "modelo de datos" pasa a ser la topología y el entorno (§3), y "dominio, casos de uso, endpoints e infraestructura" se reparten en las seis fases de trabajo (§4–§9), que se hacen en ese orden.

## 1 · Objetivo

El equipo de Ambrosía usa la web de administración contra el backend real: inicia sesión con cookie, cada pantalla lee y escribe en `/api/v1` del mismo origen, sube la foto de cada plato, edita la configuración ampliada (zonas con caja geográfica, puntos de recojo con coordenadas, métodos de pago con sus datos, entrega inmediata, porción de bebida, proveedor y feriados) y ve el teléfono del cliente donde corresponde. Al terminar no queda servidor mock en el código ni en el bundle.

## 2 · Alcance

### Entra

1. **Fase 1 · Contratos** (§4): diff de cada archivo de `src/api/`, códigos de error nuevos, endpoints nuevos y el servidor mock ajustado a la vez.
2. **Fase 2 · Pantallas** (§5): foto del plato, configuración ampliada, teléfono, método de pago `{ id, nombre }`, clientes sin plan y mensajes nuevos del menú del día, en los 4 tamaños.
3. **Fase 3 · Cliente HTTP** (§6): CSRF de doble envío, refresco único ante `TOKEN_VENCIDO`, multipart, `urlBase` relativa `/api/v1`, `rewrites` a `URL_BACKEND` y `env.ts`.
4. **Fase 4 · Adaptadores `http/`** (§7): un adaptador por puerto (16 puertos en 14 módulos), mismo mapeador, fábrica `USAR_MOCKS ? mock : http`, tabla de los 84 `// TODO:` y puertos nuevos.
5. **Fase 5 · Sesión real y seguridad** (§8): `/admin/sesion` con cookie, store solo visual, `src/proxy.ts`, CSP con nonce, métricas por `sendBeacon` (R3) y avisos de 429 y 403 `CSRF_INVALIDO`.
6. **Fase 6 · Corte** (§9): pruebas de contrato contra mock y contra http, `NEXT_PUBLIC_USAR_MOCKS=false`, borrar `src/mock-server/`, verificar el bundle y actualizar `CLAUDE.md`, `CEREBRO.md` y `README.md`.

### No entra

- Cambios en `ambrosia-backend` o en `ambrosia-frontend` (la web del cliente es la SPEC 19).
- Mapa para dibujar la caja de una zona o marcar el punto de recojo: aquí son campos numéricos. El mapa queda como mejora futura (el admin no tiene Leaflet en su lista de dependencias).
- Recortar o comprimir la foto en el navegador: el backend la re-codifica a WebP (spec-02 §6.8 y spec-08).
- Servidor de imágenes externo (pendiente P1 del backend). Las fotos y capturas se sirven por el mismo origen (§3.3).
- Suscripciones, recuperar contraseña, notificaciones push, Playwright.
- `PATCH /admin/pedidos/{id}/estado`: existe en el backend (spec-15) pero el admin ya no tiene pantalla para él (ajuste del 25-nov-2026, `CEREBRO.md` §12.3). No se agrega puerto (§7.3).
- Métricas del panel (`GET /admin/metricas-web/resumen`, spec-02): sin pantalla en esta spec.
- Dependencias nuevas: ninguna. Todo se hace con Next 16, Zod, TanStack Query y la plataforma web.

## 3 · Topología y entorno

### 3.1 · Mismo origen (R1)

```
navegador ──▶ https://admin.ambrosia.pe/ingresar, /pedidos, …      páginas de Next
          └─▶ https://admin.ambrosia.pe/api/v1/*  ──rewrite──▶  URL_BACKEND/api/v1/*
```

- La web sirve `/api/v1/*` desde su propio origen con `rewrites` de `next.config.ts` hacia `URL_BACKEND` (variable **de servidor**, nunca `NEXT_PUBLIC_*`).
- Las cookies `__Host-at`, `__Host-rt` y `csrf_token` quedan en el origen de la web. Por eso `src/proxy.ts` puede ver si hay sesión y el JavaScript de la web puede leer `csrf_token`.
- `NEXT_PUBLIC_URL_API` pasa a ser la ruta relativa `/api/v1`.
- La CSP queda con `connect-src 'self'` e `img-src 'self' data: blob:` (más el origen de `URL_CDN` si existe). Ya no se agrega el origen del backend.
- CORS del backend queda solo como defensa (`CORS_ORIGENES` con el origen de la web).
- El backend debe tener `trustProxy` (spec-01 §7) para ver la IP real detrás del servidor de Next; Next agrega `X-Forwarded-For` al reescribir.

### 3.2 · Desarrollo (R2)

| Servicio | URL | Cómo se levanta |
|---|---|---|
| Web del cliente | `http://localhost:3004` | `pnpm dev` en `ambrosia-frontend` |
| Web del admin | `http://127.0.0.1:3005` | `pnpm dev` en `ambrosia-admin` (pasa a `next dev -H 127.0.0.1 -p 3005`) |
| Backend | `http://localhost:4000` | `pnpm dev` en `ambrosia-backend` |

- Las dos webs usan hosts distintos (`localhost` y `127.0.0.1`) para que no compartan cookies: las cookies no se separan por puerto.
- Las dos reescriben `/api/v1/*` a `http://localhost:4000`.
- `localhost` y `127.0.0.1` son contextos seguros, así que las cookies `__Host-` con `Secure` funcionan sin https.
- Hay que abrir el admin siempre en `http://127.0.0.1:3005`. Si alguien lo abre en `localhost:3005`, comparte cookies con la web del cliente y una sesión pisa a la otra. `README.md` lo advierte.
- `CORS_ORIGENES` del backend en desarrollo: `http://localhost:3004,http://127.0.0.1:3005` (spec-01 §9).

### 3.3 · Fotos y capturas por el mismo origen

- `fotoUrl` (spec-08) y `capturaUrl` (spec-14) apuntan a `GET /api/v1/archivos/*clave` del backend (spec-02 §6.8).
- La web las muestra con `<img>` desde una **ruta relativa** (`/api/v1/archivos/…`), que pasa por el mismo rewrite. Así `img-src 'self'` basta para fotos y capturas firmadas.
- Si el backend devuelve una URL absoluta (hoy spec-01 tiene `ARCHIVOS_URL_PUBLICA=http://localhost:4000/api/v1/archivos`), el mapeador la convierte a relativa: se queda con `pathname + search` solo si `pathname` empieza con `/api/v1/archivos/`; si no, la respuesta es inválida (`RESPUESTA_INVALIDA`). Se pide al backend `ARCHIVOS_URL_PUBLICA=/api/v1/archivos` (§13, I1).
- Las fotos se muestran con `<img loading="lazy" decoding="async">` y no con `next/image`: el backend ya entrega WebP de 480 px (spec-18 #02) y así no se agrega un salto por el optimizador de imágenes.

### 3.4 · Variables de entorno

| Variable | Dónde | Valor en desarrollo | Valor en producción | Desde |
|---|---|---|---|---|
| `NEXT_PUBLIC_USAR_MOCKS` | navegador y servidor | `true` hasta la Fase 6, después `false` | se borra en la Fase 6 | hoy |
| `NEXT_PUBLIC_RETRASO_MOCK_MS` | navegador | `300` | se borra en la Fase 6 | hoy |
| `NEXT_PUBLIC_ESCENARIO_MOCK` | navegador | `demo` | se borra en la Fase 6 | hoy |
| `NEXT_PUBLIC_URL_API` | navegador | `/api/v1` | `/api/v1` | cambia (Fase 3) |
| `NEXT_PUBLIC_URL_METRICAS` | navegador | vacío con mocks; `/api/v1/metricas-web` con backend | `/api/v1/metricas-web` | cambia (Fase 5) |
| `URL_BACKEND` | solo servidor (`next.config.ts`, `src/proxy.ts`) | `http://localhost:4000` | `https://<host interno o público del backend>` | nueva (Fase 3) |
| `URL_CDN` | solo servidor | vacío | opcional | hoy; pasa a `env-servidor.ts` |

## 4 · Fase 1 · Contratos (`src/api/`) y servidor mock

Regla de la fase: cada cambio de contrato llega en el mismo commit que el ajuste del servidor mock (`src/mock-server/`) y de los mapeadores y dominios que lo usan, para que `pnpm verificar` siga en verde. El mock sigue siendo el backend simulado hasta la Fase 6 y debe comportarse como dicen las SPEC 07, 08, 14, 15 y 16.

### 4.1 · `endpoints.ts`

```diff
 export const PREFIJO_ADMIN = "/admin";
 
-// TODO: confirmar con el equipo de backend cada ruta que agreguen las specs (specs-backend/admin/BACKEND.md, SPEC 20).
 export const ENDPOINTS = {
+  auth: {
+    refrescar: { metodo: "POST", ruta: "/auth/refresh" },
+  },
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
+    guardarProveedor: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/proveedor` },
+    obtenerFeriados: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/configuracion/feriados` },
+    guardarFeriados: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/configuracion/feriados` },
   },
   platos: {
     listar: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos` },
     obtener: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
     crear: { metodo: "POST", ruta: `${PREFIJO_ADMIN}/platos` },
     editar: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
     eliminar: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/platos/{id}` },
     siguienteCodigo: { metodo: "GET", ruta: `${PREFIJO_ADMIN}/platos/siguiente-codigo` },
+    cambiarFoto: { metodo: "PUT", ruta: `${PREFIJO_ADMIN}/platos/{id}/foto` },
+    quitarFoto: { metodo: "DELETE", ruta: `${PREFIJO_ADMIN}/platos/{id}/foto` },
   },
```

El resto de `ENDPOINTS` no cambia. Las rutas son relativas a `NEXT_PUBLIC_URL_API` (`/api/v1`). `auth.refrescar` va fuera de `PREFIJO_ADMIN` (spec-04 §6) y solo lo usa el cliente HTTP (§6), que no puede importar `@/api` (regla de `shared/`): por eso el cliente recibe la ruta `"/auth/refresh"` como opción y una prueba de `src/api/tests/endpoints.test.ts` comprueba que coincide con `ENDPOINTS.auth.refrescar.ruta`.

`pedidos.cambiarEstado` se queda en `ENDPOINTS` porque el backend lo ofrece, pero ningún puerto lo usa (§7.3).

### 4.2 · `error-api.ts`

```diff
 export const ESTADOS_ERROR_API = {
   NO_AUTENTICADO: 401,
+  TOKEN_VENCIDO: 401,
   CREDENCIALES_INVALIDAS: 401,
   SIN_PERMISO: 403,
   USUARIO_INACTIVO: 403,
+  CSRF_INVALIDO: 403,
   NO_ENCONTRADO: 404,
   CONFLICTO: 409,
   TRANSICION_INVALIDA: 409,
   VALIDACION: 422,
   REGLA_NEGOCIO: 422,
+  ARCHIVO_INVALIDO: 422,
   DEMASIADOS_INTENTOS: 429,
   INTERNO: 500,
+  SERVICIO_NO_DISPONIBLE: 503,
 } as const;
```

`esquemaErrorApiDto` no cambia: las webs ignoran los campos extra de RFC 9457 (`type`, `title`, `status`, `instance`, `traceId`) porque `z.object` los descarta.

### 4.3 · `comun.contrato.ts`

```diff
 export const esquemaId = z.string().regex(/^[a-z0-9-]{1,64}$/);
 
+export const PATRON_TEXTO_SEGURO = /^[^<>\u0000-\u001F\u007F]*$/;
+
+export function esquemaTextoSeguro(minimo: number, maximo: number) {
+  return z
+    .string()
+    .trim()
+    .min(minimo)
+    .max(maximo)
+    .regex(PATRON_TEXTO_SEGURO, "Usa solo texto.");
+}
+
+export const PREFIJO_ARCHIVOS = "/api/v1/archivos/";
+
+const PATRON_RUTA_MISMO_ORIGEN = /^\/(?!\/)[^\s"'<>\\]*$/;
+
+export function aRutaMismoOrigen(url: string): string | null {
+  if (PATRON_RUTA_MISMO_ORIGEN.test(url)) return url;
+  try {
+    const absoluta = new URL(url);
+    if (absoluta.protocol !== "https:" && absoluta.protocol !== "http:") return null;
+    if (!absoluta.pathname.startsWith(PREFIJO_ARCHIVOS)) return null;
+    return `${absoluta.pathname}${absoluta.search}`;
+  } catch {
+    return null;
+  }
+}
+
+export function esquemaUrlArchivo(maximo: number) {
+  return z
+    .string()
+    .min(2)
+    .max(maximo)
+    .transform((url, contexto) => {
+      const relativa = aRutaMismoOrigen(url);
+      if (relativa === null) {
+        contexto.addIssue({ code: "custom", message: "URL de archivo no permitida." });
+        return z.NEVER;
+      }
+      return relativa;
+    });
+}
+
+export function tieneComoMaximoDecimales(decimales: number) {
+  const factor = 10 ** decimales;
+  return (valor: number) => Math.abs(valor * factor - Math.round(valor * factor)) < 1e-9 * factor;
+}
```

- `esquemaTextoSeguro` repite la regla del backend: "todo texto con `trim` y sin `<`, `>` ni caracteres de control" (spec-07 §6.2, spec-08 §6.2, spec-14 §6.1, R9).
- `esquemaUrlArchivo` acepta rutas relativas del mismo origen (en el mock son `/images/…`, con el backend `/api/v1/archivos/…`) y URLs absolutas del backend con ese prefijo, que convierte a relativas (§3.3). Rechaza `javascript:`, `//otro.host`, `data:` y cualquier otro origen.
- `tieneComoMaximoDecimales(1)` es la comprobación de R10 (`Math.abs(v*10 - Math.round(v*10)) < 1e-9`). Para 6 decimales la tolerancia se escala con el factor, así `-6.773712` pasa aunque `-6.773712 * 1e6` no dé un entero exacto.
- Se exportan desde `src/api/index.ts`.

### 4.4 · `configuracion.contrato.ts` (spec-07 §6.2, R6, R8)

Archivo completo nuevo:

```ts
import { z } from "zod";
import { esquemaDiaIso, esquemaTextoSeguro, tieneComoMaximoDecimales } from "./comun.contrato";

export const COSTO_MAXIMO_ZONA_CENTIMOS = 5000;
export const MAXIMO_FRANJAS = 12;
export const MAXIMO_ZONAS = 20;
export const MAXIMO_PUNTOS_RECOJO = 10;
export const MAXIMO_METODOS_PAGO = 10;
export const MAXIMO_FERIADOS = 30;
export const PORCION_BEBIDA_MINIMA_ML = 50;
export const PORCION_BEBIDA_MAXIMA_ML = 1000;
export const ANIO_MINIMO_FERIADOS = 2020;
export const ANIO_MAXIMO_FERIADOS = 2100;
export const ID_FRANJA_INMEDIATA = "inmediata";

export const ENTREGAS_INMEDIATAS = ["25-35", "35-45", "45-60"] as const;
export const ESTADOS_PUNTO_RECOJO = ["activo", "proximamente"] as const;
export const TIPOS_METODO_PAGO = ["billetera", "transferencia"] as const;

export const esquemaIdConfig = z.string().regex(/^[a-z0-9:-]{1,40}$/);

export const esquemaHoraDto = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);

const conSeisDecimales = tieneComoMaximoDecimales(6);
export const esquemaLatitudDto = z.number().min(-90).max(90).refine(conSeisDecimales);
export const esquemaLongitudDto = z.number().min(-180).max(180).refine(conSeisDecimales);

export function claveDeTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function idsSinRepetir(items: readonly { id?: string | undefined }[]): boolean {
  const ids = items.flatMap(({ id }) => (id ? [id] : []));
  return new Set(ids).size === ids.length;
}

function textosSinRepetir(textos: readonly string[]): boolean {
  const claves = textos.map(claveDeTexto);
  return new Set(claves).size === claves.length;
}

export const esquemaHorarioPedidosDto = z
  .object({
    horaInicio: esquemaHoraDto,
    horaFin: esquemaHoraDto,
    entregaInmediataMin: z.enum(ENTREGAS_INMEDIATAS),
    inmediataActiva: z.boolean(),
    porcionBebidaMl: z.number().int().min(PORCION_BEBIDA_MINIMA_ML).max(PORCION_BEBIDA_MAXIMA_ML),
  })
  .refine((horario) => horario.horaFin > horario.horaInicio, {
    path: ["horaFin"],
    message: "La hora de fin debe ser posterior a la de inicio.",
  });

const camposFranja = {
  inicio: esquemaHoraDto,
  fin: esquemaHoraDto,
  activa: z.boolean(),
};

function franjaTerminaDespues(franja: { inicio: string; fin: string }): boolean {
  return franja.fin > franja.inicio;
}

const reglaFinDeFranja = { path: ["fin"], message: "La franja debe terminar después de empezar." };

export const esquemaFranjaDto = z
  .object({ id: esquemaIdConfig, ...camposFranja })
  .refine(franjaTerminaDespues, reglaFinDeFranja);

const esquemaIdFranjaEntrada = esquemaIdConfig.refine((id) => id !== ID_FRANJA_INMEDIATA, {
  message: "Ese identificador está reservado.",
});

export const esquemaLimitesZonaDto = z
  .object({
    latMin: esquemaLatitudDto,
    latMax: esquemaLatitudDto,
    lngMin: esquemaLongitudDto,
    lngMax: esquemaLongitudDto,
  })
  .refine((limites) => limites.latMin < limites.latMax && limites.lngMin < limites.lngMax, {
    message: "Los límites de la zona están invertidos.",
  });

const camposZona = {
  nombre: esquemaTextoSeguro(2, 60),
  distrito: esquemaTextoSeguro(1, 60),
  provincia: esquemaTextoSeguro(1, 60),
  costoCentimos: z.number().int().min(0).max(COSTO_MAXIMO_ZONA_CENTIMOS),
  activa: z.boolean(),
  limites: esquemaLimitesZonaDto,
};

export const esquemaZonaDto = z.object({ id: esquemaIdConfig, ...camposZona });

const camposPuntoRecojo = {
  nombre: esquemaTextoSeguro(2, 60),
  direccion: esquemaTextoSeguro(2, 160),
  estado: z.enum(ESTADOS_PUNTO_RECOJO),
  lat: esquemaLatitudDto.nullable(),
  lng: esquemaLongitudDto.nullable(),
};

function coordenadasCoherentes(punto: {
  estado: (typeof ESTADOS_PUNTO_RECOJO)[number];
  lat: number | null;
  lng: number | null;
}): boolean {
  const ambas = punto.lat !== null && punto.lng !== null;
  const ninguna = punto.lat === null && punto.lng === null;
  return punto.estado === "activo" ? ambas : ambas || ninguna;
}

const reglaCoordenadas = { path: ["lat"], message: "Marca la ubicación del punto de recojo." };

export const esquemaPuntoRecojoDto = z
  .object({ id: esquemaIdConfig, ...camposPuntoRecojo })
  .refine(coordenadasCoherentes, reglaCoordenadas);

export const esquemaDatosBilleteraDto = z.object({
  numero: z.string().regex(/^[0-9 ]{9,15}$/),
  titular: esquemaTextoSeguro(1, 80),
});

export const esquemaDatosTransferenciaDto = z.object({
  banco: esquemaTextoSeguro(1, 60),
  cuenta: z.string().regex(/^[0-9-]{6,30}$/),
  cci: z.string().regex(/^[0-9-]{6,30}$/),
  razonSocial: esquemaTextoSeguro(1, 80),
});

const camposMetodoPago = {
  nombre: esquemaTextoSeguro(2, 40),
  nota: esquemaTextoSeguro(0, 160),
  activo: z.boolean(),
};

function esquemaMetodoPagoCon<T extends z.ZodRawShape>(id: T) {
  return z.discriminatedUnion("tipo", [
    z.object({ ...id, ...camposMetodoPago, tipo: z.literal("billetera"), datos: esquemaDatosBilleteraDto }),
    z.object({
      ...id,
      ...camposMetodoPago,
      tipo: z.literal("transferencia"),
      datos: esquemaDatosTransferenciaDto,
    }),
  ]);
}

export const esquemaMetodoPagoDto = esquemaMetodoPagoCon({ id: esquemaIdConfig });

export const esquemaProveedorConfigDto = z.object({
  razonSocial: esquemaTextoSeguro(2, 160),
  ruc: z.string().regex(/^\d{11}$/),
  domicilio: esquemaTextoSeguro(5, 200),
  telefonoAtencion: z.string().regex(/^[0-9 ]{6,20}$/),
  correoAtencion: z.email().max(254),
});

export const esquemaProveedorLeidoDto = esquemaProveedorConfigDto.extend({
  ruc: z.string().trim().min(1).max(20),
});

export const esquemaGuardarFranjasDto = z.object({
  franjas: z
    .array(
      z
        .object({ id: esquemaIdFranjaEntrada.optional(), ...camposFranja })
        .refine(franjaTerminaDespues, reglaFinDeFranja),
    )
    .min(1)
    .max(MAXIMO_FRANJAS)
    .refine((franjas) => franjas.some((franja) => franja.activa), {
      message: "Debe haber al menos una franja activa.",
    })
    .refine(idsSinRepetir, { message: "Hay franjas repetidas." })
    .refine((franjas) => textosSinRepetir(franjas.map(({ inicio, fin }) => `${inicio}-${fin}`)), {
      message: "Hay franjas repetidas.",
    }),
});

export const esquemaGuardarZonasDto = z.object({
  zonas: z
    .array(z.object({ id: esquemaIdConfig.optional(), ...camposZona }))
    .min(1)
    .max(MAXIMO_ZONAS)
    .refine(idsSinRepetir, { message: "Hay zonas repetidas." })
    .refine((zonas) => textosSinRepetir(zonas.map(({ nombre }) => nombre)), {
      message: "Hay zonas con el mismo nombre.",
    }),
});

export const esquemaGuardarPuntosRecojoDto = z.object({
  puntosRecojo: z
    .array(
      z
        .object({ id: esquemaIdConfig.optional(), ...camposPuntoRecojo })
        .refine(coordenadasCoherentes, reglaCoordenadas),
    )
    .min(1)
    .max(MAXIMO_PUNTOS_RECOJO)
    .refine((puntos) => puntos.some((punto) => punto.estado === "activo"), {
      message: "Debe haber al menos un punto de recojo activo.",
    })
    .refine(idsSinRepetir, { message: "Hay puntos de recojo repetidos." })
    .refine((puntos) => textosSinRepetir(puntos.map(({ nombre }) => nombre)), {
      message: "Hay puntos de recojo con el mismo nombre.",
    }),
});

export const esquemaGuardarMetodosPagoDto = z.object({
  metodosPago: z
    .array(esquemaMetodoPagoCon({ id: esquemaIdConfig.optional() }))
    .min(1)
    .max(MAXIMO_METODOS_PAGO)
    .refine((metodos) => metodos.some((metodo) => metodo.activo), {
      message: "Debe haber al menos un método de pago activo.",
    })
    .refine(idsSinRepetir, { message: "Hay métodos repetidos." })
    .refine((metodos) => textosSinRepetir(metodos.map(({ nombre }) => nombre)), {
      message: "Hay métodos de pago con el mismo nombre.",
    }),
});

export const esquemaFeriadoDto = z.object({
  fecha: esquemaDiaIso,
  nombre: esquemaTextoSeguro(2, 80),
});

export const esquemaAnioFeriadosDto = z.coerce
  .number()
  .int()
  .min(ANIO_MINIMO_FERIADOS)
  .max(ANIO_MAXIMO_FERIADOS);

export const esquemaConsultaFeriadosDto = z.object({ anio: esquemaAnioFeriadosDto });

export const esquemaGuardarFeriadosDto = z.object({
  feriados: z
    .array(esquemaFeriadoDto)
    .max(MAXIMO_FERIADOS)
    .refine((feriados) => new Set(feriados.map(({ fecha }) => fecha)).size === feriados.length, {
      message: "Hay feriados repetidos.",
    }),
});

export const esquemaFeriadosDelAnioDto = z.object({
  anio: z.number().int().min(ANIO_MINIMO_FERIADOS).max(ANIO_MAXIMO_FERIADOS),
  feriados: z.array(esquemaFeriadoDto).max(MAXIMO_FERIADOS),
});

export const esquemaConfiguracionDto = z.object({
  pedidos: esquemaHorarioPedidosDto,
  franjas: z.array(esquemaFranjaDto).max(MAXIMO_FRANJAS),
  zonas: z.array(esquemaZonaDto).max(MAXIMO_ZONAS),
  puntosRecojo: z.array(esquemaPuntoRecojoDto).max(MAXIMO_PUNTOS_RECOJO),
  metodosPago: z.array(esquemaMetodoPagoDto).max(MAXIMO_METODOS_PAGO),
  proveedor: esquemaProveedorLeidoDto,
});

export type HorarioPedidosDto = z.infer<typeof esquemaHorarioPedidosDto>;
export type FranjaDto = z.infer<typeof esquemaFranjaDto>;
export type LimitesZonaDto = z.infer<typeof esquemaLimitesZonaDto>;
export type ZonaDto = z.infer<typeof esquemaZonaDto>;
export type PuntoRecojoDto = z.infer<typeof esquemaPuntoRecojoDto>;
export type DatosBilleteraDto = z.infer<typeof esquemaDatosBilleteraDto>;
export type DatosTransferenciaDto = z.infer<typeof esquemaDatosTransferenciaDto>;
export type MetodoPagoDto = z.infer<typeof esquemaMetodoPagoDto>;
export type ProveedorConfigDto = z.infer<typeof esquemaProveedorConfigDto>;
export type GuardarFranjasDto = z.infer<typeof esquemaGuardarFranjasDto>;
export type GuardarZonasDto = z.infer<typeof esquemaGuardarZonasDto>;
export type GuardarPuntosRecojoDto = z.infer<typeof esquemaGuardarPuntosRecojoDto>;
export type GuardarMetodosPagoDto = z.infer<typeof esquemaGuardarMetodosPagoDto>;
export type FeriadoDto = z.infer<typeof esquemaFeriadoDto>;
export type GuardarFeriadosDto = z.infer<typeof esquemaGuardarFeriadosDto>;
export type FeriadosDelAnioDto = z.infer<typeof esquemaFeriadosDelAnioDto>;
export type ConfiguracionDto = z.infer<typeof esquemaConfiguracionDto>;
```

Diferencias con el archivo actual, para revisar el diff:

| Qué | Antes | Ahora |
|---|---|---|
| Id de franja, zona, punto y método | `esquemaId` (`^[a-z0-9-]{1,64}$`, rechaza `12:00-12:30`) | `esquemaIdConfig` `^[a-z0-9:-]{1,40}$` (R6); el id de franja de entrada no puede ser `inmediata` |
| `METODOS_PAGO` | `["yape", "plin", "transferencia"]` | **se borra** (los métodos son datos; también se quita de `index.ts`) |
| `HorarioPedidosDto` | 3 campos | + `inmediataActiva: boolean`, `porcionBebidaMl` 50–1000 |
| `ZonaDto` | `nombre`, `costoCentimos`, `activa` | + `distrito` y `provincia` (1–60) y `limites` (caja con hasta 6 decimales, sin invertir) |
| `PuntoRecojoDto` | sin coordenadas | + `lat`, `lng` (`number \| null`); obligatorias si `activo`, las dos o ninguna si `proximamente` (R7) |
| Puntos de recojo | mínimo 1 | + al menos uno `activo` |
| `MetodoPagoDto` | `nombre`, `nota`, `activo` | unión por `tipo`: `billetera` con `{ numero, titular }` o `transferencia` con `{ banco, cuenta, cci, razonSocial }` |
| `ConfiguracionDto` | 5 bloques | + `proveedor` (al leer, `ruc` solo 1–20 caracteres para mostrar `[RUC]` de la semilla) |
| Feriados | no existían | `FeriadoDto`, `GuardarFeriadosDto` (0–30, sin fechas repetidas), `FeriadosDelAnioDto`, consulta `?anio=` 2020–2100 |
| Nombres repetidos | `trim().toLowerCase()` | `claveDeTexto` (sin tildes), igual que `normalizarClave` del backend |
| Textos | `trim` + largo | + `esquemaTextoSeguro` (sin `<`, `>` ni control) |

La regla "La fecha no es del año {anio}." (`feriados.N.fecha`) depende del año de la consulta: la aplica el dominio del módulo (§5.2) y el handler del mock, no el esquema del contrato.

### 4.5 · `platos.contrato.ts` (spec-08 §6.2)

```diff
-import { esquemaConsultaPagina, esquemaId, esquemaKcal } from "./comun.contrato";
+import {
+  esquemaConsultaPagina,
+  esquemaId,
+  esquemaKcal,
+  esquemaTextoSeguro,
+  esquemaUrlArchivo,
+  tieneComoMaximoDecimales,
+} from "./comun.contrato";
 
 export const IDS_CATEGORIAS_BASE = ["plato", "carbohidrato", "ensalada", "bebida"] as const;
 export const UNIDADES_PLATO = ["g", "ml"] as const;
 export const CANTIDAD_BASE_PLATO = 100;
 export const KCAL_POR_GRAMO = { proteina: 4, carbohidratos: 4, grasa: 9 } as const;
 export const MAXIMO_CATEGORIAS = 30;
 export const MAXIMO_PORCION_FIJA = 5000;
+export const ESTADOS_FOTO_PLATO = ["sin_foto", "procesando", "lista"] as const;
+export const TIPOS_FOTO_PLATO = ["image/png", "image/jpeg", "image/webp"] as const;
+export const TAMANO_MAXIMO_FOTO_BYTES = 5 * 1024 * 1024;
+export const CAMPO_FOTO_PLATO = "foto";
+export const LONGITUD_MAXIMA_URL_FOTO = 500;
 
 export const esquemaCategoriaPlatoDto = z.object({
   id: esquemaIdCategoriaPlatoDto,
   nombre: z.string().trim().min(2).max(40),
   unidad: esquemaUnidadPlatoDto,
   base: z.boolean(),
 });
 
 export const esquemaCrearCategoriaPlatoDto = z.object({
-  nombre: z.string().trim().min(2).max(40),
+  nombre: esquemaTextoSeguro(2, 40),
   unidad: esquemaUnidadPlatoDto,
 });
 
 const esquemaGramosMacro = z
   .number()
   .min(0)
   .max(CANTIDAD_BASE_PLATO)
-  .refine((valor) => Number.isInteger(valor * 10));
+  .refine(tieneComoMaximoDecimales(1));
 
 export const esquemaGuardarPlatoDto = z
   .object({
-    nombre: z.string().trim().min(2).max(80),
+    nombre: esquemaTextoSeguro(2, 80),
     servicio: z.literal("almuerzo"),
     categoria: esquemaIdCategoriaPlatoDto,
     precioCentimos: z.number().int().min(1).max(100000),
     porcionFija: esquemaPorcionFijaDto.default(null),
     proteinaG: esquemaGramosMacro,
     carbohidratosG: esquemaGramosMacro,
     grasaG: esquemaGramosMacro,
   })
   .refine(
     ({ proteinaG, carbohidratosG, grasaG }) =>
-      proteinaG + carbohidratosG + grasaG <= CANTIDAD_BASE_PLATO,
+      Math.round((proteinaG + carbohidratosG + grasaG) * 10) <= CANTIDAD_BASE_PLATO * 10,
     { path: ["grasaG"], message: "La suma de macros no puede pasar de 100 g." },
   );
 
+export const esquemaEstadoFotoPlatoDto = z.enum(ESTADOS_FOTO_PLATO);
+
+export const esquemaUrlFotoDto = esquemaUrlArchivo(LONGITUD_MAXIMA_URL_FOTO);
+
 export const esquemaPlatoCatalogoDto = z.object({
   id: esquemaId,
   codigo: z.string().regex(/^PLA\d{3,}$/),
   nombre: z.string().trim().min(2).max(80),
   categoria: esquemaIdCategoriaPlatoDto,
   servicio: z.literal("almuerzo"),
   cantidadBase: z.literal(CANTIDAD_BASE_PLATO),
   unidad: esquemaUnidadPlatoDto,
   precioCentimos: z.number().int().min(1).max(100000),
   porcionFija: esquemaPorcionFijaDto.default(null),
   totales: esquemaTotalesPlatoDto,
-});
+  fotoUrl: esquemaUrlFotoDto.nullable(),
+  fotoEstado: esquemaEstadoFotoPlatoDto,
+}).refine((plato) => (plato.fotoEstado === "lista") === (plato.fotoUrl !== null), {
+  path: ["fotoUrl"],
+  message: "La foto no coincide con su estado.",
+});
+
+export type EstadoFotoPlatoDto = z.infer<typeof esquemaEstadoFotoPlatoDto>;
```

- `esquemaPlatoCatalogoDto` pasa a tener `.refine`, así que `db.ts` del mock ya no puede usar `.extend` sobre él: el mock define `esquemaPlatoDb` con `z.object({...}).extend` sobre una forma base exportada aparte (`formaPlatoCatalogoDto`), y el contrato exporta las dos.
- Sumar macros con `Math.round(… * 10)` evita que `33.3 + 33.3 + 33.4` falle por coma flotante (mismo motivo que R10).
- La subida es `multipart/form-data` con un solo campo `foto` (`CAMPO_FOTO_PLATO`); no tiene esquema Zod de cuerpo. `TIPOS_FOTO_PLATO` y `TAMANO_MAXIMO_FOTO_BYTES` (5 MiB, igual que `ARCHIVOS_MAX_MB=5` del backend contado en MiB) los usa el dominio para validar antes de enviar.

### 4.6 · `menu-del-dia.contrato.ts` (spec-08 §6.2)

```diff
 import {
   MAXIMO_CATEGORIAS,
   esquemaIdCategoriaPlatoDto,
   esquemaPorcionFijaDto,
   esquemaUnidadPlatoDto,
+  esquemaUrlFotoDto,
 } from "./platos.contrato";
 
 export const esquemaPlatoDelMenuDto = z.object({
   platoId: esquemaId,
   nombre: z.string().min(1).max(80),
   kcal: esquemaKcal,
   precioCentimos: z.number().int().min(0),
   porcionFija: esquemaPorcionFijaDto.default(null),
   activo: z.boolean(),
+  fotoUrl: esquemaUrlFotoDto.nullable(),
 });
```

### 4.7 · `pedidos-admin.contrato.ts` (spec-15 §6, spec-14 §6.1)

```diff
 import { z } from "zod";
 import { esquemaConsultaPagina, esquemaDiaIso, esquemaFechaIso, esquemaId } from "./comun.contrato";
-import { METODOS_PAGO } from "./configuracion.contrato";
+import { esquemaIdConfig } from "./configuracion.contrato";
 
-export const esquemaMetodoPagoPedidoDto = z.enum(METODOS_PAGO);
+export const esquemaMetodoPagoPedidoDto = z.object({
+  id: esquemaIdConfig,
+  nombre: z.string().trim().min(1).max(40),
+});
 
 export const esquemaTelefonoDto = z.string().regex(/^\+?\d{6,15}$/);
 
 export const esquemaClientePedidoDto = z.object({
   id: esquemaId,
   nombre: z.string().trim().min(2).max(80),
-  telefono: esquemaTelefonoDto,
+  telefono: esquemaTelefonoDto.nullable(),
 });
+
+export type MetodoPagoPedidoDto = z.infer<typeof esquemaMetodoPagoPedidoDto>;
```

- `pago.metodo` pasa a `{ id, nombre }`. El id usa `esquemaIdConfig` (R6) y no el `^[a-z0-9-]{1,40}$` de spec-14 §6.1 (§13, I2).
- `cliente.telefono` puede ser `null` (cliente anonimizado o antiguo). Con valor llega como `+51NNNNNNNNN` (spec-15 §6).
- `plato.extras` sigue en el contrato, pero el backend lo envía siempre `[]` (spec-15 §10.2).

### 4.8 · `pagos-admin.contrato.ts` (spec-14 §6.1)

```diff
-import { esquemaMetodoPagoPedidoDto } from "./pedidos-admin.contrato";
+import { esquemaUrlArchivo, esquemaTextoSeguro } from "./comun.contrato";
+import { esquemaMetodoPagoPedidoDto } from "./pedidos-admin.contrato";
 
 export const LONGITUD_MAXIMA_CAPTURA = 20000;
 
+const esquemaCapturaDemo = z
+  .string()
+  .max(LONGITUD_MAXIMA_CAPTURA)
+  .regex(/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/);
+
 export const esquemaCapturaPagoDto = z.object({
   pedidoId: esquemaId,
-  capturaUrl: z.string().min(1).max(LONGITUD_MAXIMA_CAPTURA),
+  capturaUrl: z.union([esquemaUrlArchivo(LONGITUD_MAXIMA_CAPTURA), esquemaCapturaDemo]),
 });
 
 export const esquemaRechazarPagoDto = z.object({
-  motivo: z.string().trim().max(LONGITUD_MAXIMA_MOTIVO).optional(),
+  motivo: esquemaTextoSeguro(0, LONGITUD_MAXIMA_MOTIVO).optional(),
 });
```

- `PagoPendienteDto.metodo` y `PagoConfirmadoDto.metodo` cambian solos, porque usan `esquemaMetodoPagoPedidoDto`.
- `esquemaCapturaDemo` existe solo porque la semilla del mock genera las capturas como `data:image/svg+xml`. **Se borra en la Fase 6** junto con el mock; desde ahí la captura solo puede ser la URL firmada del mismo origen.

### 4.9 · `entregas.contrato.ts` (spec-15 §6)

```diff
 export const esquemaEntregaRepartidorDto = z.object({
   id: esquemaId,
   codigo: esquemaCodigo,
   estado: z.enum(["en_camino", "entregado"]),
   cliente: z.object({
     nombre: z.string().trim().min(2).max(80),
-    telefono: esquemaTelefonoDto,
+    telefono: esquemaTelefonoDto.nullable(),
   }),
```

### 4.10 · `clientes.contrato.ts` (spec-16 §10.3)

```diff
 export const esquemaClienteResumenDto = z.object({
   id: esquemaId,
-  nombre: z.string().trim().min(2).max(80),
+  nombre: z.string().trim().min(1).max(120),
   registradoEn: esquemaFechaIso,
   edad: z.number().int().min(10).max(120),
-  imc: z.number().min(5).max(80),
-  objetivo: z.enum(OBJETIVOS_CLIENTE),
+  imc: z.number().min(0).max(9999.9).nullable(),
+  objetivo: z.enum(OBJETIVOS_CLIENTE).nullable(),
   ultimoPedidoEn: esquemaFechaIso.nullable(),
   controlHoy: esquemaControlHoyDto,
 });
 
 export const esquemaClienteFichaDto = esquemaClienteResumenDto.extend({
   sexo: z.enum(SEXOS_CLIENTE),
-  tallaCm: z.number().int().min(100).max(250),
-  pesoKg: z.number().min(30).max(300),
-  comidasPorDia: z.number().int().min(1).max(8),
+  tallaCm: z.number().int().min(10).max(300).nullable(),
+  pesoKg: z.number().int().min(10).max(200).nullable(),
+  comidasPorDia: z.number().int().min(1).max(8).nullable(),
   alergias: z.array(z.string().trim().min(1).max(60)).max(30),
   noMeGusta: z.array(z.string().trim().min(1).max(60)).max(30),
 });
```

La ficha **no** trae teléfono (spec-16 R10, minimización por la Ley N.° 29733).

### 4.11 · Contratos sin cambios

| Archivo | Por qué no cambia |
|---|---|
| `cocina.contrato.ts` | `PedidoCocinaDto` y `EtiquetaDto` no llevan método de pago ni teléfono: la cocina no ve pagos ni datos de contacto (spec-15 §6). Los componentes ya vienen con el tipo `plato` (el `menu` del cliente se mapea en el presentador del backend) |
| `dashboard.contrato.ts` | No lleva método ni teléfono. `ResumenDiaDto.contadores` ya existe |
| `produccion.contrato.ts` | Igual que spec-15 §6 |
| `sesion.contrato.ts`, `cuenta.contrato.ts` | Idénticos a spec-04 §6.1. El `id` pasa a UUID v7, que cumple `esquemaId` |
| `usuarios.contrato.ts` | Idéntico a spec-06 §6.1 |

### 4.12 · Servidor mock

Cambios en `src/mock-server/` del mismo commit que los contratos:

| Archivo | Cambio |
|---|---|
| `db.ts` | `version: z.literal(2)` y `CLAVE_DB = "ambrosia-admin:servidor-mock:v2"` (un navegador con la v1 vuelve a la semilla). Nuevo `feriados: z.record(z.string().regex(/^\d{4}$/), z.array(esquemaFeriadoDto).max(30)).default({})`. `esquemaPlatoDb` agrega `fotoListaEn: esquemaFechaIso.nullable()` a la forma base del plato. `esquemaClienteDb` admite `tallaCm`, `pesoKg` y `comidasPorDia` `null` |
| `seed.ts` | Configuración igual a la semilla del backend (spec-03 §7.2): franjas con id `12:00-12:30`…`14:00-14:30` (la última inactiva); las tres zonas activas con sus cajas y su orden (`jose-leonardo-ortiz`, `la-victoria`, `chiclayo`); punto `local-centro` activo en (−6.7737, −79.8392) y `recojo-2`/`recojo-3` `proximamente` sin coordenadas; métodos `yape` y `plin` de tipo `billetera` y `transferencia` («Transferencia bancaria») de tipo `transferencia` con los datos y notas de spec-03 §7.2; `inmediataActiva: true` (demo), `porcionBebidaMl: 250`; proveedor con `ruc: "[RUC]"`; feriados de 2026 de spec-03 §7.1 |
| `seeds/platos.ts` | Todos con `fotoEstado: "sin_foto"`, `fotoUrl: null`, `fotoListaEn: null`, salvo "Seco de pollo" con `fotoEstado: "lista"` y `fotoUrl: "/images/logo/logo-completo.png"` (archivo que ya existe, para ver la miniatura sin agregar recursos) |
| `seeds/pedidos.ts` | `pago.metodo` = `{ id, nombre }` (`yape`/"Yape", `plin`/"Plin", `transferencia`/"Transferencia bancaria"). Un pedido en camino con `cliente.telefono: null`. Los demás con `+51NNNNNNNNN` |
| `seeds/clientes.ts` | Agrega "Ana Sin Plan" con `tallaCm`, `pesoKg`, `comidasPorDia` y `objetivo` en `null` (su `imc` sale `null`) |
| `handlers/configuracion.ts` | Reglas de spec-07 §4.2: id recibido que no existe → 422 `VALIDACION` en `N.id` "Ese elemento ya no existe. Recarga la página."; id nuevo de franja = `inicio-fin`; id nuevo de zona, punto o método = `claveDeTexto(nombre)` con espacios a `-`, cortado a 36, con `-2`, `-3`… si choca, y `zona`/`recojo`/`metodo` si queda vacío; el id no cambia al editar. Nuevos `guardarProveedor(entrada)`, `obtenerFeriados(anio)` y `guardarFeriados(anio, entrada)` (fecha de otro año → 422 en `feriados.N.fecha` "La fecha no es del año {anio}.") |
| `handlers/platos.ts` | `cambiarFoto(id, { tipo, bytes })`: plato inexistente → 404; tipo fuera de `TIPOS_FOTO_PLATO` o `bytes` fuera de 1…`TAMANO_MAXIMO_FOTO_BYTES` → 422 `ARCHIVO_INVALIDO` "Sube una imagen PNG, JPG o WebP de hasta 5 MB."; si no, `fotoEstado: "procesando"`, `fotoUrl: null` y `fotoListaEn` = ahora + 2 s. Al leer, un plato `procesando` con `fotoListaEn` vencido sale `lista` con `fotoUrl: "/images/logo/logo-completo.png"` (simula el trabajo de la cola). `quitarFoto(id)` → `sin_foto`. `crear` empieza en `sin_foto` |
| `handlers/menu-del-dia.ts` | `fotoUrl` del catálogo en cada `PlatoDelMenuDto` |
| `handlers/pagos.ts`, `pedidos.ts`, `entregas.ts`, `cocina.ts`, `dashboard.ts` | Usan el `metodo` objeto y el `telefono` anulable de la semilla; `mis-entregas` envía el teléfono solo de pedidos `en_camino` |
| `handlers/clientes.ts` | `imc` = `null` si falta talla o peso |
| `utils.ts` | `crearErrorApi` acepta los códigos nuevos de §4.2 |
| `tests/` | Casos nuevos por cada regla de esta tabla (§11.1) |

## 5 · Fase 2 · Dominio, aplicación y pantallas

Reglas del proyecto que aplican en toda la fase: textos solo en `<modulo>.textos.ts`; colores, radios y sombras solo desde `src/styles/`; íconos de Lucide con trazo 1.9; cada pantalla probada a 375, 768, 1280 y 1536 px; casos de uso con fakes; sin comentarios.

### 5.1 · Foto del plato (módulo `platos`, spec-08)

**Dominio** (`dominio/plato.ts`):

```ts
export const ESTADOS_FOTO = ["sin_foto", "procesando", "lista"] as const;
export const TIPOS_FOTO = ["image/png", "image/jpeg", "image/webp"] as const;
export const TAMANO_MAXIMO_FOTO_BYTES = 5 * 1024 * 1024;
export const INTERVALO_FOTO_PROCESANDO_MS = 3_000;
export const INTENTOS_FOTO_PROCESANDO = 20;

export type EstadoFoto = (typeof ESTADOS_FOTO)[number];

export interface ArchivoFoto {
  tipo: string;
  bytes: number;
  contenido: Blob;
}

export const esquemaArchivoFoto = z.object({
  tipo: z.enum(TIPOS_FOTO, "Sube una imagen PNG, JPG o WebP."),
  bytes: z
    .number()
    .int()
    .min(1, "El archivo está vacío.")
    .max(TAMANO_MAXIMO_FOTO_BYTES, "La foto pesa más de 5 MB."),
  contenido: z.instanceof(Blob),
});
```

- `PlatoCatalogo` agrega `fotoUrl: string | null` y `fotoEstado: EstadoFoto`.
- `esquemaGramosMacro` del dominio usa la misma regla de R10 (`Math.abs(v * 10 - Math.round(v * 10)) < 1e-9`, mensaje "Usa máximo un decimal.") y deja la fórmula actual `Number.isInteger(Math.round(valor * 1000) / 100)`, que no es equivalente.

**Puerto** (`dominio/repositorio-platos.ts`):

```diff
 export interface RepositorioPlatos {
   listar(filtro: FiltroPlatos): Promise<Pagina<PlatoCatalogo>>;
   obtener(id: string): Promise<PlatoCatalogo>;
   siguienteCodigo(): Promise<string>;
   crear(datos: DatosPlato): Promise<PlatoCatalogo>;
   editar(id: string, datos: DatosPlato): Promise<PlatoCatalogo>;
   eliminar(id: string): Promise<void>;
+  cambiarFoto(id: string, foto: ArchivoFoto): Promise<PlatoCatalogo>;
+  quitarFoto(id: string): Promise<PlatoCatalogo>;
 }
```

**Aplicación**: `aplicacion/cambiar-foto-plato.ts` (`validarEntradaDeUsuario(esquemaArchivoFoto, foto)` y después `repositorio.cambiarFoto`; un error va en `campos.foto`) y `aplicacion/quitar-foto-plato.ts`.

**Componentes**:

| Archivo | Qué hace |
|---|---|
| `componentes/campo-foto-plato.tsx` (nuevo, `"use client"`) | `<input type="file" accept="image/png,image/jpeg,image/webp" hidden>` que abre un `BotonSecundario` "Elegir foto" (ícono `ImagePlus`). Al elegir, valida tipo y tamaño en el cliente con `esquemaArchivoFoto` y muestra el error bajo el campo sin enviar nada. Vista previa de 160 × 160 px (120 × 120 en celular), `object-fit: cover`, radio `radios.tarjeta`, desde `URL.createObjectURL`. Botones "Cambiar foto" y "Quitar foto" (este con `Confirmacion`). Con `fotoEstado = "procesando"` muestra el ícono `LoaderCircle` y "Procesando foto…" con `aria-live="polite"` |
| `componentes/hooks/use-vista-previa-archivo.ts` (nuevo) | Crea la URL de vista previa y la revoca (`URL.revokeObjectURL`) al cambiar de archivo o desmontar |
| `componentes/formulario-plato.tsx` | Agrega `CampoFotoPlato` arriba de los macros. Al guardar: 1) crea o edita el plato; 2) si se eligió una foto nueva, `cambiarFoto(plato.id)`; 3) si se marcó quitar, `quitarFoto(plato.id)`. Si el paso 2 o 3 falla, el plato ya quedó guardado: la ventana se cierra y el aviso dice "Se guardó el plato, pero no se pudo subir la foto: {mensaje}." |
| `componentes/hooks/use-foto-plato.ts` (nuevo) | `useCambiarFotoPlato` y `useQuitarFotoPlato` con `useMutation`. Al terminar invalidan `["platos"]` y `["menu-del-dia"]` (la miniatura del menú sale del catálogo) |
| `componentes/hooks/use-platos.ts` | `refetchInterval`: `INTERVALO_FOTO_PROCESANDO_MS` mientras algún plato de la página esté `procesando`, hasta `INTENTOS_FOTO_PROCESANDO` (1 minuto); después `false` y la celda dice "La foto tarda más de lo normal. Recarga en unos minutos." |
| `componentes/miniatura-plato.tsx` (nuevo, exportado en el barril) | Props `fotoUrl`, `fotoEstado`, `tamano: "tabla" \| "menu"` (40 o 48 px). Con foto: `<Box component="img" src={fotoUrl} alt="" loading="lazy" decoding="async">`; sin foto: cuadro `colores.suave` con el ícono `UtensilsCrossed`; procesando: el mismo cuadro con `LoaderCircle` y `title` "Procesando foto". `alt=""` porque el nombre del plato está al lado |
| `componentes/pantalla-platos.tsx` | Primera columna "Foto" con `MiniaturaPlato`. En celular, las columnas esenciales pasan a Foto · Nombre · Acciones |
| `componentes/ventana-detalle-plato.tsx` | Muestra la foto en 240 × 240 (o el cuadro vacío) |
| `menu-del-dia/componentes/fila-plato-menu.tsx` | `MiniaturaPlato` de 48 px antes del nombre (importa del barril de `platos`, dependencia ya permitida) |

**Textos nuevos** (`platos.textos.ts`, objeto `foto`):

| Clave | Texto |
|---|---|
| `titulo` | "Foto del plato" |
| `ayuda` | "PNG, JPG o WebP de hasta 5 MB. Se recorta en cuadrado." |
| `elegir` | "Elegir foto" |
| `cambiar` | "Cambiar foto" |
| `quitar` | "Quitar foto" |
| `confirmarQuitar` | "¿Quitar la foto de {nombre}?" |
| `procesando` | "Procesando foto…" |
| `tardaMucho` | "La foto tarda más de lo normal. Recarga en unos minutos." |
| `guardadaSinFoto(mensaje)` | "Se guardó el plato, pero no se pudo subir la foto: {mensaje}" |
| `columna` | "Foto" |
| `sinFoto` | "Sin foto" |

Los mensajes de validación ("Sube una imagen PNG, JPG o WebP.", "La foto pesa más de 5 MB.", "El archivo está vacío.") viven en el dominio, igual que los demás mensajes de `esquemaDatosPlato`.

**4 tamaños**: en celular la ventana del formulario ya va a pantalla completa; la vista previa baja a 120 px y los botones de foto se apilan. En tablet y escritorio la foto va en una columna a la izquierda de los datos (grilla `160px 1fr`). En 2xl no cambia respecto de escritorio.

### 5.2 · Configuración ampliada (módulo `configuracion`, spec-07)

**Dominio** (`dominio/configuracion.ts`): las entidades reflejan el contrato de §4.4.

```ts
export interface LimitesZona {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

export interface Zona {
  id: string;
  nombre: string;
  distrito: string;
  provincia: string;
  costoCentimos: number;
  activa: boolean;
  limites: LimitesZona;
}

export interface PuntoRecojo {
  id: string;
  nombre: string;
  direccion: string;
  estado: EstadoPuntoRecojo;
  lat: number | null;
  lng: number | null;
}

export type MetodoPago =
  | { id: string; nombre: string; nota: string; activo: boolean; tipo: "billetera"; datos: { numero: string; titular: string } }
  | {
      id: string;
      nombre: string;
      nota: string;
      activo: boolean;
      tipo: "transferencia";
      datos: { banco: string; cuenta: string; cci: string; razonSocial: string };
    };

export interface Proveedor {
  razonSocial: string;
  ruc: string;
  domicilio: string;
  telefonoAtencion: string;
  correoAtencion: string;
}

export interface Feriado {
  fecha: string;
  nombre: string;
}

export interface FeriadosDelAnio {
  anio: number;
  feriados: Feriado[];
}

export const LIMITES_ZONA_POR_DEFECTO: LimitesZona = {
  latMin: -6.87,
  latMax: -6.68,
  lngMin: -79.92,
  lngMax: -79.78,
};
```

- `HorarioPedidos` agrega `inmediataActiva` y `porcionBebidaMl`; `Configuracion` agrega `proveedor`.
- Los esquemas de formulario (`esquemaHorarioPedidos`, `esquemaZonas`, `esquemaPuntosRecojo`, `esquemaMetodosPago`, `esquemaProveedor` y `esquemaFeriadosDe(anio)`) repiten las reglas de §4.4 con los mensajes de spec-07 §4.2, más los de campo: "Escribe el distrito.", "Escribe la provincia.", "Latitud entre −90 y 90 con hasta 6 decimales.", "Longitud entre −180 y 180 con hasta 6 decimales.", "Escribe un número de 9 a 15 dígitos.", "Escribe el titular.", "Escribe el banco.", "Cuenta: solo números y guiones (6 a 30).", "CCI: solo números y guiones (6 a 30).", "Escribe la razón social.", "El RUC tiene 11 dígitos.", "Escribe el domicilio fiscal.", "Teléfono: 6 a 20 dígitos y espacios.", "Escribe un correo válido.", "Entre 50 y 1000 ml.", "La fecha no es del año {anio}.", "Hay feriados repetidos.".
- `esquemaIdOpcional` pasa a `^[a-z0-9:-]{1,40}$`.
- `aDatosMetodo(tipo, valores)` (función pura) construye `datos` solo con los campos del tipo elegido. Así, si se cambia de "Billetera" a "Transferencia", no viajan `numero` ni `titular` (el backend rechaza los sobrantes, spec-07 §4.2).
- `LIMITES_ZONA_POR_DEFECTO` es la caja de la zona `chiclayo` de la semilla y rellena una zona nueva.

**Puerto** (`dominio/repositorio-configuracion.ts`):

```diff
 export interface RepositorioConfiguracion {
   obtener(): Promise<Configuracion>;
   guardarPedidos(horario: HorarioPedidos): Promise<Configuracion>;
   guardarFranjas(franjas: readonly FranjaEditable[]): Promise<Configuracion>;
   guardarZonas(zonas: readonly ZonaEditable[]): Promise<Configuracion>;
   guardarPuntosRecojo(puntos: readonly PuntoRecojoEditable[]): Promise<Configuracion>;
   guardarMetodosPago(metodos: readonly MetodoPagoEditable[]): Promise<Configuracion>;
+  guardarProveedor(proveedor: Proveedor): Promise<Configuracion>;
+  obtenerFeriados(anio: number): Promise<FeriadosDelAnio>;
+  guardarFeriados(anio: number, feriados: readonly Feriado[]): Promise<FeriadosDelAnio>;
 }
```

**Aplicación**: `guardar-proveedor.ts`, `obtener-feriados.ts` y `guardar-feriados.ts` (este valida con `esquemaFeriadosDe(anio)`). Los casos de uso actuales siguen igual; solo cambian los esquemas que usan.

**Componentes**:

| Bloque | Archivo | Campos y comportamiento |
|---|---|---|
| Pedidos | `bloque-pedidos.tsx` | + `Interruptor` "Ofrecer entrega inmediata" (`inmediataActiva`). El `select` del tiempo de entrega inmediata queda deshabilitado (pero se envía) cuando el interruptor está apagado. + campo numérico "Porción de bebida (ml)" con `inputMode="numeric"`, 50–1000, ayuda "Cuánto se sirve de cada bebida del menú." |
| Zonas | `bloque-zonas.tsx` | Cada fila: nombre, distrito, provincia, costo (S/), activa y el grupo "Área de reparto" con 4 campos numéricos (Latitud mínima, Latitud máxima, Longitud mínima, Longitud máxima; `inputMode="decimal"`, `step="0.000001"`). Error de caja invertida bajo el grupo. "Agregar zona" rellena `provincia: "Chiclayo"` y `LIMITES_ZONA_POR_DEFECTO`. Un 409 al guardar ("La zona «{nombre}» tiene direcciones de clientes guardadas. Desactívala en lugar de quitarla.") se muestra como `BloqueAviso` en el bloque y la fila vuelve a aparecer (se recarga la configuración) |
| Puntos de recojo | `bloque-puntos-recojo.tsx` | + Latitud y Longitud (`inputMode="decimal"`), obligatorias si el estado es "Activo". Ayuda: "Cópialas de Google Maps: clic derecho sobre el local → las dos primeras cifras." Error en `N.lat` "Marca la ubicación del punto de recojo." |
| Métodos de pago | `bloque-metodos-pago.tsx` | + `select` "Tipo" (Billetera digital / Transferencia bancaria). Billetera: Número (`inputMode="tel"`) y Titular. Transferencia: Banco, Número de cuenta, CCI y Razón social. Error del grupo en `N.datos` "Completa los datos del método según su tipo." |
| Proveedor (nuevo) | `bloque-proveedor.tsx` | Razón social, RUC (`inputMode="numeric"`, 11), Domicilio fiscal, Teléfono de atención, Correo de atención. Si el RUC leído no tiene 11 dígitos (`[RUC]` de la semilla), el campo aparece con su error desde el inicio para que se corrija. Ayuda: "Estos datos salen en el Libro de Reclamaciones de la web del cliente." |
| Feriados (nuevo) | `bloque-feriados.tsx` + `hooks/use-feriados.ts` | `select` de año (por defecto el año actual de Lima; opciones del año anterior al siguiente, dentro de 2020–2100). Filas: fecha (`type="date"`, `min`/`max` del año) y nombre; "Agregar feriado" y quitar por fila (`useFilasEditables`); máximo 30; "Guardar feriados". Clave `["configuracion", "feriados", anio]`. Vacío: "No hay feriados para {anio}." |

- `pantalla-configuracion.tsx` ordena: Pedidos · Franjas · Zonas · Puntos de recojo · Métodos de pago · Proveedor · Feriados.
- Cada bloque guarda por separado con su botón y su aviso (como hoy).
- Los errores del servidor en `campos` con rutas `zonas.2.limites` o `metodosPago.1.datos` se pintan en la fila y el campo (`camposDeError` + `setError` de React Hook Form). Las rutas de lista (`zonas`, `puntosRecojo`) van al `BloqueAviso` del bloque.

**Textos nuevos** (`configuracion.textos.ts`):

| Grupo | Claves y textos |
|---|---|
| `pedidos` | `inmediataActiva` "Ofrecer entrega inmediata" · `inmediataAyuda` "La web del cliente ofrece «Inmediata» con este tiempo." · `porcionBebida` "Porción de bebida (ml)" · `porcionBebidaAyuda` "Cuánto se sirve de cada bebida del menú." |
| `zonas` | `distrito` "Distrito" · `provincia` "Provincia" · `area` "Área de reparto" · `latMin` "Latitud mínima" · `latMax` "Latitud máxima" · `lngMin` "Longitud mínima" · `lngMax` "Longitud máxima" · `areaAyuda` "Rectángulo que cubre la zona. Una dirección dentro del rectángulo pertenece a esta zona." |
| `puntosRecojo` | `lat` "Latitud" · `lng` "Longitud" · `coordenadasAyuda` "Cópialas de Google Maps: clic derecho sobre el local → las dos primeras cifras." |
| `metodosPago` | `tipo` "Tipo" · `tipos.billetera` "Billetera digital" · `tipos.transferencia` "Transferencia bancaria" · `numero` "Número" · `titular` "Titular" · `banco` "Banco" · `cuenta` "Número de cuenta" · `cci` "CCI" · `razonSocial` "Razón social" |
| `proveedor` | `titulo` "Datos del negocio" · `razonSocial` "Razón social" · `ruc` "RUC" · `domicilio` "Domicilio fiscal" · `telefono` "Teléfono de atención" · `correo` "Correo de atención" · `ayuda` "Estos datos salen en el Libro de Reclamaciones de la web del cliente." · `guardado` "Datos del negocio guardados." |
| `feriados` | `titulo` "Feriados" · `anio` "Año" · `fecha` "Fecha" · `nombre` "Nombre" · `agregar` "Agregar feriado" · `vacio(anio)` "No hay feriados para {anio}." · `guardar` "Guardar feriados" · `guardado(anio)` "Feriados de {anio} guardados." · `ayuda` "Los feriados no cuentan como días hábiles para el plazo de los reclamos." |

**4 tamaños**:

| Bloque | Celular < 768 | Tablet 768–1199 | Escritorio 1200–1535 | 2xl ≥ 1536 |
|---|---|---|---|---|
| Zonas | Cada zona es una tarjeta apilada; el área en 2 × 2 | Datos en 2 columnas; área en 4 columnas | Datos en una fila (nombre, distrito, provincia, costo, activa) y el área debajo en 4 columnas | Datos y área en una sola fila |
| Puntos | Tarjeta apilada; lat y lng en 2 columnas | 2 columnas | Fila: nombre, dirección, estado, lat, lng | Igual que escritorio |
| Métodos | Tarjeta apilada; datos del tipo en 1 columna | Datos del tipo en 2 columnas | Fila base + datos del tipo en 4 columnas debajo | Igual que escritorio |
| Proveedor | 1 columna | 2 columnas | 3 columnas | 3 columnas |
| Feriados | Fila apilada (fecha arriba, nombre abajo) | Fecha y nombre en una fila | Igual que tablet, ancho máximo 720 px | Igual que escritorio |

### 5.3 · Teléfono del cliente

Regla (spec-15 §6, spec-16 R10): el teléfono se muestra al **administrador** en el detalle del pedido y al **repartidor asignado** en sus entregas en camino. No se muestra en la ficha del cliente, en la cocina, en la etiqueta, en producción ni en el dashboard.

| Pantalla | Archivo | Cambio |
|---|---|---|
| Detalle del pedido (ventana de Pedidos y de Pedidos asignados) | `pedidos/componentes/detalle-pedido.tsx` | Nueva fila "Teléfono" bajo el cliente: enlace `tel:+51987000001` con texto "+51 987 000 001" e ícono `Phone`; con `null`, "Sin teléfono" en `textoSuave` |
| Mis entregas | `entregas/componentes/tarjeta-entrega.tsx` | Con `null` no se muestra el botón "Llamar"; aparece "Sin teléfono" |

- `enlaceTelefono` sale de `entregas/dominio/entrega.ts` y pasa a `src/shared/utils/phone.ts` junto con `formatearTelefono("+51987000001") → "+51 987 000 001"`. Las dos son funciones puras que usan `pedidos` y `entregas`.
- `PedidoAdmin.cliente.telefono` y `EntregaRepartidor.cliente.telefono` pasan a `string | null`.
- Textos: `pedidos.textos.ts` → `detalle.telefono` "Teléfono", `detalle.sinTelefono` "Sin teléfono"; `entregas.textos.ts` → `tarjeta.sinTelefono` "Sin teléfono".

### 5.4 · Método de pago `{ id, nombre }` (pagos y pedidos)

- `pagos/dominio/pago.ts` y `pedidos/dominio/pedido.ts`: `type MetodoPago = "yape" | "plin" | "transferencia"` pasa a `interface MetodoPago { id: string; nombre: string }`.
- `pantalla-pagos.tsx`, `tarjeta-pago-pendiente.tsx`, `detalle-pedido.tsx` y `pantalla-pedidos.tsx` muestran `metodo.nombre`.
- Se borran los mapas `textos.metodos` de `pagos.textos.ts` y `pedidos.textos.ts`.

### 5.5 · Clientes sin plan (spec-16 §10.3)

- `clientes/dominio/cliente.ts`: `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` pasan a `| null`.
- `pantalla-clientes.tsx` y `pantalla-ficha-cliente.tsx` muestran "Sin plan" en objetivo y "—" en IMC, talla, peso y comidas.
- `clientes.textos.ts`: `sinPlan` "Sin plan", `sinDato` "—".

### 5.6 · Mensajes del servidor que la web muestra

`shared/infraestructura/mensaje-de-error.ts` muestra el `mensaje` del servidor (que ya viene en español para el usuario) en estos casos:

| Error de dominio | Códigos | Ejemplos |
|---|---|---|
| `ErrorConflicto` | `CONFLICTO`, `TRANSICION_INVALIDA` | "El pago ya fue resuelto por otra persona.", "El pedido cambió mientras lo actualizabas. Vuelve a intentarlo.", 409 al cambiar la categoría de un plato que está en el menú |
| `ErrorAplicacion` | `REGLA_NEGOCIO` | "La sección ya tiene 30 platos.", "No se puede cambiar el menú de un día pasado." |
| `ErrorValidacion` | `VALIDACION`, `ARCHIVO_INVALIDO` | primer valor de `campos`; si no hay `campos`, el `mensaje` |
| `ErrorNoEncontrado` | `NO_ENCONTRADO` | "La captura aún se está procesando. Intenta en unos segundos." (ventana de captura) |

En los demás casos se usa el texto de respaldo de la pantalla.

### 5.7 · Archivos de la Fase 2

| Módulo | Nuevos | Cambian |
|---|---|---|
| `platos` | `aplicacion/cambiar-foto-plato.ts`, `aplicacion/quitar-foto-plato.ts`, `componentes/campo-foto-plato.tsx`, `componentes/miniatura-plato.tsx`, `componentes/hooks/use-foto-plato.ts`, `componentes/hooks/use-vista-previa-archivo.ts` | `dominio/plato.ts`, `dominio/repositorio-platos.ts`, `infraestructura/mappers/mapeador-plato.ts`, `infraestructura/mocks/repositorio-platos-mock.ts`, `componentes/formulario-plato.tsx`, `componentes/pantalla-platos.tsx`, `componentes/ventana-detalle-plato.tsx`, `componentes/hooks/use-platos.ts`, `componentes/platos.textos.ts`, `index.ts`, `tests/fakes/repositorio-platos-fake.ts` |
| `menu-del-dia` | — | `dominio/menu-del-dia.ts` (`fotoUrl`), mapeador, `componentes/fila-plato-menu.tsx` |
| `configuracion` | `aplicacion/guardar-proveedor.ts`, `aplicacion/obtener-feriados.ts`, `aplicacion/guardar-feriados.ts`, `componentes/bloque-proveedor.tsx`, `componentes/bloque-feriados.tsx`, `componentes/hooks/use-feriados.ts` | dominio, puerto, mapeador, mock, los 5 bloques, `pantalla-configuracion.tsx`, `use-guardar-configuracion.ts`, textos, fake |
| `pedidos`, `pagos` | — | dominio (`MetodoPago`, `telefono`), mapeadores, pantallas, textos |
| `entregas` | — | `dominio/entrega.ts`, `tarjeta-entrega.tsx`, textos |
| `clientes` | — | dominio, dos pantallas, textos |
| `shared` | `utils/phone.ts` | `infraestructura/mensaje-de-error.ts` |

## 6 · Fase 3 · Cliente HTTP

### 6.1 · `shared/infraestructura/http/cliente-http.ts`

Cambios respecto del archivo actual:

| Tema | Hoy | Después |
|---|---|---|
| URL | `new URL(ruta, urlBase)`: con `urlBase` relativa lanza `TypeError`, y con una base que tiene ruta pierde `/api/v1` | `unirRuta(urlBase, ruta)` concatena: `"/api/v1" + "/admin/platos"` |
| Credenciales | `credentials: "include"` | `credentials: "same-origin"` (R1) |
| CSRF | no | `X-CSRF-Token` en `POST`, `PUT`, `PATCH` y `DELETE`, con el valor de la cookie `csrf_token`; si no se puede leer, el último `X-CSRF-Token` que llegó en una respuesta |
| `TOKEN_VENCIDO` | se propaga | un solo `POST /auth/refresh` compartido entre peticiones concurrentes y un reintento de la petición original; si el refresh falla → 401 `NO_AUTENTICADO` (R4) |
| Multipart | no | `cuerpo instanceof FormData` → se envía tal cual, sin `Content-Type` (el navegador pone el `boundary`) |
| Tiempo límite | 10 s fijo | 10 s por defecto; `tiempoLimiteMs` por petición (30 s para subir la foto) |
| Reintento | GET ante 5xx, tiempo agotado o sin conexión | igual; nunca en mutaciones ni en 429 |

```ts
import { z } from "zod";

export const TIEMPO_LIMITE_POR_DEFECTO_MS = 10_000;
export const TIEMPO_LIMITE_ARCHIVOS_MS = 30_000;
export const REINTENTOS_GET_POR_DEFECTO = 1;
export const CABECERA_CSRF = "X-CSRF-Token";

export type MetodoHttp = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface PeticionHttp {
  ruta: string;
  metodo?: MetodoHttp;
  cuerpo?: unknown;
  signal?: AbortSignal;
  tiempoLimiteMs?: number;
  sinRefresco?: boolean;
}

export interface OpcionesClienteHttp {
  urlBase: string;
  rutaRefresco: string;
  tiempoLimiteMs?: number;
  reintentosGet?: number;
  fetch?: typeof fetch;
  leerTokenCsrf?: () => string | null;
}

export interface ClienteHttp {
  solicitar(peticion: PeticionHttp): Promise<unknown>;
}

const esquemaErrorRespuesta = z.object({
  estado: z.number().int().optional(),
  codigo: z.string().min(1).max(64),
  mensaje: z.string().max(500),
  campos: z.record(z.string(), z.string()).optional(),
});

export class ErrorRespuestaHttp extends Error {
  readonly estado: number;
  readonly codigo: string;
  readonly campos?: Readonly<Record<string, string>>;

  constructor(estado: number, codigo: string, mensaje: string, campos?: Record<string, string>) {
    super(mensaje);
    this.name = "ErrorRespuestaHttp";
    this.estado = estado;
    this.codigo = codigo;
    if (campos) this.campos = Object.freeze({ ...campos });
  }
}

function nombreDe(error: unknown): string | null {
  return error instanceof Error || error instanceof DOMException ? error.name : null;
}

function esTiempoAgotado(error: unknown): boolean {
  return nombreDe(error) === "TimeoutError";
}

function esCodigo(error: unknown, estado: number, codigo: string): boolean {
  return error instanceof ErrorRespuestaHttp && error.estado === estado && error.codigo === codigo;
}

export function unirRuta(urlBase: string, ruta: string): string {
  const base = urlBase.replace(/\/+$/, "");
  return `${base}${ruta.startsWith("/") ? ruta : `/${ruta}`}`;
}

async function leerCuerpo(respuesta: Response): Promise<unknown> {
  if (respuesta.status === 204) return null;
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return texto;
  }
}

function errorDeRespuesta(estado: number, cuerpo: unknown): ErrorRespuestaHttp {
  const forma = esquemaErrorRespuesta.safeParse(cuerpo);
  if (forma.success) {
    return new ErrorRespuestaHttp(estado, forma.data.codigo, forma.data.mensaje, forma.data.campos);
  }
  return new ErrorRespuestaHttp(estado, "INTERNO", "El servidor respondió con un error.");
}

function aErrorDeRed(error: unknown): ErrorRespuestaHttp {
  if (error instanceof ErrorRespuestaHttp) return error;
  if (esTiempoAgotado(error)) {
    return new ErrorRespuestaHttp(504, "TIEMPO_AGOTADO", "El servidor tardó demasiado.");
  }
  return new ErrorRespuestaHttp(503, "SIN_CONEXION", "No se pudo conectar con el servidor.");
}

export function crearClienteHttp({
  urlBase,
  rutaRefresco,
  tiempoLimiteMs = TIEMPO_LIMITE_POR_DEFECTO_MS,
  reintentosGet = REINTENTOS_GET_POR_DEFECTO,
  fetch: hacerFetch = globalThis.fetch,
  leerTokenCsrf = () => null,
}: OpcionesClienteHttp): ClienteHttp {
  let ultimoTokenCsrf: string | null = null;
  let refrescoEnCurso: Promise<boolean> | null = null;

  function cabeceras(metodo: MetodoHttp, cuerpo: unknown): Headers {
    const resultado = new Headers({ Accept: "application/json" });
    if (cuerpo !== undefined && !(cuerpo instanceof FormData)) {
      resultado.set("Content-Type", "application/json");
    }
    const token = metodo === "GET" ? null : (leerTokenCsrf() ?? ultimoTokenCsrf);
    if (token) resultado.set(CABECERA_CSRF, token);
    return resultado;
  }

  function cuerpoDe(cuerpo: unknown): BodyInit | undefined {
    if (cuerpo === undefined) return undefined;
    return cuerpo instanceof FormData ? cuerpo : JSON.stringify(cuerpo);
  }

  async function intentar(peticion: PeticionHttp): Promise<unknown> {
    const metodo = peticion.metodo ?? "GET";
    const senales = [
      AbortSignal.timeout(peticion.tiempoLimiteMs ?? tiempoLimiteMs),
      ...(peticion.signal ? [peticion.signal] : []),
    ];
    const respuesta = await hacerFetch(unirRuta(urlBase, peticion.ruta), {
      method: metodo,
      credentials: "same-origin",
      headers: cabeceras(metodo, peticion.cuerpo),
      body: cuerpoDe(peticion.cuerpo),
      signal: AbortSignal.any(senales),
    });
    const tokenRecibido = respuesta.headers.get(CABECERA_CSRF);
    if (tokenRecibido) ultimoTokenCsrf = tokenRecibido;
    const datos = await leerCuerpo(respuesta);
    if (!respuesta.ok) throw errorDeRespuesta(respuesta.status, datos);
    return datos;
  }

  function refrescar(): Promise<boolean> {
    refrescoEnCurso ??= intentar({ ruta: rutaRefresco, metodo: "POST" })
      .then(
        () => true,
        () => false,
      )
      .finally(() => {
        refrescoEnCurso = null;
      });
    return refrescoEnCurso;
  }

  async function conRefresco(peticion: PeticionHttp): Promise<unknown> {
    try {
      return await intentar(peticion);
    } catch (error) {
      if (peticion.sinRefresco || !esCodigo(error, 401, "TOKEN_VENCIDO")) throw error;
      if (!(await refrescar())) {
        throw new ErrorRespuestaHttp(401, "NO_AUTENTICADO", "Tu sesión terminó.");
      }
      return intentar(peticion);
    }
  }

  return {
    async solicitar(peticion) {
      const metodo = peticion.metodo ?? "GET";
      const intentosMaximos = metodo === "GET" ? reintentosGet + 1 : 1;
      let ultimoError: ErrorRespuestaHttp | null = null;
      for (let intento = 1; intento <= intentosMaximos; intento += 1) {
        try {
          return await conRefresco(peticion);
        } catch (error) {
          if (peticion.signal?.aborted) throw error;
          ultimoError = aErrorDeRed(error);
          if (ultimoError.estado < 500) break;
        }
      }
      throw ultimoError;
    },
  };
}
```

Notas:
- Un segundo `TOKEN_VENCIDO` en el reintento se propaga tal cual. `conErroresDeDominio` lo traduce a `ErrorNoAutenticado` (§6.4), así que no hay bucles.
- El refresh no lleva `X-CSRF-Token`: la ruta es `@SinCsrf()` y se defiende por `Origin` (spec-04 §6).
- Un `TOKEN_VENCIDO` que llega justo después de un refresh terminado dispara otro refresh. El backend responde `204` sin cookies si ya se renovó dentro de la ventana de 10 s (spec-04 §6), así que no rompe la familia de tokens.
- Ante 403 `CSRF_INVALIDO` **no** hay reintento automático: el aviso global pide recargar (§8.6). Como el token se lee de la cookie en cada mutación, el desajuste solo pasa si la cookie se borró a mano o expiró.
- El cliente no puede importar `@/api` (regla de `shared/`), así que recibe `rutaRefresco` por opción.

### 6.2 · Archivos nuevos de `shared/infraestructura/http/`

| Archivo | Contenido |
|---|---|
| `token-csrf.ts` | `NOMBRE_COOKIE_CSRF = "csrf_token"` y `leerCookieCsrf(cookies = document.cookie): string \| null`. Separa por `;`, busca el nombre exacto, aplica `decodeURIComponent` (con `try/catch`) y devuelve el valor completo, incluida la firma `valor.firma` de `@fastify/cookie`, que es lo que el guard compara (spec-04 §6.2). En el servidor (`typeof document === "undefined"`) devuelve `null` |
| `endpoint.ts` | `interface Endpoint { metodo: MetodoHttp; ruta: string }`; `construirRuta(plantilla, parametros, consulta)`: cambia cada `{nombre}` por `encodeURIComponent(parametros[nombre])` (lanza `Error` si falta uno) y agrega `?` con `URLSearchParams` de las entradas de `consulta` que no son `undefined` ni `null`, en el orden en que llegan; `llamar(cliente, endpoint, { parametros, consulta, cuerpo, signal, tiempoLimiteMs, sinRefresco })` arma la `PeticionHttp` con el `metodo` del endpoint |
| `cliente-api.ts` | `export const clienteApi = crearClienteHttp({ urlBase: env.urlApi, rutaRefresco: "/auth/refresh", leerTokenCsrf: leerCookieCsrf })`, la única instancia que usan los adaptadores |
| `index.ts` | Barril: `clienteApi`, `llamar`, `construirRuta`, `TIEMPO_LIMITE_ARCHIVOS_MS`, tipos |

`construirRuta("/admin/platos/{id}", { id: "a b" }, { pagina: 2, q: undefined })` → `"/admin/platos/a%20b?pagina=2"`.

`Endpoint` es estructural: `ENDPOINTS.pagos.pendientes` (`{ metodo: "GET", ruta: "/admin/pagos/pendientes" } as const`) lo cumple sin que `shared/` importe `@/api`.

### 6.3 · Multipart

- El adaptador arma `const formulario = new FormData(); formulario.append(CAMPO_FOTO_PLATO, foto.contenido, nombreArchivo)` y lo pasa como `cuerpo`.
- `nombreArchivo` es `foto.<png|jpg|webp>` según `foto.tipo`. Así no se envía el nombre original del archivo, que puede tener datos personales.
- `tiempoLimiteMs: TIEMPO_LIMITE_ARCHIVOS_MS`.
- Next reenvía el cuerpo al backend por el rewrite; el límite del proxy de Next (10 MB por defecto) cubre los 5 MB. Se comprueba en §11.4.

### 6.4 · Traducción de errores (`con-errores-de-dominio.ts` y `errors.ts`)

Clases nuevas en `shared/infraestructura/errors.ts`:

```ts
export class ErrorLimiteFrecuencia extends ErrorAplicacion {
  readonly reintentarEn: Date | null;

  constructor(mensaje: string, opciones?: OpcionesError) {
    super("DEMASIADOS_INTENTOS", mensaje, opciones);
    this.name = "ErrorLimiteFrecuencia";
    const fecha = opciones?.campos?.reintentarEn ? new Date(opciones.campos.reintentarEn) : null;
    this.reintentarEn = fecha && !Number.isNaN(fecha.getTime()) ? fecha : null;
  }
}

export class ErrorSeguridad extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("CSRF_INVALIDO", mensaje, opciones);
    this.name = "ErrorSeguridad";
  }
}

export class ErrorServicioNoDisponible extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("SERVICIO_NO_DISPONIBLE", mensaje, opciones);
    this.name = "ErrorServicioNoDisponible";
  }
}
```

| Respuesta | Error de dominio |
|---|---|
| 401 `NO_AUTENTICADO` o `TOKEN_VENCIDO` (si llegara) | `ErrorNoAutenticado` |
| 401 `CREDENCIALES_INVALIDAS` | `ErrorAplicacion` (lo convierte `aErrorIngreso`) |
| 403 `SIN_PERMISO` | `ErrorSinPermiso` |
| 403 `CSRF_INVALIDO` | `ErrorSeguridad` |
| 403 `USUARIO_INACTIVO` | `ErrorAplicacion` (lo convierte `aErrorIngreso`) |
| 404 | `ErrorNoEncontrado` |
| 409 | `ErrorConflicto` |
| 422 (`VALIDACION`, `REGLA_NEGOCIO`, `ARCHIVO_INVALIDO`) | `ErrorValidacion` con su `codigo` |
| 429 `DEMASIADOS_INTENTOS` | `ErrorLimiteFrecuencia` (con `reintentarEn` o `null` si viene del throttler) |
| 503 `SERVICIO_NO_DISPONIBLE`, 503 `SIN_CONEXION`, 504 `TIEMPO_AGOTADO` | `ErrorServicioNoDisponible` |
| otro | `ErrorAplicacion(codigo)` |

- `ErrorLimiteFrecuencia` conserva `codigo = "DEMASIADOS_INTENTOS"`, así que `aErrorIngreso` (autenticación) sigue funcionando sin cambios.
- El `retry` de `query-client.ts` tampoco reintenta `ErrorLimiteFrecuencia`, `ErrorSeguridad` ni `ErrorSinPermiso`.

### 6.5 · `env.ts`, `env-servidor.ts` y `next.config.ts`

`src/shared/config/env.ts` (navegador y servidor):

```ts
const PATRON_RUTA_RELATIVA = /^\/(?!\/)[a-z0-9/_-]*[a-z0-9]$/;

const esquemaRutaRelativa = (variable: string) =>
  z.string().regex(PATRON_RUTA_RELATIVA, `${variable} debe ser una ruta relativa como /api/v1`);

const esquemaEnv = z.object({
  NEXT_PUBLIC_USAR_MOCKS: esquemaBooleanoTexto,
  NEXT_PUBLIC_RETRASO_MOCK_MS: z.coerce.number().int().min(0).max(5000).default(300),
  NEXT_PUBLIC_URL_API: textoOpcional.pipe(
    esquemaRutaRelativa("NEXT_PUBLIC_URL_API").default("/api/v1"),
  ),
  NEXT_PUBLIC_ESCENARIO_MOCK: textoOpcional.pipe(esquemaNombreEscenarioMock.default("demo")),
  NEXT_PUBLIC_URL_METRICAS: textoOpcional.pipe(
    esquemaRutaRelativa("NEXT_PUBLIC_URL_METRICAS").optional(),
  ),
});

export interface Env {
  usarMocks: boolean;
  retrasoMockMs: number;
  urlApi: string;
  escenarioMock: NombreEscenarioMock;
  urlMetricas?: string;
}
```

- Se borra el `refine` "NEXT_PUBLIC_URL_API es obligatoria…": ahora tiene valor por defecto.
- `URL_CDN` sale de `env.ts`.

`src/shared/config/env-servidor.ts` (nuevo; solo lo importan `next.config.ts` y `src/proxy.ts`):

```ts
import { z } from "zod";

const textoOpcional = z
  .string()
  .optional()
  .transform((valor) => (valor?.trim() ? valor.trim() : undefined));

const esquemaUrlBackend = z
  .url()
  .refine(
    (url) => url.startsWith("https://") || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/.test(url),
    { message: "URL_BACKEND debe usar https (o http://localhost en desarrollo)" },
  )
  .transform((url) => url.replace(/\/+$/, ""));

const esquemaUrlCdn = z
  .url()
  .refine((url) => url.startsWith("https://"), { message: "URL_CDN debe usar https" });

const esquemaEnvServidor = z.object({
  URL_BACKEND: textoOpcional.pipe(esquemaUrlBackend.optional()),
  URL_CDN: textoOpcional.pipe(esquemaUrlCdn.optional()),
});

export interface EnvServidor {
  urlBackend?: string;
  urlCdn?: string;
}

type FuenteEnvServidor = Partial<Record<keyof z.input<typeof esquemaEnvServidor>, string | undefined>>;

export function validarEnvServidor(fuente: FuenteEnvServidor, usarMocks: boolean): EnvServidor {
  const resultado = esquemaEnvServidor.safeParse(fuente);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((problema) => problema.message).join("; ");
    throw new Error(`Configuración inválida: ${detalle}`);
  }
  if (!usarMocks && resultado.data.URL_BACKEND === undefined) {
    throw new Error("Configuración inválida: URL_BACKEND es obligatoria cuando NEXT_PUBLIC_USAR_MOCKS=false");
  }
  return Object.freeze({ urlBackend: resultado.data.URL_BACKEND, urlCdn: resultado.data.URL_CDN });
}
```

`next.config.ts`:

```diff
-import { env } from "./src/shared/config/env";
+import { USAR_MOCKS } from "./src/shared/config/flags";
+import { validarEnvServidor } from "./src/shared/config/env-servidor";
+
+const envServidor = validarEnvServidor(
+  { URL_BACKEND: process.env.URL_BACKEND, URL_CDN: process.env.URL_CDN },
+  USAR_MOCKS,
+);
 
 const nextConfig: NextConfig = {
   poweredByHeader: false,
   reactStrictMode: true,
   reactCompiler: true,
   allowedDevOrigins: ["192.168.101.12"],
-  assetPrefix: env.urlCdn,
+  assetPrefix: envServidor.urlCdn,
   images: {
     formats: ["image/avif", "image/webp"],
     minimumCacheTTL: UN_DIA_S * 30,
   },
+  async rewrites() {
+    if (!envServidor.urlBackend) return [];
+    return [
+      { source: "/api/v1/:ruta*", destination: `${envServidor.urlBackend}/api/v1/:ruta*` },
+    ];
+  },
   async headers() {
```

La CSP sale de `next.config.ts` en la Fase 5 (§8.4). En esta fase solo cambia `connect-src`, que pierde `origenDe(env.urlApi)`.

`package.json`: `"dev": "next dev -H 127.0.0.1 -p 3005"` y `"start": "next start -H 127.0.0.1 -p 3005"`.

`.env.example` (sin comentarios; se documenta en `README.md`):

```
NEXT_PUBLIC_USAR_MOCKS=true
NEXT_PUBLIC_RETRASO_MOCK_MS=300
NEXT_PUBLIC_ESCENARIO_MOCK=demo
NEXT_PUBLIC_URL_API=/api/v1
NEXT_PUBLIC_URL_METRICAS=
URL_BACKEND=http://localhost:4000
URL_CDN=
```

## 7 · Fase 4 · Adaptadores `http/`

### 7.1 · Forma

Cada puerto tiene `infraestructura/http/<adaptador>-http.ts`. Usa `clienteApi` y `llamar` de `@/shared/infraestructura/http`, las rutas de `ENDPOINTS` y **el mismo mapeador** que el adaptador mock. No usa `esperar()`.

```ts
import { ENDPOINTS } from "@/api";
import { conErroresDeDominioAsync } from "@/shared/infraestructura/con-errores-de-dominio";
import { clienteApi, llamar, type ClienteHttp } from "@/shared/infraestructura/http";
import { TAMANO_PAGINA_CONFIRMADOS, TAMANO_PAGINA_PENDIENTES } from "../../dominio/pago";
import type { RepositorioPagos } from "../../dominio/repositorio-pagos";
import {
  aCapturaPago,
  aPagoResuelto,
  aPaginaConfirmados,
  aPaginaPendientes,
} from "../mappers/mapeador-pago";

export function crearRepositorioPagosHttp(cliente: ClienteHttp = clienteApi): RepositorioPagos {
  return {
    pendientes: (pagina) =>
      conErroresDeDominioAsync(async () =>
        aPaginaPendientes(
          await llamar(cliente, ENDPOINTS.pagos.pendientes, {
            consulta: { pagina, tamano: TAMANO_PAGINA_PENDIENTES },
          }),
        ),
      ),
    captura: (pedidoId) =>
      conErroresDeDominioAsync(async () =>
        aCapturaPago(
          await llamar(cliente, ENDPOINTS.pagos.captura, { parametros: { pedidoId } }),
        ),
      ),
    confirmar: (pedidoId) =>
      conErroresDeDominioAsync(async () =>
        aPagoResuelto(
          await llamar(cliente, ENDPOINTS.pagos.confirmar, { parametros: { pedidoId } }),
        ),
      ),
    rechazar: (pedidoId, motivo) =>
      conErroresDeDominioAsync(async () =>
        aPagoResuelto(
          await llamar(cliente, ENDPOINTS.pagos.rechazar, {
            parametros: { pedidoId },
            cuerpo: motivo === undefined ? {} : { motivo },
          }),
        ),
      ),
    confirmados: (filtro) =>
      conErroresDeDominioAsync(async () =>
        aPaginaConfirmados(
          await llamar(cliente, ENDPOINTS.pagos.confirmados, {
            consulta: { dia: filtro.dia, pagina: filtro.pagina, tamano: TAMANO_PAGINA_CONFIRMADOS },
          }),
        ),
      ),
  };
}
```

Fábrica durante las Fases 4 y 5:

```ts
import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioPagos } from "../dominio/repositorio-pagos";
import { crearRepositorioPagosHttp } from "./http/repositorio-pagos-http";
import { crearRepositorioPagosMock } from "./mocks/repositorio-pagos-mock";

export function crearRepositorioPagos(): RepositorioPagos {
  return USAR_MOCKS ? crearRepositorioPagosMock() : crearRepositorioPagosHttp();
}
```

En la Fase 6 la fábrica queda en `return crearRepositorioPagosHttp();`.

Reglas comunes:
- Parámetros de consulta que el puerto no recibe (por ejemplo `?dia=` del dashboard o `?franja=` de cocina) no se envían: el backend usa hoy en Lima.
- Respuestas `204` (`eliminar`, `cerrarSesion`, `cambiarContrasena`) devuelven `void` sin pasar por un mapeador.
- Las URLs de archivo pasan por `esquemaUrlArchivo` dentro del mapeador (§3.3).

### 7.2 · Puerto → endpoint

| Módulo | Puerto · método | Endpoint (`/api/v1` +) | Entrada enviada | Mapeador | Spec |
|---|---|---|---|---|---|
| autenticacion | `ProveedorSesion.iniciarSesion` | `POST /admin/sesion` | `{ correo, contrasena }`, `sinRefresco` | `aSesion`; error → `aErrorIngreso` | 04 |
| | `.obtenerSesion` | `GET /admin/sesion` | — | `aSesion`; 401 `NO_AUTENTICADO` → `null` | 04 |
| | `.cerrarSesion` | `DELETE /admin/sesion` | `sinRefresco`; los errores se ignoran (siempre limpia lo local) | — | 04 |
| mi-perfil | `RepositorioCuenta.cambiarContrasena` | `PUT /admin/me/contrasena` | `{ contrasenaActual, contrasenaNueva }` | — (204) | 04 |
| usuarios | `RepositorioUsuarios.listar` | `GET /admin/usuarios` | `?pagina=&tamano=&q=` | `aPaginaUsuarios` | 06 |
| | `.crear` | `POST /admin/usuarios` | `CrearUsuarioDto` | `aUsuarioEquipo` | 06 |
| | `.editar` | `PUT /admin/usuarios/{id}` | `EditarUsuarioDto` | `aUsuarioEquipo` | 06 |
| | `.cambiarEstado` | `PATCH /admin/usuarios/{id}/estado` | `{ activo }` | `aUsuarioEquipo` | 06 |
| configuracion | `RepositorioConfiguracion.obtener` | `GET /admin/configuracion` | — | `aConfiguracion` | 07 |
| | `.guardarPedidos` | `PUT /admin/configuracion/pedidos` | `HorarioPedidosDto` | `aConfiguracion` | 07 |
| | `.guardarFranjas` | `PUT /admin/configuracion/franjas` | `{ franjas }` | `aConfiguracion` | 07 |
| | `.guardarZonas` | `PUT /admin/configuracion/zonas` | `{ zonas }` | `aConfiguracion` | 07 |
| | `.guardarPuntosRecojo` | `PUT /admin/configuracion/puntos-recojo` | `{ puntosRecojo }` | `aConfiguracion` | 07 |
| | `.guardarMetodosPago` | `PUT /admin/configuracion/metodos-pago` | `{ metodosPago }` | `aConfiguracion` | 07 |
| | `.guardarProveedor` **(nuevo)** | `PUT /admin/configuracion/proveedor` | `ProveedorConfigDto` | `aConfiguracion` | 07 |
| | `.obtenerFeriados` **(nuevo)** | `GET /admin/configuracion/feriados` | `?anio=` | `aFeriadosDelAnio` (nuevo) | 07 |
| | `.guardarFeriados` **(nuevo)** | `PUT /admin/configuracion/feriados` | `?anio=` + `{ feriados }` | `aFeriadosDelAnio` | 07 |
| platos | `RepositorioCategoriasPlato.listar` | `GET /admin/categorias-plato` | — | `aCategoriasPlato` | 08 |
| | `.crear` | `POST /admin/categorias-plato` | `{ nombre, unidad }` | `aCategoriaPlato` | 08 |
| | `.editar` | `PUT /admin/categorias-plato/{id}` | `{ nombre, unidad }` | `aCategoriaPlato` | 08 |
| | `.eliminar` | `DELETE /admin/categorias-plato/{id}` | — | — (204) | 08 |
| | `RepositorioPlatos.listar` | `GET /admin/platos` | `?pagina=&tamano=&categoria=&q=` | `aPaginaPlatos` | 08 |
| | `.obtener` | `GET /admin/platos/{id}` | — | `aPlatoCatalogo` | 08 |
| | `.siguienteCodigo` | `GET /admin/platos/siguiente-codigo` | — | `aSiguienteCodigo` | 08 |
| | `.crear` | `POST /admin/platos` | `GuardarPlatoDto` | `aPlatoCatalogo` | 08 |
| | `.editar` | `PUT /admin/platos/{id}` | `GuardarPlatoDto` | `aPlatoCatalogo` | 08 |
| | `.eliminar` | `DELETE /admin/platos/{id}` | — | — (204) | 08 |
| | `.cambiarFoto` **(nuevo)** | `PUT /admin/platos/{id}/foto` | `multipart/form-data`, campo `foto`, 30 s | `aPlatoCatalogo` | 08 |
| | `.quitarFoto` **(nuevo)** | `DELETE /admin/platos/{id}/foto` | — | `aPlatoCatalogo` | 08 |
| menu-del-dia | `RepositorioMenuDelDia.obtener` | `GET /admin/menu-del-dia` | — | `aMenuDelDia` | 08 |
| | `.agregarPlato` | `POST /admin/menu-del-dia/{seccion}/platos` | `{ platoId }` | `aMenuDelDia` | 08 |
| | `.quitarPlato` | `DELETE /admin/menu-del-dia/{seccion}/platos/{platoId}` | — | `aMenuDelDia` | 08 |
| | `.cambiarDisponibilidad` | `PATCH /admin/menu-del-dia/{seccion}/platos/{platoId}` | `{ activo }` | `aMenuDelDia` | 08 |
| pagos | `RepositorioPagos.pendientes` | `GET /admin/pagos/pendientes` | `?pagina=&tamano=12` | `aPaginaPendientes` | 14 |
| | `.captura` | `GET /admin/pagos/{pedidoId}/captura` | — | `aCapturaPago` | 14 |
| | `.confirmar` | `POST /admin/pagos/{pedidoId}/confirmar` | — | `aPagoResuelto` | 14 |
| | `.rechazar` | `POST /admin/pagos/{pedidoId}/rechazar` | `{ motivo? }` | `aPagoResuelto` | 14 |
| | `.confirmados` | `GET /admin/pagos/confirmados` | `?dia=&pagina=&tamano=10` | `aPaginaConfirmados` | 14 |
| pedidos | `RepositorioPedidos.listar` | `GET /admin/pedidos` | `?dia=&estado=&q=&pagina=&tamano=` | `aPaginaPedidos` | 15 |
| | `.obtener` | `GET /admin/pedidos/{id}` | — | `aPedidoAdmin` | 15 |
| | `.contadoresPorEtapa` | `GET /admin/pedidos/contadores-por-estado` | — | `aContadoresPorEtapa` | 15 |
| cocina | `RepositorioCocina.pedidos` | `GET /admin/cocina/pedidos` | — | `aPedidosCocina` | 15 |
| | `.empezar` | `POST /admin/cocina/pedidos/{id}/empezar` | — | `aPedidoCocina` | 15 |
| | `.marcarListo` | `POST /admin/cocina/pedidos/{id}/listo` | — | `aPedidoCocina` | 15 |
| | `.etiqueta` | `GET /admin/cocina/pedidos/{id}/etiqueta` | — | `aEtiqueta` | 15 |
| produccion | `RepositorioProduccion.obtener` | `GET /admin/produccion` | `?dia=&tipo=&pagina=&tamano=` | `aProduccionDelDia` | 15 |
| entregas | `RepositorioEntregas.pedidosListos` | `GET /admin/entregas/listos` | — | `aPedidosListos` | 15 |
| | `.repartidoresActivos` | `GET /admin/repartidores` | `?activos=true` | `aRepartidores` | 06 (R20) |
| | `.entregaDirecta` | `POST /admin/entregas/{id}/entrega-directa` | — | `aEntregaResuelta` | 15 |
| | `.asignar` | `POST /admin/entregas/{id}/asignar` | `{ repartidorId }` | `aEntregaResuelta` | 15 |
| | `RepositorioMisEntregas.obtener` | `GET /admin/mis-entregas` | `?pagina=&tamano=` | `aMisEntregas` | 15 |
| | `.marcarEntregado` | `POST /admin/mis-entregas/{id}/entregado` | — | `aEntregaResuelta` | 15 |
| seguimiento-entregas | `RepositorioPedidosAsignados.listar` | `GET /admin/entregas/asignados` | `?repartidorId=&pagina=&tamano=` | `aPedidosAsignados` | 15 |
| dashboard | `RepositorioDashboard.resumen` | `GET /admin/dashboard` | — | `aResumenDia` | 15 |
| | `.contadores` | `GET /admin/contadores` | — | `aContadores` | 15 |
| clientes | `RepositorioClientes.listar` | `GET /admin/clientes` | `?pagina=&tamano=&q=` | `aPaginaClientes` | 16 |
| | `.obtener` | `GET /admin/clientes/{id}` | — | `aClienteFicha` | 16 |
| | `.historial` | `GET /admin/clientes/{id}/pedidos` | `?pagina=&tamano=5` | `aPaginaHistorial` | 16 |
| | `.comentarios` | `GET /admin/clientes/{id}/comentarios` | `?pagina=&tamano=5` | `aPaginaComentarios` | 16 |
| shared | `ReportadorMetricas.reportar` | `POST /metricas-web` (`sendBeacon`, no usa `clienteApi`) | `MetricaVital` como `text/plain` | — | 02, 18 (R3) |

Son 14 módulos con infraestructura y 16 puertos (`entregas` y `platos` tienen dos cada uno), más el reportador de métricas de `shared/`: 17 adaptadores en total. `navegacion` y `suscripciones` no tienen infraestructura. `ServicioImpresion` (cocina) no habla con el backend y no cambia.

Los tamaños de página que envía cada adaptador son los mismos que envía hoy su mock (constantes del dominio de cada módulo).

### 7.3 · Puertos nuevos y los que no se agregan

| Puerto | Método | Motivo |
|---|---|---|
| `RepositorioPlatos` | `cambiarFoto`, `quitarFoto` | Foto subida en el admin (spec-08) |
| `RepositorioConfiguracion` | `guardarProveedor`, `obtenerFeriados`, `guardarFeriados` | Bloques nuevos (spec-07) |
| `RepositorioPedidos` | **no** se agrega `cambiarEstado` | No hay pantalla que lo use desde el 25-nov-2026 (`CEREBRO.md` §12.3, "Ajustes"). Las transiciones del día a día van por cocina, pagos y entregas. Si el dueño pide de nuevo "Cambiar estado", se agrega con `PATCH /admin/pedidos/{id}/estado` (spec-15) en otra spec |
| `RepositorioCocina.pedidos` | sin `franja` | La pantalla filtra por franja en el cliente (comparte datos con el Kanban, `CEREBRO.md` §12.4) |

### 7.4 · Los 84 `// TODO:` del admin

`grep -rn "// TODO" src next.config.ts` da 84 líneas. `grep -rn "TODO"` da 107, porque también encuentra los identificadores `METODOS_PAGO`, `TODOS` y `TODOS_LOS_REPARTIDORES`, que no son pendientes.

Al terminar la Fase 6 no queda ninguno. Los de los adaptadores mock se borran en la Fase 4, cuando su método `http` pasa la prueba de contrato (§9.1). Leyenda: **F1, F4, F5, F6** = fase en que se resuelve.

| # | Archivo:línea | Texto del `// TODO:` | Resolución | Spec backend |
|---|---|---|---|---|
| 1 | `src/api/endpoints.ts:3` | confirmar con el equipo de backend cada ruta que agreguen las specs (specs-backend/admin/BACKEND.md, SPEC 20). | Fase 1: se agregan `auth.refrescar`, `platos.cambiarFoto`, `platos.quitarFoto`, `configuracion.guardarProveedor`, `configuracion.obtenerFeriados`, `configuracion.guardarFeriados` (§4.1). `pedidos.cambiarEstado` se queda sin puerto (§7.3). Se borra el TODO | 04–16 |
| 2 | `src/mock-server/index.ts:21` | borrar src/mock-server/ cuando los adaptadores http/ hablen con el backend real (specs-backend/admin/BACKEND.md, SPEC 20). | Fase 6: se borra `src/mock-server/` completo | — |
| 3 | `src/mock-server/reglas/credenciales.ts:14` | el backend compara con hashContrasena (Argon2id) en POST /admin/sesion (specs-backend/admin/BACKEND.md §3). | Fase 6: desaparece con el mock; el backend compara con Argon2id | 04 |
| 4 | `src/mock-server/seed.ts:12` | reemplazar por GET /admin/usuarios y POST /admin/sesion del backend; la contraseña nunca viaja ni se guarda en el frontend (specs-backend/admin/BACKEND.md §2 y §3, SPEC 20). | Fase 6: desaparece; los usuarios vienen de la semilla del backend (`Ambrosia-Demo-2026`) | 04, 06 |
| 5 | `src/mock-server/seed.ts:56` | reemplazar por GET /admin/configuracion del backend (specs-backend/admin/BACKEND.md §4); los montos de zonas y el horario son de ejemplo (pendientes P3 y P4). | Fase 1 actualiza la semilla con los campos nuevos; Fase 6 la borra. La configuración real sale de `GET /admin/configuracion` | 07 |
| 6 | `src/mock-server/seeds/categorias-plato.ts:3` | reemplazar por GET /admin/categorias-plato del backend (specs-backend/admin/BACKEND.md §5). | Fase 6: desaparece; categorías base de la semilla del backend | 08 |
| 7 | `src/mock-server/seeds/clientes.ts:49` | reemplazar por GET /admin/clientes del backend (specs-backend/admin/BACKEND.md §7); los datos salen del perfil, el plan y el control de la web del cliente. | Fase 1 ajusta la semilla a los rangos de spec-16 (un cliente sin plan); Fase 6 la borra | 16 |
| 8 | `src/mock-server/seeds/menu-del-dia.ts:6` | reemplazar por GET /admin/menu-del-dia del backend (specs-backend/admin/BACKEND.md §6); el menú real lo arma la nutricionista cada día. | Fase 6: desaparece | 08 |
| 9 | `src/mock-server/seeds/pedidos.ts:55` | reemplazar por la captura de pago real (URL firmada del backend, specs-backend/admin/BACKEND.md §9). | Fase 6: desaparece; la captura llega como URL firmada relativa de `GET /admin/pagos/{id}/captura` | 14 |
| 10 | `src/mock-server/seeds/pedidos.ts:380` | reemplazar por GET /admin/pedidos del backend (specs-backend/admin/BACKEND.md §8); estos pedidos los crea la web del cliente. | Fase 1 cambia `metodo` a `{ id, nombre }` y deja un pedido con `telefono: null`; Fase 6 la borra | 15 |
| 11 | `src/mock-server/seeds/platos.ts:30` | reemplazar por GET /admin/platos del backend (specs-backend/admin/BACKEND.md §5); el catálogo real lo mantiene la nutricionista. | Fase 1 agrega `fotoUrl`/`fotoEstado` (un plato con foto); Fase 6 la borra | 08 |
| 12 | `src/modulos/autenticacion/infraestructura/fabrica-proveedor-sesion.ts:6` | devolver crearProveedorSesionHttp() (POST/GET/DELETE /admin/sesion con cookie HttpOnly, specs-backend/admin/BACKEND.md §3) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearProveedorSesionHttp()`, sin `throw` · F6: solo `crearProveedorSesionHttp()` | 04 |
| 13 | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:15` | POST /admin/sesion { correo, contrasena } → cookie HttpOnly (specs-backend/admin/BACKEND.md §3). | F4: `crearProveedorSesionHttp().iniciarSesion` + `aSesion` | 04 |
| 14 | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:24` | GET /admin/sesion (specs-backend/admin/BACKEND.md §3). | F4: `crearProveedorSesionHttp().obtenerSesion` + `aSesion` | 04 |
| 15 | `src/modulos/autenticacion/infraestructura/mocks/proveedor-sesion-mock.ts:33` | DELETE /admin/sesion (specs-backend/admin/BACKEND.md §3). | F4: `crearProveedorSesionHttp().cerrarSesion` | 04 |
| 16 | `src/modulos/clientes/infraestructura/fabrica-repositorio-clientes.ts:6` | devolver crearRepositorioClientesHttp() (GET /admin/clientes..., specs-backend/admin/BACKEND.md §7) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioClientesHttp()`, sin `throw` · F6: solo `crearRepositorioClientesHttp()` | 16 |
| 17 | `src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts:21` | GET /admin/clientes?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §7). | F4: `crearRepositorioClientesHttp().listar` + `aPaginaClientes` | 16 |
| 18 | `src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts:34` | GET /admin/clientes/{id} (specs-backend/admin/BACKEND.md §7). | F4: `crearRepositorioClientesHttp().obtener` + `aClienteFicha` | 16 |
| 19 | `src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts:39` | GET /admin/clientes/{id}/pedidos?pagina=&tamano= (specs-backend/admin/BACKEND.md §7). | F4: `crearRepositorioClientesHttp().historial` + `aPaginaHistorial` | 16 |
| 20 | `src/modulos/clientes/infraestructura/mocks/repositorio-clientes-mock.ts:48` | GET /admin/clientes/{id}/comentarios?pagina=&tamano= (specs-backend/admin/BACKEND.md §7). | F4: `crearRepositorioClientesHttp().comentarios` + `aPaginaComentarios` | 16 |
| 21 | `src/modulos/cocina/infraestructura/fabrica-repositorio-cocina.ts:6` | devolver crearRepositorioCocinaHttp() (GET y POST /admin/cocina/pedidos..., specs-backend/admin/BACKEND.md §10) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioCocinaHttp()`, sin `throw` · F6: solo `crearRepositorioCocinaHttp()` | 15 |
| 22 | `src/modulos/cocina/infraestructura/mocks/repositorio-cocina-mock.ts:14` | GET /admin/cocina/pedidos?franja= (specs-backend/admin/BACKEND.md §10). | F4: `crearRepositorioCocinaHttp().pedidos` + `aPedidosCocina` | 15 |
| 23 | `src/modulos/cocina/infraestructura/mocks/repositorio-cocina-mock.ts:19` | POST /admin/cocina/pedidos/{id}/empezar (specs-backend/admin/BACKEND.md §10). | F4: `crearRepositorioCocinaHttp().empezar` + `aPedidoCocina` | 15 |
| 24 | `src/modulos/cocina/infraestructura/mocks/repositorio-cocina-mock.ts:24` | POST /admin/cocina/pedidos/{id}/listo (specs-backend/admin/BACKEND.md §10). | F4: `crearRepositorioCocinaHttp().marcarListo` + `aPedidoCocina` | 15 |
| 25 | `src/modulos/cocina/infraestructura/mocks/repositorio-cocina-mock.ts:29` | GET /admin/cocina/pedidos/{id}/etiqueta (specs-backend/admin/BACKEND.md §10). | F4: `crearRepositorioCocinaHttp().etiqueta` + `aEtiqueta` | 15 |
| 26 | `src/modulos/configuracion/infraestructura/fabrica-repositorio-configuracion.ts:6` | devolver crearRepositorioConfiguracionHttp() (GET y PUT /admin/configuracion/..., specs-backend/admin/BACKEND.md §4) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioConfiguracionHttp()`, sin `throw` · F6: solo `crearRepositorioConfiguracionHttp()` | 07 |
| 27 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:14` | GET /admin/configuracion (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().obtener` + `aConfiguracion` | 07 |
| 28 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:19` | PUT /admin/configuracion/pedidos (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().guardarPedidos` + `aConfiguracion` | 07 |
| 29 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:26` | PUT /admin/configuracion/franjas (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().guardarFranjas` + `aConfiguracion` | 07 |
| 30 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:33` | PUT /admin/configuracion/zonas (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().guardarZonas` + `aConfiguracion` | 07 |
| 31 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:40` | PUT /admin/configuracion/puntos-recojo (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().guardarPuntosRecojo` + `aConfiguracion` | 07 |
| 32 | `src/modulos/configuracion/infraestructura/mocks/repositorio-configuracion-mock.ts:47` | PUT /admin/configuracion/metodos-pago (specs-backend/admin/BACKEND.md §4). | F4: `crearRepositorioConfiguracionHttp().guardarMetodosPago` + `aConfiguracion` | 07 |
| 33 | `src/modulos/dashboard/infraestructura/fabrica-repositorio-dashboard.ts:6` | devolver crearRepositorioDashboardHttp() (GET /admin/dashboard y /admin/contadores, specs-backend/admin/BACKEND.md §13) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioDashboardHttp()`, sin `throw` · F6: solo `crearRepositorioDashboardHttp()` | 15 |
| 34 | `src/modulos/dashboard/infraestructura/mocks/repositorio-dashboard-mock.ts:14` | GET /admin/dashboard?dia= (specs-backend/admin/BACKEND.md §13). | F4: `crearRepositorioDashboardHttp().resumen` + `aResumenDia` | 15 |
| 35 | `src/modulos/dashboard/infraestructura/mocks/repositorio-dashboard-mock.ts:19` | GET /admin/contadores (specs-backend/admin/BACKEND.md §13). | F4: `crearRepositorioDashboardHttp().contadores` + `aContadores` | 15 |
| 36 | `src/modulos/entregas/infraestructura/fabrica-repositorio-entregas.ts:6` | devolver crearRepositorioEntregasHttp() (GET y POST /admin/entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioEntregasHttp()`, sin `throw` · F6: solo `crearRepositorioEntregasHttp()` | 15 |
| 37 | `src/modulos/entregas/infraestructura/fabrica-repositorio-mis-entregas.ts:6` | devolver crearRepositorioMisEntregasHttp() (GET y POST /admin/mis-entregas..., specs-backend/admin/BACKEND.md §12) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioMisEntregasHttp()`, sin `throw` · F6: solo `crearRepositorioMisEntregasHttp()` | 15 |
| 38 | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:14` | GET /admin/entregas/listos (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioEntregasHttp().pedidosListos` + `aPedidosListos` | 15 |
| 39 | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:19` | GET /admin/repartidores?activos=true (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioEntregasHttp().repartidoresActivos` + `aRepartidores` | 06 |
| 40 | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:26` | POST /admin/entregas/{id}/entrega-directa (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioEntregasHttp().entregaDirecta` + `aEntregaResuelta` | 15 |
| 41 | `src/modulos/entregas/infraestructura/mocks/repositorio-entregas-mock.ts:33` | POST /admin/entregas/{id}/asignar { repartidorId } (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioEntregasHttp().asignar` + `aEntregaResuelta` | 15 |
| 42 | `src/modulos/entregas/infraestructura/mocks/repositorio-mis-entregas-mock.ts:15` | GET /admin/mis-entregas?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioMisEntregasHttp().obtener` + `aMisEntregas` | 15 |
| 43 | `src/modulos/entregas/infraestructura/mocks/repositorio-mis-entregas-mock.ts:24` | POST /admin/mis-entregas/{id}/entregado (specs-backend/admin/BACKEND.md §12). | F4: `crearRepositorioMisEntregasHttp().marcarEntregado` + `aEntregaResuelta` | 15 |
| 44 | `src/modulos/menu-del-dia/infraestructura/fabrica-repositorio-menu-del-dia.ts:6` | devolver crearRepositorioMenuDelDiaHttp() (/admin/menu-del-dia, specs-backend/admin/BACKEND.md §6) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioMenuDelDiaHttp()`, sin `throw` · F6: solo `crearRepositorioMenuDelDiaHttp()` | 08 |
| 45 | `src/modulos/menu-del-dia/infraestructura/mocks/repositorio-menu-del-dia-mock.ts:14` | GET /admin/menu-del-dia?dia= (specs-backend/admin/BACKEND.md §6). | F4: `crearRepositorioMenuDelDiaHttp().obtener` + `aMenuDelDia` | 08 |
| 46 | `src/modulos/menu-del-dia/infraestructura/mocks/repositorio-menu-del-dia-mock.ts:19` | POST /admin/menu-del-dia/{seccion}/platos { platoId } (specs-backend/admin/BACKEND.md §6). | F4: `crearRepositorioMenuDelDiaHttp().agregarPlato` + `aMenuDelDia` | 08 |
| 47 | `src/modulos/menu-del-dia/infraestructura/mocks/repositorio-menu-del-dia-mock.ts:26` | DELETE /admin/menu-del-dia/{seccion}/platos/{platoId} (specs-backend/admin/BACKEND.md §6). | F4: `crearRepositorioMenuDelDiaHttp().quitarPlato` + `aMenuDelDia` | 08 |
| 48 | `src/modulos/menu-del-dia/infraestructura/mocks/repositorio-menu-del-dia-mock.ts:33` | PATCH /admin/menu-del-dia/{seccion}/platos/{platoId} { activo } (specs-backend/admin/BACKEND.md §6). | F4: `crearRepositorioMenuDelDiaHttp().cambiarDisponibilidad` + `aMenuDelDia` | 08 |
| 49 | `src/modulos/mi-perfil/infraestructura/fabrica-repositorio-cuenta.ts:6` | devolver crearRepositorioCuentaHttp() (PUT /admin/me/contrasena, specs-backend/admin/BACKEND.md §14) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioCuentaHttp()`, sin `throw` · F6: solo `crearRepositorioCuentaHttp()` | 04 |
| 50 | `src/modulos/mi-perfil/infraestructura/mocks/repositorio-cuenta-mock.ts:13` | PUT /admin/me/contrasena { contrasenaActual, contrasenaNueva } (specs-backend/admin/BACKEND.md §14). | F4: `crearRepositorioCuentaHttp().cambiarContrasena` | 04 |
| 51 | `src/modulos/pagos/infraestructura/fabrica-repositorio-pagos.ts:6` | devolver crearRepositorioPagosHttp() (GET y POST /admin/pagos/..., specs-backend/admin/BACKEND.md §9) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioPagosHttp()`, sin `throw` · F6: solo `crearRepositorioPagosHttp()` | 14 |
| 52 | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:18` | GET /admin/pagos/pendientes?pagina=&tamano= (specs-backend/admin/BACKEND.md §9). | F4: `crearRepositorioPagosHttp().pendientes` + `aPaginaPendientes` | 14 |
| 53 | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:27` | GET /admin/pagos/{pedidoId}/captura (specs-backend/admin/BACKEND.md §9). | F4: `crearRepositorioPagosHttp().captura` + `aCapturaPago` | 14 |
| 54 | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:32` | POST /admin/pagos/{pedidoId}/confirmar (specs-backend/admin/BACKEND.md §9). | F4: `crearRepositorioPagosHttp().confirmar` + `aPagoResuelto` | 14 |
| 55 | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:37` | POST /admin/pagos/{pedidoId}/rechazar { motivo? } (specs-backend/admin/BACKEND.md §9). | F4: `crearRepositorioPagosHttp().rechazar` + `aPagoResuelto` | 14 |
| 56 | `src/modulos/pagos/infraestructura/mocks/repositorio-pagos-mock.ts:44` | GET /admin/pagos/confirmados?dia=&pagina=&tamano= (specs-backend/admin/BACKEND.md §9). | F4: `crearRepositorioPagosHttp().confirmados` + `aPaginaConfirmados` | 14 |
| 57 | `src/modulos/pedidos/infraestructura/fabrica-repositorio-pedidos.ts:6` | devolver crearRepositorioPedidosHttp() (GET y PATCH /admin/pedidos..., specs-backend/admin/BACKEND.md §8) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioPedidosHttp()`, sin `throw` · F6: solo `crearRepositorioPedidosHttp()` | 15 |
| 58 | `src/modulos/pedidos/infraestructura/mocks/repositorio-pedidos-mock.ts:15` | GET /admin/pedidos?dia=&estado=&q=&pagina=&tamano= (specs-backend/admin/BACKEND.md §8). | F4: `crearRepositorioPedidosHttp().listar` + `aPaginaPedidos` | 15 |
| 59 | `src/modulos/pedidos/infraestructura/mocks/repositorio-pedidos-mock.ts:29` | GET /admin/pedidos/{id} (specs-backend/admin/BACKEND.md §8). | F4: `crearRepositorioPedidosHttp().obtener` + `aPedidoAdmin` | 15 |
| 60 | `src/modulos/pedidos/infraestructura/mocks/repositorio-pedidos-mock.ts:34` | GET /admin/pedidos/contadores-por-estado?dia= (specs-backend/admin/BACKEND.md §8). | F4: `crearRepositorioPedidosHttp().contadoresPorEtapa` + `aContadoresPorEtapa` | 15 |
| 61 | `src/modulos/platos/infraestructura/fabrica-repositorio-categorias-plato.ts:6` | devolver crearRepositorioCategoriasPlatoHttp() (GET y POST /admin/categorias-plato, specs-backend/admin/BACKEND.md §5) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioCategoriasPlatoHttp()`, sin `throw` · F6: solo `crearRepositorioCategoriasPlatoHttp()` | 08 |
| 62 | `src/modulos/platos/infraestructura/fabrica-repositorio-platos.ts:6` | devolver crearRepositorioPlatosHttp() (GET, POST y PUT /admin/platos, specs-backend/admin/BACKEND.md §5) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioPlatosHttp()`, sin `throw` · F6: solo `crearRepositorioPlatosHttp()` | 08 |
| 63 | `src/modulos/platos/infraestructura/mocks/repositorio-categorias-plato-mock.ts:14` | GET /admin/categorias-plato (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioCategoriasPlatoHttp().listar` + `aCategoriasPlato` | 08 |
| 64 | `src/modulos/platos/infraestructura/mocks/repositorio-categorias-plato-mock.ts:19` | POST /admin/categorias-plato (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioCategoriasPlatoHttp().crear` + `aCategoriaPlato` | 08 |
| 65 | `src/modulos/platos/infraestructura/mocks/repositorio-categorias-plato-mock.ts:24` | PUT /admin/categorias-plato/{id} (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioCategoriasPlatoHttp().editar` + `aCategoriaPlato` | 08 |
| 66 | `src/modulos/platos/infraestructura/mocks/repositorio-categorias-plato-mock.ts:31` | DELETE /admin/categorias-plato/{id} (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioCategoriasPlatoHttp().eliminar` | 08 |
| 67 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:14` | GET /admin/platos?pagina=&tamano=&categoria=&q= (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().listar` + `aPaginaPlatos` | 08 |
| 68 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:19` | GET /admin/platos/{id} (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().obtener` + `aPlatoCatalogo` | 08 |
| 69 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:24` | GET /admin/platos/siguiente-codigo (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().siguienteCodigo` + `aSiguienteCodigo` | 08 |
| 70 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:29` | POST /admin/platos (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().crear` + `aPlatoCatalogo` | 08 |
| 71 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:34` | PUT /admin/platos/{id} (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().editar` + `aPlatoCatalogo` | 08 |
| 72 | `src/modulos/platos/infraestructura/mocks/repositorio-platos-mock.ts:39` | DELETE /admin/platos/{id} (specs-backend/admin/BACKEND.md §5). | F4: `crearRepositorioPlatosHttp().eliminar` | 08 |
| 73 | `src/modulos/produccion/infraestructura/fabrica-repositorio-produccion.ts:6` | devolver crearRepositorioProduccionHttp() (GET /admin/produccion, specs-backend/admin/BACKEND.md §11) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioProduccionHttp()`, sin `throw` · F6: solo `crearRepositorioProduccionHttp()` | 15 |
| 74 | `src/modulos/produccion/infraestructura/mocks/repositorio-produccion-mock.ts:15` | GET /admin/produccion?dia=&tipo=&pagina=&tamano= (specs-backend/admin/BACKEND.md §11). | F4: `crearRepositorioProduccionHttp().obtener` + `aProduccionDelDia` | 15 |
| 75 | `src/modulos/seguimiento-entregas/infraestructura/fabrica-repositorio-pedidos-asignados.ts:6` | devolver crearRepositorioPedidosAsignadosHttp() (GET /admin/entregas/asignados, specs-backend/admin/BACKEND.md §15) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioPedidosAsignadosHttp()`, sin `throw` · F6: solo `crearRepositorioPedidosAsignadosHttp()` | 15 |
| 76 | `src/modulos/seguimiento-entregas/infraestructura/mocks/repositorio-pedidos-asignados-mock.ts:15` | GET /admin/entregas/asignados?dia=&repartidorId=&pagina=&tamano= (specs-backend/admin/BACKEND.md §15). | F4: `crearRepositorioPedidosAsignadosHttp().listar` + `aPedidosAsignados` | 15 |
| 77 | `src/modulos/usuarios/infraestructura/fabrica-repositorio-usuarios.ts:6` | devolver crearRepositorioUsuariosHttp() (GET, POST, PUT y PATCH /admin/usuarios..., specs-backend/admin/BACKEND.md §2) cuando USAR_MOCKS sea false (SPEC 20). | F4: `USAR_MOCKS ? mock : crearRepositorioUsuariosHttp()`, sin `throw` · F6: solo `crearRepositorioUsuariosHttp()` | 06 |
| 78 | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:15` | GET /admin/usuarios?pagina=&tamano=&q= (specs-backend/admin/BACKEND.md §2). | F4: `crearRepositorioUsuariosHttp().listar` + `aPaginaUsuarios` | 06 |
| 79 | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:28` | POST /admin/usuarios (specs-backend/admin/BACKEND.md §2). | F4: `crearRepositorioUsuariosHttp().crear` + `aUsuarioEquipo` | 06 |
| 80 | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:33` | PUT /admin/usuarios/{id} (specs-backend/admin/BACKEND.md §2). | F4: `crearRepositorioUsuariosHttp().editar` + `aUsuarioEquipo` | 06 |
| 81 | `src/modulos/usuarios/infraestructura/mocks/repositorio-usuarios-mock.ts:38` | PATCH /admin/usuarios/{id}/estado { activo } (specs-backend/admin/BACKEND.md §2). | F4: `crearRepositorioUsuariosHttp().cambiarEstado` + `aUsuarioEquipo` | 06 |
| 82 | `src/shared/config/flags.ts:1` | poner NEXT_PUBLIC_USAR_MOCKS=false cuando existan los adaptadores http/ del backend real (specs-backend/admin/BACKEND.md, SPEC 20). | Fase 6: `NEXT_PUBLIC_USAR_MOCKS=false`; después se borra `flags.ts` con el mock | — |
| 83 | `src/shared/infraestructura/metrics/reportador-beacon.ts:20` | POST NEXT_PUBLIC_URL_METRICAS cuando el backend publique el endpoint de métricas (SPEC 20). | Fase 5: `Blob` `text/plain;charset=UTF-8` a `NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web` (R3); se borra el TODO | 02, 18 |
| 84 | `next.config.ts:22` | CSP con nonce por petición y proxy.ts cuando llegue el backend real (SPEC 20). | Fase 5: la CSP pasa a `src/proxy.ts` con nonce por petición; se borra el TODO | — |

## 8 · Fase 5 · Sesión real y seguridad

### 8.1 · Ingreso

- `POST /admin/sesion` con `{ correo, contrasena }` (spec-04). Las respuestas emiten `__Host-at`, `__Host-rt` y `csrf_token`.
- La pantalla `/ingresar` no cambia y sigue sin mostrar usuarios ni contraseñas de demostración (`CEREBRO.md` §8).
- Usuarios de la semilla del backend (spec-03 §7.2): `administrador@ambrosia.com`, `cocinero@ambrosia.com`, `repartidor1@`, `repartidor2@` y `repartidor3@ambrosia.com`, todos con la contraseña **`Ambrosia-Demo-2026`**. Solo existen con `SEMILLA_DEMO` en desarrollo. Hasta la Fase 6, el mock sigue con `12345`; `README.md` documenta las dos.
- Errores que muestra la pantalla (sin cambios de comportamiento): 401 `CREDENCIALES_INVALIDAS` "Correo o contraseña incorrectos.", 403 `USUARIO_INACTIVO`, 429 con `campos.reintentarEn` (bloqueo de 15 min) o sin él (throttler de 5/min por IP, "Demasiados intentos. Espera un minuto.").
- La contraseña se limpia del formulario tras enviar y nunca se guarda (`CEREBRO.md` §8).

### 8.2 · Store solo visual; la verdad es `GET /admin/sesion`

`sesion.store.ts` (`ambrosia-admin:sesion:v1`) guarda solo `{ usuario, expiraEn }` para pintar el menú sin parpadeo. No decide si hay sesión.

| Pieza | Comportamiento nuevo |
|---|---|
| `useVerificarSesion` | Siempre activa dentro de `RequiereSesion` y `RequiereInvitado`. `staleTime: 5 min`, `refetchOnWindowFocus: true`. Con `SesionDto` → `guardar(sesion)` (actualiza nombre y rol si cambiaron); con `null` → sin sesión |
| `RequiereSesion` | Con sesión en el store, pinta mientras verifica. Sin sesión en el store, muestra `PantallaCargando` hasta que responde el servidor. Si el servidor dice que no hay sesión: `limpiar()`, `DELETE /admin/sesion` (borra las cookies viejas para que `proxy.ts` no vuelva a dejar pasar), `queryClient.clear()` y `router.replace("/ingresar?volver=<ruta>")`. Se quita la comprobación local de `expiraEn` |
| `RequiereInvitado` | Si `GET /admin/sesion` responde una sesión (por ejemplo, otra pestaña ya ingresó), redirige con `destinoSeguro(volver)` o a la pantalla inicial del rol |
| Aviso global 401 | `escucharNoAutenticado` hace lo mismo que el caso "sin sesión" de `RequiereSesion` y muestra "Tu sesión terminó." |
| Cerrar sesión | `DELETE /admin/sesion` → `limpiar({ porUsuario: true })` → `queryClient.clear()` → `/ingresar` |
| `RequiereRol` | Sin cambios: el rol sale del store, que `useVerificarSesion` mantiene al día. El backend responde 403 de todos modos |

`expiraEn` (12 h absolutas, spec-04) solo se usa para mostrar. La web no programa un cierre local.

### 8.3 · `src/proxy.ts`

Next 16 llama `proxy.ts` (antes `middleware.ts`) en cada petición de página.

```ts
import { NextResponse, type NextRequest } from "next/server";
import { construirPoliticaContenido } from "@/shared/config/content-security-policy";
import { validarEnvServidor } from "@/shared/config/env-servidor";
import { USAR_MOCKS } from "@/shared/config/flags";
import { RUTAS } from "@/shared/config/routes";

const COOKIES_DE_SESION = ["__Host-rt", "__Host-at"] as const;
const RUTAS_SIN_SESION = new Set<string>([RUTAS.ingresar]);
const PARAMETRO_VOLVER = "volver";

const envServidor = validarEnvServidor(
  { URL_BACKEND: process.env.URL_BACKEND, URL_CDN: process.env.URL_CDN },
  USAR_MOCKS,
);

function crearNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

export function proxy(peticion: NextRequest) {
  const { pathname, search } = peticion.nextUrl;
  const tieneCookie = COOKIES_DE_SESION.some((nombre) => peticion.cookies.has(nombre));
  if (!USAR_MOCKS && !RUTAS_SIN_SESION.has(pathname) && !tieneCookie) {
    const destino = new URL(RUTAS.ingresar, peticion.url);
    if (pathname !== RUTAS.inicio) destino.searchParams.set(PARAMETRO_VOLVER, `${pathname}${search}`);
    return NextResponse.redirect(destino);
  }
  const nonce = crearNonce();
  const politica = construirPoliticaContenido({
    nonce,
    esDesarrollo: process.env.NODE_ENV !== "production",
    urlCdn: envServidor.urlCdn,
  });
  const cabeceras = new Headers(peticion.headers);
  cabeceras.set("x-nonce", nonce);
  cabeceras.set("Content-Security-Policy", politica);
  const respuesta = NextResponse.next({ request: { headers: cabeceras } });
  respuesta.headers.set("Content-Security-Policy", politica);
  return respuesta;
}

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/static|_next/image|images/|favicon.ico|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
```

- Sin cookie, toda ruta de `(admin)` y `/` van a `/ingresar?volver=<ruta>`. `/ingresar` nunca se redirige desde el proxy, aunque haya cookie: una cookie vieja produciría un bucle `/ingresar` ↔ `/`. De ese caso se encarga `RequiereInvitado`, después de preguntar al servidor.
- Con mocks (`USAR_MOCKS`) la sesión vive en `localStorage` y el proxy no redirige. Sí pone la CSP.
- La presencia de cookie es comodidad, no seguridad: cada endpoint revalida (`CEREBRO.md` §8).
- `PARAMETRO_VOLVER` debe ser el mismo valor que `use-iniciar-sesion.ts`. Se mueve a `shared/config/routes.ts` y los dos lo importan de ahí.

### 8.4 · CSP con nonce

`src/shared/config/content-security-policy.ts` (función pura, probada):

```ts
export interface OpcionesPoliticaContenido {
  nonce: string;
  esDesarrollo: boolean;
  urlCdn?: string;
}

function origenDe(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export function construirPoliticaContenido({
  nonce,
  esDesarrollo,
  urlCdn,
}: OpcionesPoliticaContenido): string {
  const cdn = origenDe(urlCdn);
  const fuentes = (...extra: (string | null)[]) => ["'self'", cdn, ...extra].filter(Boolean).join(" ");
  const directivas = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
    `style-src ${fuentes("'unsafe-inline'")}`,
    `img-src ${fuentes("data:", "blob:")}`,
    `font-src ${fuentes()}`,
    `connect-src 'self'${esDesarrollo ? " ws:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(esDesarrollo ? [] : ["upgrade-insecure-requests"]),
  ];
  return directivas.join("; ");
}
```

- `script-src` deja de tener `'unsafe-inline'`. Next pone el nonce a sus scripts cuando la página se renderiza en cada petición. Por eso `src/app/layout.tsx` pasa a `async` y llama `await connection()` (de `next/server`): todas las páginas se renderizan por petición. El costo se mide en §11.4. El admin está detrás de un ingreso y no se beneficia del HTML estático.
- `style-src` mantiene `'unsafe-inline'` y **sin nonce**: Emotion (MUI) inserta `<style>` en tiempo de ejecución, y si la directiva tuviera un nonce, el navegador ignoraría `'unsafe-inline'`. No se pasa el nonce a `AppRouterCacheProvider`.
- `img-src` = `'self' data: blob:`: `'self'` cubre fotos y capturas firmadas por el mismo origen (§3.3) y `blob:` la vista previa de la foto. `data:` se queda para los íconos SVG en línea de MUI.
- `connect-src 'self'`: API y métricas van al mismo origen (R1, R3).
- `next.config.ts` deja de enviar `Content-Security-Policy`. Mantiene `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, COOP, `X-Robots-Tag` y HSTS en producción. Se borra el `// TODO:` de la línea 22.
- El admin no carga Google Identity Services (R5 es solo de la web del cliente).

### 8.5 · Métricas (R3)

`shared/infraestructura/metrics/reportador-beacon.ts`:

```diff
   return {
     reportar(metrica: MetricaVital) {
-      const cuerpo = new Blob([JSON.stringify(metrica)], { type: "application/json" });
-      // TODO: POST NEXT_PUBLIC_URL_METRICAS cuando el backend publique el endpoint de métricas (SPEC 20).
+      const cuerpo = new Blob([JSON.stringify(aMetricaEnviable(metrica))], {
+        type: "text/plain;charset=UTF-8",
+      });
       enviar(url, cuerpo);
     },
   };
```

- `aMetricaEnviable` (en el mismo archivo) corta `nombre` a 32, `id` a 128 y `ruta` a 512, y descarta valores negativos o no finitos. `ruta` es `location.pathname`, sin `search` ni `hash`, para no enviar filtros (`?q=`) que puedan llevar nombres de clientes. El servidor la normaliza (R3).
- `NEXT_PUBLIC_URL_METRICAS=/api/v1/metricas-web` con backend. Con mocks queda vacía y el reportador es inactivo.
- `text/plain` evita la preflight; con el mismo origen ya no hay CORS. `sendBeacon` envía las cookies, pero la ruta es pública y `@SinCsrf()` (spec-02).

### 8.6 · Avisos de 429 y 403 `CSRF_INVALIDO`

`shared/providers/query-client.ts`, en `revisarError` (consultas y mutaciones):

| Error | Aviso breve (`useAvisos.getState().mostrar`) |
|---|---|
| `ErrorLimiteFrecuencia` con `reintentarEn` | "Demasiadas solicitudes. Vuelve a intentar a las {hora}." (hora de Lima, `HH:mm`) |
| `ErrorLimiteFrecuencia` sin `reintentarEn` | "Demasiadas solicitudes. Espera un momento y vuelve a intentar." |
| `ErrorSeguridad` | "Por seguridad, recarga la página e intenta de nuevo." |
| `ErrorSinPermiso` | "No tienes permiso para hacer esto." |
| `ErrorServicioNoDisponible` en una mutación | "El servidor no está disponible. Intenta en unos minutos." |
| `ErrorNoAutenticado` | (sin cambios) `avisarNoAutenticado()` |

- Los textos van en `shared/textos/comunes.textos.ts`, grupo `errores`.
- La pantalla de ingreso no recibe estos avisos: `aErrorIngreso` convierte antes el 429 en `ErrorIngreso`.
- En `/mi-perfil`, el 429 de `PUT /admin/me/contrasena` (bloqueo por contraseña actual incorrecta, spec-04) se muestra en el formulario con "Demasiados intentos. Vuelve a intentar a las {hora}." y no como aviso global (`meta: { avisoGlobal: false }` en la mutación).

### 8.7 · Resumen de seguridad

| Punto | Cómo queda |
|---|---|
| Tokens | Solo en cookies `HttpOnly` del mismo origen. Nada en `localStorage` |
| CSRF | Doble envío: cookie `csrf_token` + `X-CSRF-Token` en mutaciones; `SameSite=Strict` |
| Origen | Todo por `/api/v1` del mismo origen; `connect-src 'self'` |
| Archivos | `<img>` con rutas del mismo origen validadas por `esquemaUrlArchivo`; capturas firmadas de 300 s, nunca guardadas en caché del cliente (`gcTime: 0` en la consulta de la captura) |
| PII | Teléfono solo en detalle del pedido (administrador) y mis entregas (repartidor, en camino); nombre de archivo de la foto reemplazado; métricas sin query string |
| Entrada | Zod en formularios y en cada respuesta (mapeadores) |
| Redirecciones | `destinoSeguro` para `volver` (solo rutas internas, nunca `//`) |

## 9 · Fase 6 · Corte

### 9.1 · Pruebas de contrato contra mock y contra http

Durante las Fases 4 y 5, cada puerto tiene una suite compartida que corre contra los dos adaptadores:

| Archivo | Contenido |
|---|---|
| `modulos/<m>/tests/infraestructura/contrato-<puerto>.ts` | `probarContrato<Puerto>(nombre, crear: () => Puerto)`: casos de éxito y de error con la semilla demo (por ejemplo, pagos: 3 pendientes, confirmar `AM-0421` → `confirmado`, confirmar dos veces → `ErrorConflicto`, captura de un pedido sin pago pendiente → `ErrorNoEncontrado`) |
| `…/<adaptador>-mock.test.ts` | `probarContrato<Puerto>("mock", () => crear<Puerto>Mock(0))` |
| `…/<adaptador>-http.test.ts` | `probarContrato<Puerto>("http", () => crear<Puerto>Http(crearClienteHttp({ urlBase: "/api/v1", rutaRefresco: "/auth/refresh", fetch: fetchServidorMock })))` |
| `src/shared/tests/setup/fetch-servidor-mock.ts` | `fetch` falso que enruta método + ruta (con las plantillas de `ENDPOINTS`) a `servidorMock.<recurso>.<handler>`, pasa `consulta` y `cuerpo` (o `{ tipo, bytes }` del `FormData` de la foto), y convierte cada `ErrorApi` en una `Response` con su `estado` y el JSON `aDto()`. Comprueba que las mutaciones traigan `X-CSRF-Token` cuando `document.cookie` tiene `csrf_token`; si falta, responde 403 `CSRF_INVALIDO` |

Así el adaptador `http` prueba rutas, métodos, consulta, cuerpo, multipart y traducción de errores contra el mismo comportamiento que ya prueba el mock.

En la Fase 6, al borrar el mock:
- Las suites `contrato-<puerto>.ts` y `fetch-servidor-mock.ts` se reemplazan por pruebas del adaptador `http` con un `fetch` falso por caso. Este devuelve DTO de `tests/fakes/dto-<recurso>.ts` (fábricas `crear<X>Dto(sobrescribir)` validadas con el esquema del contrato) y comprueba método, URL, cabeceras y cuerpo de cada llamada.
- Se agrega la suite opcional `src/shared/tests/contrato-backend/*.test.ts` con el script `"test:contrato": "vitest run --config vitest.contrato.config.mts --maxWorkers=2"`. Corre solo si existe `URL_BACKEND_PRUEBAS` (por ejemplo `http://localhost:4000` con la semilla demo): ingresa con cada usuario demo (`Ambrosia-Demo-2026`), llama cada `GET` de §7.2 y valida la respuesta con el esquema de `src/api`. Las mutaciones solo se prueban sobre datos creados por la misma prueba (un plato `PLA-PRUEBA-<n>` que después se elimina). No entra en `pnpm verificar`.

### 9.2 · Pruebas de componentes sin servidor mock

Hoy 16 suites de componentes (más `guardas.test.tsx` y `pantalla-ingreso.test.tsx`) usan `servidorMock` y `reiniciarServidorMock()`. Antes de borrar el mock pasan a fakes:

- `vi.mock("../../componentes/hooks/repositorio", () => ({ get repositorioX() { return fake.actual; } }))`, igual que `pagos/tests/componentes/use-resolver-pago.test.tsx`.
- Cada módulo tiene `tests/fakes/repositorio-<x>-fake.ts` con datos que reproducen la semilla que usa cada prueba (por ejemplo, `crearRepositorioPagosFake({ pendientes: [carlos421, …] })`).
- Las guardas de autenticación usan un `ProveedorSesion` falso con `iniciarSesion`, `obtenerSesion` y `cerrarSesion` configurables.
- Se revisa una por una que cada suite conserve sus casos (mismos `it`, mismas expectativas visibles).

`src/mock-server/tests/recorrido-completo.test.ts` desaparece. Su equivalente es la suite opcional `test:contrato` contra el backend con la semilla demo, más el recorrido manual de §11.4.

### 9.3 · Pasos del corte

1. Fases 1–5 en verde con `NEXT_PUBLIC_USAR_MOCKS=true` y con `false` contra el backend local (§11.4).
2. Migrar las pruebas de componentes a fakes (§9.2) y las de adaptadores (§9.1).
3. Poner `NEXT_PUBLIC_USAR_MOCKS=false` en `.env.example` y `.env.local`.
4. Borrar `src/mock-server/` entero, cada `infraestructura/mocks/` y sus pruebas, `shared/infraestructura/simulated-delay.ts`, `shared/config/flags.ts`, `NEXT_PUBLIC_USAR_MOCKS`, `NEXT_PUBLIC_RETRASO_MOCK_MS`, `NEXT_PUBLIC_ESCENARIO_MOCK`, `NOMBRES_ESCENARIO_MOCK` y `esquemaNombreEscenarioMock` de `env.ts`.
5. Las fábricas devuelven solo el adaptador `http`. `proxy.ts` y `env-servidor.ts` dejan de recibir `USAR_MOCKS`: `URL_BACKEND` pasa a ser obligatoria siempre.
6. `src/api/pagos-admin.contrato.ts`: borrar `esquemaCapturaDemo`; `capturaUrl` queda `esquemaUrlArchivo(LONGITUD_MAXIMA_CAPTURA)`.
7. `eslint.config.mjs`: `sinMockServer` y `sinApiNiMockServer` pasan a prohibir `@/mock-server` en todo el proyecto, y se quita la excepción de `infraestructura/mocks/`. `tsconfig.json` y `vitest.config.mts`: quitar `src/mock-server` de rutas y de cobertura.
8. `shared/providers/app-providers.tsx`: al montar, borrar una vez las claves `ambrosia-admin:servidor-mock:v1` y `:v2` de `localStorage` (con `try/catch`), para no dejar datos de demostración en los navegadores del equipo.
9. Verificar el bundle (§9.4).
10. Actualizar `CLAUDE.md`, `CEREBRO.md` y `README.md` (§9.5 y §9.6).
11. `grep -rn "// TODO" src next.config.ts` → 0 líneas.

### 9.4 · Verificación del bundle

```
pnpm build
rg -l "servidorMock|servidor-mock|reiniciarServidorMock|12345" .next/static
rg -l "ambrosia-admin:servidor-mock" .next/static
ANALIZAR=true pnpm analizar
```

- Las dos búsquedas de `rg` no deben encontrar nada. La única excepción permitida es la cadena de limpieza del paso 8 de §9.3, que contiene `ambrosia-admin:servidor-mock`: se busca con un patrón exacto y se acepta un solo archivo.
- En el informe de `@next/bundle-analyzer` no aparece ningún módulo bajo `src/mock-server`.
- El tamaño de JS de primera carga de `/dashboard` no crece más de 5 % respecto de la línea base de la SPEC 25 de `ambrosia-admin` (rendimiento, ya implementada; debería bajar al quitar el mock).

### 9.5 · Texto propuesto para `ambrosia-admin/CLAUDE.md`

Reemplazos:

- **"Antes de cualquier cambio"**, punto 2: "Lee la spec que toca en `specs-backend/` (`spec-NN-*.md`). **Cada entrega es una spec; no se adelanta trabajo de otra spec.**"
- **Punto 4** (se reemplaza entero): "Si una entrega cambia un DTO o un endpoint, se actualiza la spec del backend que lo define (`specs-backend/spec-NN-*.md`) en el mismo cambio."
- **Estado**, nuevo párrafo al final: "SPEC 20 · Integración con el backend **implementada** (<fecha>): contratos ampliados (foto del plato, configuración con zonas geográficas, coordenadas de recojo, métodos de pago por tipo, entrega inmediata, porción de bebida, proveedor y feriados; método de pago `{ id, nombre }`; teléfono anulable; clientes sin plan); cliente HTTP con CSRF de doble envío, refresco único ante `TOKEN_VENCIDO` y multipart; `/api/v1` del mismo origen con `rewrites` a `URL_BACKEND`; un adaptador `http/` por puerto; sesión por cookie con `GET /admin/sesion` como verdad; `src/proxy.ts` con CSP con nonce; métricas a `/api/v1/metricas-web`. Se borró `src/mock-server/`. Desarrollo en `http://127.0.0.1:3005` contra el backend en `http://localhost:4000`."
- **"Siguiente"**: "Revisión visual en navegador a 375 / 768 / 1280 / 1536 px y pendientes de `CEREBRO.md` §12."
- **Comandos**: `pnpm dev             # http://127.0.0.1:3005 (abrir siempre en 127.0.0.1, no en localhost)` y `pnpm test:contrato   # contra el backend local (URL_BACKEND_PRUEBAS)`.
- **Regla 4**: "Todo `fetch`, `localStorage` e impresión vive en `infraestructura/` (`http/`, `stores/`). Los componentes piden el adaptador a la fábrica del módulo dentro de sus `hooks/`."
- **Regla 5**: "Datos detrás de puertos: cada puerto tiene un adaptador `http/` que usa `clienteApi` (`@/shared/infraestructura/http`), las rutas de `ENDPOINTS` y un mapeador que valida con el contrato de `src/api/`. Las pruebas de componentes y casos de uso usan fakes."
- **Regla 6**: "Los `// TODO:` solo marcan trabajo pendiente de otra spec, con el número de spec."
- **Regla 15**, agregar: "Sesión solo por cookie `HttpOnly`; `X-CSRF-Token` en mutaciones (lo pone el cliente HTTP); la CSP vive en `src/proxy.ts`."
- Quitar toda mención a `specs-backend/admin/BACKEND.md`, `specs-backend/admin/00-guia-specs.md` y `specs-backend/frontend/`.

### 9.6 · Texto propuesto para `ambrosia-admin/CEREBRO.md`

- Cabecera: nueva versión "**v1.5 (<fecha>):** SPEC 20 · Integración con el backend. Adaptadores `http/`, sesión por cookie, mismo origen con `rewrites`, CSP con nonce en `src/proxy.ts`. Se borró `src/mock-server/`. Configuración ampliada y foto de plato (§12.5)."
- **§2 tabla de capas**, fila Infraestructura: "Adaptadores `http/`, `mappers/`, `stores/` y la fábrica del puerto." Se quita la mención a `@/mock-server`.
- **§2.1** se reemplaza por "Contrato y backend": "`src/api/` es el contrato con el backend de Ambrosía (`/api/v1`): `*.contrato.ts` con DTO y Zod, `endpoints.ts` y `error-api.ts`. Solo importa `zod`. El navegador llama a `/api/v1/*` del mismo origen; `next.config.ts` lo reescribe a `URL_BACKEND`. Cada adaptador `http/` valida la respuesta con el mapeador del módulo."
- **§3 estructura**: quitar `mock-server/`; agregar `src/proxy.ts`; `specs-backend/` → "specs del backend (`spec-01`…`spec-20`)".
- **§7**: fila "Usuario en sesión": "`sesion.store.ts`, solo para pintar; la verdad es `GET /admin/sesion`".
- **§8**: "Fase mock" se reemplaza por lo de §8.7 de esta spec. "Fase backend (SPEC 20)" queda como "Implementado".
- **§9**: "adaptador mock con prueba de contrato" → "adaptador `http/` con `fetch` falso y suite opcional `test:contrato` contra el backend".
- **§11**: fila 20 con ✅ y "Depende de: 19 + backend".
- **§12.5 nueva** "Decisiones de la integración (SPEC 20)" con las decisiones D1–D12 de §13.1 de esta spec.
- Quitar las referencias a `specs-backend/admin/…` y `specs-backend/frontend/…` (§0, §2.1, §3, §11).

`README.md`: sección "Backend" con las variables de §3.4, el aviso de `127.0.0.1`, los usuarios demo con `Ambrosia-Demo-2026` y `pnpm test:contrato`; se borran las secciones de escenarios mock y de "volver a la semilla".

## 10 · Backend que consume

| Spec del backend | Qué usa el admin | Fases |
|---|---|---|
| spec-01 | Forma de error, códigos (§6 de su cerebro), `trustProxy`, `CORS_ORIGENES` con `http://127.0.0.1:3005` | 3, 5 |
| spec-02 | `GET /archivos/*clave` (fotos y capturas), guard CSRF, `POST /metricas-web` (con R3), multipart con `@fastify/multipart` | 3, 5 |
| spec-03 | Semilla demo: usuarios con `Ambrosia-Demo-2026`, configuración, platos, 14 pedidos de hoy | 6 (`test:contrato`) |
| spec-04 | `/auth/refresh`, `/admin/sesion` (POST, GET, DELETE), `/admin/me/contrasena`, cookies `__Host-at`, `__Host-rt` y `csrf_token`, cabecera `X-CSRF-Token` | 3, 4, 5 |
| spec-06 | `/admin/usuarios*`, `/admin/repartidores` (R20) | 4 |
| spec-07 | `/admin/configuracion*` (siete bloques) | 1, 2, 4 |
| spec-08 | `/admin/platos*` (con foto), `/admin/categorias-plato*`, `/admin/menu-del-dia*` | 1, 2, 4 |
| spec-14 | `/admin/pagos*` con `metodo { id, nombre }` y captura firmada | 1, 4 |
| spec-15 | `/admin/pedidos*`, `/admin/cocina*`, `/admin/produccion`, `/admin/entregas*`, `/admin/mis-entregas*`, `/admin/dashboard`, `/admin/contadores` | 1, 4 |
| spec-16 | `/admin/clientes*` con rangos ampliados | 1, 4 |
| spec-18 | Tiempo límite del servidor (9 s) por debajo de los 10 s del cliente (R17); sondeo de 15 s sin segundo plano | 3 |
| spec-05, 09–13, 17 | No las consume el admin (web del cliente) | — |

## 11 · Pruebas

Comando: `pnpm vitest run --maxWorkers=2` (o `pnpm test -- --maxWorkers=2`). Cobertura ≥ 90 % en `dominio/`, `aplicacion/`, `shared/utils/`, `shared/config/`, `shared/infraestructura/http/` y `src/api/`.

### 11.1 · Fase 1 · Contratos y mock

| Prueba | Caso | Esperado |
|---|---|---|
| `api/tests/comun.contrato.test.ts` | `tieneComoMaximoDecimales(1)` con `1.1`, `0.3` (de `0.1 + 0.2`), `33.3`, `1.15` | `true`, `true`, `true`, `false` |
| | `tieneComoMaximoDecimales(6)` con `-6.773712` y `-6.7737121` | `true`, `false` |
| | `esquemaTextoSeguro(2, 60)` con `"Lomo <b>"` | error "Usa solo texto." |
| | `aRutaMismoOrigen` con `/api/v1/archivos/a.webp`, `http://localhost:4000/api/v1/archivos/a.webp?exp=1&firma=x`, `https://otro.pe/x.png`, `//otro.pe/a`, `javascript:alert(1)` | `/api/v1/archivos/a.webp`, `/api/v1/archivos/a.webp?exp=1&firma=x`, `null`, `null`, `null` |
| `api/tests/configuracion.contrato.test.ts` | `esquemaFranjaDto` con id `12:00-12:30` | válido |
| | `esquemaGuardarFranjasDto` con una franja de id `inmediata` | error en `franjas.0.id` "Ese identificador está reservado." |
| | Zona con `latMin: -6.68, latMax: -6.87` | "Los límites de la zona están invertidos." |
| | 21 zonas | error de máximo (20, R8) |
| | Punto `activo` con `lat: null` | error en `puntosRecojo.0.lat` "Marca la ubicación del punto de recojo." |
| | Punto `proximamente` con solo `lat` | el mismo error |
| | Dos puntos `proximamente` | "Debe haber al menos un punto de recojo activo." |
| | Método `billetera` con `numero: "99988877"` (8 dígitos) | error en `metodosPago.0.datos.numero` |
| | Método `transferencia` válido del ejemplo de spec-07 §6.2 | válido |
| | Zonas "José Leonardo Ortiz" y "Jose Leonardo Ortiz" | "Hay zonas con el mismo nombre." |
| | `porcionBebidaMl` 49 y 1001 | error; 250 válido |
| | `esquemaConfiguracionDto` con `proveedor.ruc: "[RUC]"` | válido; `esquemaProveedorConfigDto` con el mismo valor → error |
| | Feriados con dos `2026-07-28` | "Hay feriados repetidos." |
| `api/tests/platos.contrato.test.ts` | Macros `33.3/33.3/33.4` | válido (suma 100) |
| | `fotoEstado: "lista"` con `fotoUrl: null` | error en `fotoUrl` |
| | `fotoUrl: "https://otro.pe/a.webp"` | error |
| `api/tests/pedidos-admin.contrato.test.ts` | `pago.metodo: "yape"` | error; `{ id: "yape", nombre: "Yape" }` válido |
| | `cliente.telefono: null` | válido |
| `api/tests/clientes.contrato.test.ts` | Ficha con `imc`, `objetivo`, `tallaCm`, `pesoKg` y `comidasPorDia` en `null` y nombre de 120 caracteres | válido |
| `api/tests/endpoints.test.ts` | `ENDPOINTS.auth.refrescar.ruta` | `"/auth/refresh"` |
| `api/tests/error-api.test.ts` | `crearErrorApi("SERVICIO_NO_DISPONIBLE", …).estado` | `503` |
| `mock-server/tests/handlers/configuracion.test.ts` | Guardar franjas con un id que no existe | 422 en `franjas.0.id` "Ese elemento ya no existe. Recarga la página." |
| | Nueva zona "Pimentel" | id `pimentel`; una segunda "Pimentel!" choca por nombre |
| | Nueva franja `15:00`–`15:30` | id `15:00-15:30` |
| | Editar el nombre de `chiclayo` | el id sigue siendo `chiclayo` |
| | `guardarFeriados(2026, [{ fecha: "2027-01-01", … }])` | 422 "La fecha no es del año 2026." |
| | Cocinero en `guardarProveedor` | 403 `SIN_PERMISO` |
| `mock-server/tests/handlers/platos.test.ts` | `cambiarFoto` con `image/gif` | 422 `ARCHIVO_INVALIDO` |
| | `cambiarFoto` con 5 242 881 bytes | 422 `ARCHIVO_INVALIDO` |
| | `cambiarFoto` con `image/webp` de 200 000 bytes | `procesando`; con el reloj +2 s → `lista` con `fotoUrl` |
| | `quitarFoto` | `sin_foto`, `fotoUrl: null` |
| `mock-server/tests/handlers/pagos.test.ts` | Pendientes | `metodo` `{ id: "yape", nombre: "Yape" }` |
| `mock-server/tests/handlers/entregas.test.ts` | Mis entregas del repartidor con el pedido sin teléfono | `cliente.telefono: null` |

### 11.2 · Fase 2 · Dominio, aplicación y componentes

| Prueba | Caso | Esperado |
|---|---|---|
| `platos/tests/dominio/plato.test.ts` | `esquemaArchivoFoto` con `image/png` de 1 byte, de 5 242 880 y de 5 242 881 bytes; `image/gif` | válido, válido, "La foto pesa más de 5 MB.", "Sube una imagen PNG, JPG o WebP." |
| `platos/tests/aplicacion/casos-de-uso-platos.test.ts` | `cambiarFotoPlato` con archivo inválido | `ErrorValidacion` con `campos.foto`; el fake no recibe la llamada |
| | `quitarFotoPlato` | el fake devuelve `sin_foto` |
| `platos/tests/componentes/pantalla-platos.test.tsx` | Elegir un `.gif` (`userEvent.setup({ applyAccept: false })`) | mensaje de error y ninguna subida |
| | Elegir un PNG y guardar un plato nuevo | el fake recibe `crear` y después `cambiarFoto` con el id creado |
| | El fake falla en `cambiarFoto` | aviso "Se guardó el plato, pero no se pudo subir la foto: …" |
| | Plato `procesando` | "Procesando foto…" y la lista vuelve a pedir cada 3 s (temporizadores falsos); tras 20 intentos muestra "La foto tarda más de lo normal…" |
| | Miniatura con foto | `img` con `src` relativo; sin foto, ícono |
| | `URL.createObjectURL` y `revokeObjectURL` con `vi.fn()` | se revoca al cambiar de archivo y al cerrar |
| `configuracion/tests/dominio/configuracion.test.ts` | `aDatosMetodo("transferencia", { numero, titular, banco, cuenta, cci, razonSocial })` | solo `banco`, `cuenta`, `cci` y `razonSocial` |
| | `esquemaFeriadosDe(2026)` con `2027-01-01` | "La fecha no es del año 2026." |
| `configuracion/tests/componentes/pantalla-configuracion.test.tsx` | Apagar "Ofrecer entrega inmediata" | el `select` queda deshabilitado y el `PUT` envía `inmediataActiva: false` con el mismo `entregaInmediataMin` |
| | Cambiar un método a "Transferencia" | aparecen Banco, Número de cuenta, CCI y Razón social; desaparecen Número y Titular |
| | Punto activo sin latitud | error bajo Latitud y ninguna llamada |
| | 409 del fake al quitar una zona | `BloqueAviso` con el mensaje del servidor y la fila de nuevo en la lista |
| | Error del servidor en `zonas.1.limites` | error bajo el grupo "Área de reparto" de la segunda zona |
| | Proveedor con `ruc: "[RUC]"` | campo RUC con "El RUC tiene 11 dígitos." al cargar |
| | Feriados: cambiar de 2026 a 2027 | nueva consulta con `anio=2027` y "No hay feriados para 2027." |
| | 375, 768, 1280 y 1536 px (`simularAncho` / `visibleEnAncho`) | sin desborde y con la distribución de §5.2 |
| `pedidos/tests/componentes/pantallas-pedidos.test.tsx` | Detalle con teléfono | enlace `tel:+51987000001` con texto "+51 987 000 001" |
| | Detalle con `telefono: null` | "Sin teléfono" y ningún enlace `tel:` |
| | Método | muestra "Transferencia bancaria" (de `metodo.nombre`) |
| `entregas/tests/componentes/pantallas-entregas.test.tsx` | Entrega sin teléfono | sin botón "Llamar"; "Sin teléfono" |
| `clientes/tests/componentes/pantallas-clientes.test.tsx` | Cliente sin plan | "Sin plan" y "—" en IMC, talla, peso y comidas |
| `shared/tests/utils/phone.test.ts` | `formatearTelefono("+51987000001")`, `enlaceTelefono("abc")` | `"+51 987 000 001"`, `null` |

### 11.3 · Fases 3–5 · Cliente HTTP, sesión y seguridad

| Prueba | Caso | Esperado |
|---|---|---|
| `shared/tests/infraestructura/cliente-http.test.ts` | `urlBase "/api/v1"`, ruta `/admin/platos` | `fetch` recibe `"/api/v1/admin/platos"` |
| | `POST` con `leerTokenCsrf = () => "abc.firma"` | cabecera `X-CSRF-Token: abc.firma`; `GET` sin esa cabecera |
| | `leerTokenCsrf` → `null` y una respuesta previa con `X-CSRF-Token: t1` | el siguiente `PUT` envía `t1` |
| | Dos `GET` en paralelo reciben 401 `TOKEN_VENCIDO`; el refresh responde 204 | exactamente 1 `POST /api/v1/auth/refresh` y 5 llamadas a `fetch` en total (2 + 1 + 2); las dos promesas se resuelven |
| | Refresh 401 | las dos fallan con `estado 401, codigo "NO_AUTENTICADO"`; no hay reintentos |
| | Reintento que vuelve a dar `TOKEN_VENCIDO` | se propaga sin un segundo refresh |
| | `sinRefresco: true` con `TOKEN_VENCIDO` | sin refresh |
| | `cuerpo` `FormData` | sin `Content-Type` y `body` es el mismo `FormData` |
| | `POST` con 503 | 1 sola llamada (sin reintento) |
| | `GET` con 429 | 1 sola llamada |
| | `tiempoLimiteMs: 30_000` | el `AbortSignal` corta a los 30 s (temporizadores falsos) |
| `shared/tests/infraestructura/token-csrf.test.ts` | `"a=1; csrf_token=abc.def%3D; b=2"` | `"abc.def="` |
| | Sin la cookie / valor mal codificado `%E0%A4%A` | `null` / `null` |
| `shared/tests/infraestructura/endpoint.test.ts` | `construirRuta("/admin/platos/{id}", { id: "a b" }, { pagina: 2, q: undefined })` | `"/admin/platos/a%20b?pagina=2"` |
| | Plantilla con `{id}` sin parámetro | lanza `Error` |
| `shared/tests/infraestructura/con-errores-de-dominio.test.ts` | 429 con `campos.reintentarEn` | `ErrorLimiteFrecuencia` con esa fecha y `codigo "DEMASIADOS_INTENTOS"` |
| | 403 `CSRF_INVALIDO` | `ErrorSeguridad` |
| | 503 `SERVICIO_NO_DISPONIBLE` y 504 `TIEMPO_AGOTADO` | `ErrorServicioNoDisponible` |
| | 422 `ARCHIVO_INVALIDO` | `ErrorValidacion` con `codigo "ARCHIVO_INVALIDO"` |
| `shared/tests/config/env.test.ts` | `NEXT_PUBLIC_URL_API` vacía | `"/api/v1"` |
| | `NEXT_PUBLIC_URL_API="https://api.ambrosia.pe"` | error |
| | `NEXT_PUBLIC_URL_METRICAS="/api/v1/metricas-web"` | válido |
| `shared/tests/config/env-servidor.test.ts` | `URL_BACKEND` `http://localhost:4000/`, `https://api.ambrosia.pe`, `http://10.0.0.5:4000` | `http://localhost:4000`, válido, error |
| | Sin `URL_BACKEND` y `usarMocks=false` | error "URL_BACKEND es obligatoria…" |
| `shared/tests/config/content-security-policy.test.ts` | Producción con nonce `n1` | contiene `'nonce-n1'` y `'strict-dynamic'`, sin `'unsafe-eval'` ni `'unsafe-inline'` en `script-src`, `connect-src 'self'` y `upgrade-insecure-requests` |
| | Desarrollo | `'unsafe-eval'` y `ws:` |
| | `urlCdn: "https://cdn.ambrosia.pe/x"` | `https://cdn.ambrosia.pe` en `style-src`, `img-src` y `font-src` |
| `src/tests/proxy.test.ts` (con `USAR_MOCKS` falso, `vi.mock("@/shared/config/flags")`) | `GET /pedidos?estado=en_cocina` sin cookies | 307 a `/ingresar?volver=%2Fpedidos%3Festado%3Den_cocina` |
| | `GET /` sin cookies | 307 a `/ingresar` sin `volver` |
| | `GET /pedidos` con `__Host-rt` | `next` con `Content-Security-Policy` en la respuesta y `x-nonce` en la petición |
| | `GET /ingresar` con cookie | sin redirección |
| | Dos peticiones | nonces distintos |
| `shared/tests/infraestructura/reportador-beacon.test.ts` | Reportar `{ nombre: "LCP", valor: 1200, id: "x", calificacion: "good", ruta: "/a".repeat(300) }` | `Blob` de tipo `text/plain;charset=UTF-8`, URL `/api/v1/metricas-web`, `ruta` de 512 caracteres |
| | `valor: -1` | no se envía |
| `shared/tests/providers/query-client.test.ts` | Mutación con `ErrorLimiteFrecuencia` sin fecha | aviso "Demasiadas solicitudes. Espera un momento y vuelve a intentar." |
| | `ErrorSeguridad` | aviso "Por seguridad, recarga la página e intenta de nuevo." |
| `autenticacion/tests/infraestructura/proveedor-sesion-http.test.ts` | `obtenerSesion` con 401 `NO_AUTENTICADO` | `null` |
| | `iniciarSesion` con 429 sin `reintentarEn` | `ErrorIngreso("bloqueado", null)` |
| | `cerrarSesion` con 403 `CSRF_INVALIDO` | se resuelve sin error |
| `autenticacion/tests/componentes/guardas.test.tsx` | Store vacío y servidor con sesión | `PantallaCargando` y después los hijos; el store queda guardado |
| | Store con sesión y servidor `null` | `DELETE /admin/sesion`, store limpio y `replace("/ingresar?volver=/pagos")` |
| | Servidor devuelve otro rol | el store se actualiza al rol nuevo |
| `platos/tests/infraestructura/repositorio-platos-http.test.ts` | `cambiarFoto` | `PUT /api/v1/admin/platos/<id>/foto`, `FormData` con un solo campo `foto` de nombre `foto.webp` |

### 11.4 · Recorrido manual con el backend local

Backend en `http://localhost:4000` con la semilla demo, web del cliente en `http://localhost:3004` y admin en `http://127.0.0.1:3005` con `NEXT_PUBLIC_USAR_MOCKS=false`.

1. Abrir `http://127.0.0.1:3005/pedidos` sin cookies → redirige a `/ingresar?volver=%2Fpedidos`.
2. Ingresar con `administrador@ambrosia.com` / `Ambrosia-Demo-2026` → vuelve a `/pedidos`. En DevTools → Application → Cookies de `http://127.0.0.1:3005` están `__Host-at`, `__Host-rt` (`HttpOnly`) y `csrf_token`. En `http://localhost:3004` no aparece ninguna de ellas.
3. Network: todas las peticiones van a `127.0.0.1:3005/api/v1/...`; las mutaciones llevan `X-CSRF-Token`.
4. Borrar solo `__Host-at` y recargar `/pagos` → una petición recibe 401 `TOKEN_VENCIDO`, sigue 1 `POST /api/v1/auth/refresh` con 204 y la pantalla carga.
5. Platos → editar "Seco de pollo" → subir un JPG de 3 MB → la tabla muestra "Procesando foto" y en segundos la miniatura. Un archivo `.gif` renombrado a `.jpg` pasa la validación del cliente, pero el backend responde 422 "Sube una imagen PNG, JPG o WebP de hasta 5 MB." y la web lo muestra.
6. Menú del día: la miniatura del plato aparece en su sección.
7. Configuración: guardar cada bloque, incluidos Proveedor y Feriados 2027. Comprobar en la web del cliente que `GET /config/entrega` refleja `inmediata` y la zona.
8. Pagos: abrir una captura → `<img src="/api/v1/archivos/...?exp=…&firma=…">` visible y sin errores de CSP en consola. Esperar 5 minutos y volver a abrir: pide otra URL.
9. Pedidos → detalle de un pedido → teléfono `+51 …` con enlace `tel:`.
10. Ingresar como `repartidor1@ambrosia.com` → Mis entregas muestra "Llamar" solo en pedidos en camino con teléfono.
11. Ingresar como `cocinero@ambrosia.com` y abrir `/pagos` → redirige a `/cocina`; `GET /api/v1/admin/pagos/pendientes` a mano en la consola → 403.
12. Enviar 6 veces seguidas una contraseña incorrecta → en el 5.º intento aparece el bloqueo con la hora.
13. Cerrar sesión → cookies borradas y `/dashboard` redirige a `/ingresar`.
14. Consola sin violaciones de CSP en todas las pantallas. Cabecera `Content-Security-Policy` con un `nonce` distinto en cada recarga.
15. Métricas: navegar varias pantallas; en Network hay `POST /api/v1/metricas-web` (tipo `ping`) con 204.
16. Medir con DevTools (Fast 4G, CPU ×4) el TTFB de `/dashboard` antes y después de `await connection()`; anotar los dos valores en el PR. Si crece más de 150 ms, se revisa (§13.2, P5).
17. Subida de 5 MB exactos a través del rewrite: responde 200 (el límite del proxy de Next no la corta).
18. Repetir los pasos 1–3 a 375, 768, 1280 y 1536 px en Configuración, Platos y Mis entregas.

## 12 · Criterios de aceptación

1. `pnpm verificar` en verde con `NEXT_PUBLIC_USAR_MOCKS=true` al cerrar cada una de las Fases 1–5, y sin la variable al cerrar la Fase 6.
2. `pnpm vitest run --maxWorkers=2 --coverage` con ≥ 90 % en `dominio/`, `aplicacion/`, `src/api/`, `shared/utils/`, `shared/config/` y `shared/infraestructura/http/`.
3. Los contratos de `src/api/` coinciden campo por campo con §4. `METODOS_PAGO` ya no existe en el proyecto.
4. Los ids `12:00-12:30` y `jose-leonardo-ortiz` se aceptan en configuración; `inmediata` se rechaza como id de franja de entrada.
5. Un plato acepta macros `1.1` y `33.3/33.3/33.4`.
6. Desde `/platos` se sube, cambia y quita la foto de un plato. El cliente rechaza otro tipo de archivo y más de 5 MB sin enviar nada. El estado "procesando" se ve en el formulario, la tabla y el menú del día, y la miniatura aparece en la tabla y en el menú del día.
7. `/configuracion` edita y guarda: zona con distrito, provincia y caja; punto de recojo con latitud y longitud; método por tipo con sus datos; interruptor Inmediata; porción de bebida; Proveedor; Feriados por año. Cada error del servidor se pinta en su campo.
8. El teléfono aparece en el detalle del pedido y en Mis entregas (repartidor, en camino), y en ninguna otra pantalla. Con `null` se ve "Sin teléfono" sin enlace.
9. El método de pago se muestra con `metodo.nombre` en Pagos, Pedidos y el detalle.
10. Con el backend local se cumple el recorrido de §11.4, pasos 1–18.
11. Todas las peticiones del navegador van al mismo origen (`/api/v1`); no hay `localhost:4000` en Network.
12. Dos peticiones concurrentes con `TOKEN_VENCIDO` producen un solo `POST /auth/refresh`.
13. Las mutaciones llevan `X-CSRF-Token`; un `POST` sin la cookie `csrf_token` muestra el aviso de seguridad.
14. Un 429 muestra el aviso con la hora cuando el servidor la envía.
15. `src/proxy.ts` redirige sin cookie a `/ingresar?volver=…` y no redirige `/ingresar`.
16. La CSP de producción no tiene `'unsafe-inline'` en `script-src` ni orígenes externos en `connect-src`. La consola no muestra violaciones.
17. Las métricas llegan a `POST /api/v1/metricas-web` como `text/plain;charset=UTF-8` y el backend responde 204.
18. No queda `src/mock-server/`, ni `infraestructura/mocks/`, ni `flags.ts`, ni `simulated-delay.ts`, ni las variables `NEXT_PUBLIC_USAR_MOCKS`, `NEXT_PUBLIC_RETRASO_MOCK_MS` y `NEXT_PUBLIC_ESCENARIO_MOCK`.
19. Las búsquedas de §9.4 en `.next/static` no encuentran el mock, y el analizador no muestra módulos de `src/mock-server`.
20. `grep -rn "// TODO" src next.config.ts` devuelve 0 líneas.
21. `CLAUDE.md`, `CEREBRO.md` y `README.md` del admin tienen los textos de §9.5 y §9.6, y no mencionan `specs-backend/admin` ni `specs-backend/frontend`.
22. Sin comentarios en el código, sin colores fuera de `src/styles/tokens/`, sin textos fuera de `*.textos.ts`, sin dependencias nuevas y `pnpm audit` sin vulnerabilidades altas.

## 13 · Orden de commits, supuestos y pendientes

### 13.1 · Decisiones de esta spec

| # | Decisión |
|---|---|
| D1 | Las URLs de fotos y capturas se normalizan a rutas relativas del mismo origen (`aRutaMismoOrigen`); solo se acepta una URL absoluta si su ruta empieza con `/api/v1/archivos/` |
| D2 | Fotos y capturas con `<img>` y no con `next/image` |
| D3 | El cliente HTTP no reintenta ante 403 `CSRF_INVALIDO`; muestra un aviso para recargar |
| D4 | `proxy.ts` nunca redirige `/ingresar`; al detectar "sin sesión", la web llama a `DELETE /admin/sesion` para borrar cookies viejas y evitar bucles |
| D5 | No se agrega `RepositorioPedidos.cambiarEstado` (no hay pantalla) |
| D6 | Feriados como bloque dentro de `/configuracion`, con selector de año (no una pantalla aparte, como sugería spec-07 §10.1) |
| D7 | Zona nueva con la caja de Chiclayo y provincia "Chiclayo" por defecto |
| D8 | Foto: primero se guarda el plato y después se sube la foto. Si la subida falla, el plato queda guardado y se avisa |
| D9 | Sondeo de la foto `procesando` cada 3 s durante 1 minuto como máximo |
| D10 | Nombre de archivo de la foto reemplazado por `foto.<ext>` (minimización) y `ruta` de métricas sin `search` |
| D11 | Las pruebas de componentes pasan a fakes antes de borrar el mock; el recorrido completo pasa a la suite opcional `test:contrato` |
| D12 | `pnpm dev` escucha solo en `127.0.0.1` (R2) |

### 13.2 · Supuestos y pendientes

| # | Tipo | Detalle |
|---|---|---|
| P1 | Supuesto | El backend acepta como `X-CSRF-Token` el valor completo de la cookie firmada `csrf_token` (`valor.firma`), igual que lo que envía en su propia cabecera `X-CSRF-Token` (spec-04 §6.2) |
| P2 | Supuesto | Next reenvía `Origin`, `Cookie` y `Set-Cookie` sin cambios por el rewrite y agrega `X-Forwarded-For`; se comprueba en §11.4, pasos 2–4 |
| P3 | Supuesto | `URL_BACKEND` es https, salvo `localhost`/`127.0.0.1`. Si en producción el backend está en una red privada por http, hace falta una decisión del dueño (variable para permitirlo de forma explícita) |
| P4 | Supuesto | Con el backend real, `/admin/repartidores` pertenece a spec-06 (R20) y responde `RepartidorDto[]` sin paginar |
| P5 | Pendiente | Costo de renderizar todo por petición (`await connection()`) para usar el nonce: se mide en §11.4, paso 16 |
| P6 | Pendiente | Mapa para dibujar zonas y marcar puntos de recojo (fuera de alcance; requeriría aprobar una dependencia) |
| P7 | Pendiente | Precios y zonas reales (P4 del cerebro del admin) y datos reales del proveedor (`[RUC]`) los carga el dueño desde la pantalla nueva |
| P8 | Pendiente | Pantalla «Reclamaciones» del admin (solo administrador) sobre `GET /admin/reclamaciones`, `GET /admin/reclamaciones/{id}` y `POST /admin/reclamaciones/{id}/respuesta` (SPEC 17 §6.4). El backend ya los ofrece; la pantalla va en una spec propia de `ambrosia-admin` |

### 13.3 · Inconsistencias encontradas en las specs del backend

| # | Dónde | Qué | Cómo se resuelve aquí |
|---|---|---|---|
| I1 | spec-01 §9 (`ARCHIVOS_URL_PUBLICA=http://localhost:4000/api/v1/archivos`), spec-19 D10 (el cliente usa la URL absoluta con `/_next/image`) | El backend devuelve URLs absolutas; con R1 una URL absoluta al backend rompe `img-src 'self'` en el admin | El backend no cambia. El admin normaliza a ruta relativa (D1); el cliente sigue con la URL absoluta (SPEC 19). spec-14 §10 ya apunta a D1 |
| I2–I6 | spec-14, spec-09, spec-02, spec-18, spec-04 | Diferencias de `metodo.id`, teléfono en la ficha, límites de `/metricas-web`, `sendBeacon` a otro origen y `cuenta.cambiarContrasena` | Ya corregidas en las specs 01–18 durante la revisión de coherencia; no queda nada por resolver aquí |
| I7 | spec-07 §10.1 | Pide una "pantalla de feriados" | Va como bloque de `/configuracion` (D6) |
| I8 | `CEREBRO.md` admin §8 "Fase backend" | Pide el origen del backend en `connect-src` e `img-src` | Con R1 no hace falta; se actualiza el cerebro (§9.6) |
| I9 | Pedido de la tarea ("15 módulos") | El admin tiene 14 módulos con infraestructura, 16 puertos y el reportador de métricas | Se cubren los 17 adaptadores (§7.2) |
| I10 | spec-07 §4.2 | Agrega "Debe haber al menos un punto de recojo activo", que el admin no validaba | Se agrega al contrato, al dominio y al mock (§4.4) |
| I11 | Mock actual | Contraseña demo `12345`; el backend usa `Ambrosia-Demo-2026` | El mock se queda con `12345` hasta borrarse; `README.md` documenta las dos durante la transición |

### 13.4 · Orden de commits sugerido

Un commit por paso, cada uno con `pnpm verificar` en verde (ningún commit sin pedido del dueño, `CEREBRO.md` §12 decisión 7):

1. `feat(api): contratos ampliados y códigos de error para el backend` (Fase 1: §4.1–§4.11 + mock §4.12 + adaptaciones mínimas de mapeadores y dominios para compilar)
2. `feat(platos): foto del plato con vista previa y miniaturas` (§5.1)
3. `feat(configuracion): zonas geográficas, coordenadas, métodos por tipo, inmediata, bebida, proveedor y feriados` (§5.2)
4. `feat(pedidos,pagos,entregas,clientes): método { id, nombre }, teléfono anulable y clientes sin plan` (§5.3–§5.6)
5. `feat(http): cliente HTTP con CSRF, refresco único y multipart; /api/v1 por rewrites` (Fase 3)
6. `feat(infraestructura): adaptadores http de sesión, cuenta, usuarios, configuración, platos y menú` (Fase 4, primera mitad, con pruebas de contrato)
7. `feat(infraestructura): adaptadores http de pagos, pedidos, cocina, producción, entregas, seguimiento, dashboard y clientes` (Fase 4, segunda mitad)
8. `feat(autenticacion): sesión por cookie, proxy.ts, CSP con nonce, avisos 429/403 y métricas` (Fase 5)
9. `test: pruebas de componentes con fakes y de adaptadores http sin mock` (§9.1–§9.2)
10. `chore: corte al backend real y borrado del servidor mock` (§9.3–§9.4)
11. `docs: CLAUDE.md, CEREBRO.md y README.md tras la SPEC 20` (§9.5–§9.6)
