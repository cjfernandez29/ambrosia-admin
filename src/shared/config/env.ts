import { z } from "zod";

export const NOMBRES_ESCENARIO_MOCK = ["demo"] as const;

export type NombreEscenarioMock = (typeof NOMBRES_ESCENARIO_MOCK)[number];

export const esquemaNombreEscenarioMock = z.enum(NOMBRES_ESCENARIO_MOCK);

const textoOpcional = z
  .string()
  .optional()
  .transform((valor) => (valor?.trim() ? valor.trim() : undefined));

const esquemaBooleanoTexto = z
  .enum(["true", "false"])
  .default("true")
  .transform((valor) => valor === "true");

const esquemaUrlApi = z
  .url()
  .refine(
    (url) =>
      url.startsWith("https://") || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url),
    { message: "NEXT_PUBLIC_URL_API debe usar https (o http://localhost en desarrollo)" },
  );

const esquemaUrlHttps = (variable: string) =>
  z.url().refine((url) => url.startsWith("https://"), { message: `${variable} debe usar https` });

const esquemaEnv = z
  .object({
    NEXT_PUBLIC_USAR_MOCKS: esquemaBooleanoTexto,
    NEXT_PUBLIC_RETRASO_MOCK_MS: z.coerce.number().int().min(0).max(5000).default(300),
    NEXT_PUBLIC_URL_API: textoOpcional.pipe(esquemaUrlApi.optional()),
    NEXT_PUBLIC_ESCENARIO_MOCK: textoOpcional.pipe(esquemaNombreEscenarioMock.default("demo")),
    NEXT_PUBLIC_URL_METRICAS: textoOpcional.pipe(
      esquemaUrlHttps("NEXT_PUBLIC_URL_METRICAS").optional(),
    ),
    URL_CDN: textoOpcional.pipe(esquemaUrlHttps("URL_CDN").optional()),
  })
  .refine((datos) => datos.NEXT_PUBLIC_USAR_MOCKS || datos.NEXT_PUBLIC_URL_API !== undefined, {
    message: "NEXT_PUBLIC_URL_API es obligatoria cuando NEXT_PUBLIC_USAR_MOCKS=false",
    path: ["NEXT_PUBLIC_URL_API"],
  });

export interface Env {
  usarMocks: boolean;
  retrasoMockMs: number;
  urlApi?: string;
  escenarioMock: NombreEscenarioMock;
  urlMetricas?: string;
  urlCdn?: string;
}

type FuenteEnv = Partial<Record<keyof z.input<typeof esquemaEnv>, string | undefined>>;

export function validarEnv(fuente: FuenteEnv): Env {
  const resultado = esquemaEnv.safeParse(fuente);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((problema) => problema.message).join("; ");
    throw new Error(`Configuración inválida: ${detalle}`);
  }
  const datos = resultado.data;
  return Object.freeze({
    usarMocks: datos.NEXT_PUBLIC_USAR_MOCKS,
    retrasoMockMs: datos.NEXT_PUBLIC_RETRASO_MOCK_MS,
    urlApi: datos.NEXT_PUBLIC_URL_API,
    escenarioMock: datos.NEXT_PUBLIC_ESCENARIO_MOCK,
    urlMetricas: datos.NEXT_PUBLIC_URL_METRICAS,
    urlCdn: datos.URL_CDN,
  });
}

export const env: Env = validarEnv({
  NEXT_PUBLIC_USAR_MOCKS: process.env.NEXT_PUBLIC_USAR_MOCKS,
  NEXT_PUBLIC_RETRASO_MOCK_MS: process.env.NEXT_PUBLIC_RETRASO_MOCK_MS,
  NEXT_PUBLIC_URL_API: process.env.NEXT_PUBLIC_URL_API,
  NEXT_PUBLIC_ESCENARIO_MOCK: process.env.NEXT_PUBLIC_ESCENARIO_MOCK,
  NEXT_PUBLIC_URL_METRICAS: process.env.NEXT_PUBLIC_URL_METRICAS,
  URL_CDN: process.env.URL_CDN,
});
