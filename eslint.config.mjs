import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const MODULOS = [
  "autenticacion",
  "navegacion",
  "dashboard",
  "pedidos",
  "pagos",
  "menu-del-dia",
  "platos",
  "clientes",
  "suscripciones",
  "usuarios",
  "mi-perfil",
  "configuracion",
  "cocina",
  "produccion",
  "entregas",
  "seguimiento-entregas",
];

const CAPAS = ["dominio", "aplicacion", "infraestructura", "componentes"];

const prohibido = (regex, message) => ({ regex, message });

const sinTests = prohibido(
  "(^|/)tests(/|$)",
  "El código de la app no importa nada de tests/ (solo las pruebas lo usan).",
);

const soloBarrilDeOtrosModulos = (modulo) =>
  prohibido(
    `^@/modulos/(?!${modulo}/)[^/]+/.+`,
    "Importa otro módulo solo por su barril: '@/modulos/<modulo>'.",
  );

const sinApiNiMockServer = prohibido(
  "^@/(api|mock-server)(/|$)",
  "Solo infraestructura/ habla con @/api, y @/mock-server solo se importa desde infraestructura/mocks/.",
);

const sinMockServer = prohibido(
  "^@/mock-server(/|$)",
  "@/mock-server solo se importa desde infraestructura/mocks/.",
);

const reglasPorCapa = {
  dominio: [
    prohibido(
      "^(react|react-dom|next|lucide-react|zustand)(/|$)",
      "dominio/ es TypeScript puro: sin React, Next ni Zustand.",
    ),
    prohibido("^@(mui|emotion|tanstack)(/|$)", "dominio/ es TypeScript puro: sin MUI ni TanStack."),
    prohibido(
      "(^|/)(aplicacion|infraestructura|componentes)(/|$)",
      "dominio/ no depende de otras capas.",
    ),
    prohibido("^@/styles(/|$)", "dominio/ no conoce los estilos."),
    prohibido(
      "^@/shared/(?!utils(/|$))",
      "dominio/ solo usa las funciones puras de @/shared/utils.",
    ),
    sinApiNiMockServer,
  ],
  aplicacion: [
    prohibido(
      "^(react|react-dom|next|lucide-react|zustand)(/|$)",
      "aplicacion/ no usa React, Next ni Zustand.",
    ),
    prohibido("^@(mui|emotion|tanstack)(/|$)", "aplicacion/ no usa MUI ni TanStack."),
    prohibido(
      "(^|/)(infraestructura|componentes)(/|$)",
      "aplicacion/ recibe puertos por parámetro: nunca importa adaptadores ni componentes.",
    ),
    prohibido("^@/styles(/|$)", "aplicacion/ no conoce los estilos."),
    sinApiNiMockServer,
  ],
  infraestructura: [
    prohibido(
      "^(next|lucide-react)(/|$)",
      "infraestructura/ no usa Next ni íconos: solo adaptadores.",
    ),
    prohibido("^@(mui|emotion)(/|$)", "infraestructura/ no usa MUI."),
    prohibido("(^|/)componentes(/|$)", "infraestructura/ no importa componentes."),
    prohibido("^@/styles(/|$)", "infraestructura/ no conoce los estilos."),
  ],
  componentes: [sinApiNiMockServer],
};

const restringir = (patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

function fronterasDeModulos() {
  const configs = [];
  for (const modulo of MODULOS) {
    const base = [sinTests, soloBarrilDeOtrosModulos(modulo)];

    configs.push({
      files: [`src/modulos/${modulo}/*.{ts,tsx}`],
      rules: restringir([...base, sinApiNiMockServer]),
    });

    for (const capa of CAPAS) {
      configs.push({
        files: [`src/modulos/${modulo}/${capa}/**/*.{ts,tsx}`],
        rules: restringir([
          ...base,
          ...reglasPorCapa[capa],
          ...(capa === "infraestructura" ? [sinMockServer] : []),
        ]),
      });
    }

    configs.push({
      files: [`src/modulos/${modulo}/infraestructura/mocks/**/*.{ts,tsx}`],
      rules: restringir([...base, ...reglasPorCapa.infraestructura]),
    });

    configs.push({
      files: [`src/modulos/${modulo}/tests/**/*.{ts,tsx}`],
      rules: restringir([soloBarrilDeOtrosModulos(modulo)]),
    });
  }
  return configs;
}

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      "react/no-danger": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/tests/**"],
    rules: restringir([sinTests]),
  },
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: restringir([
      sinTests,
      prohibido("^@/modulos/[^/]+/.+", "Las rutas importan los módulos solo por su barril."),
      sinApiNiMockServer,
    ]),
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    ignores: ["src/shared/tests/**"],
    rules: restringir([
      sinTests,
      prohibido("^@/modulos(/|$)", "shared/ no conoce el negocio: no importa módulos."),
      sinApiNiMockServer,
    ]),
  },
  {
    files: ["src/styles/**/*.{ts,tsx}"],
    ignores: ["src/styles/tests/**"],
    rules: restringir([
      sinTests,
      prohibido("^@/(modulos|shared)(/|$)", "styles/ solo depende de MUI y de sus tokens."),
      sinApiNiMockServer,
    ]),
  },
  {
    files: ["src/api/**/*.{ts,tsx}"],
    ignores: ["src/api/tests/**"],
    rules: restringir([
      sinTests,
      prohibido(
        "^(?!zod$)(?!\\.{1,2}/).*",
        "src/api/ es el contrato con el backend: solo importa zod.",
      ),
    ]),
  },
  {
    files: ["src/mock-server/**/*.{ts,tsx}"],
    ignores: ["src/mock-server/tests/**"],
    rules: restringir([
      sinTests,
      prohibido(
        "^@/(modulos|styles)(/|$)",
        "El servidor mock no conoce los módulos ni los estilos.",
      ),
      prohibido(
        "^(react|react-dom|next|lucide-react|zustand)(/|$)",
        "El servidor mock es TypeScript puro: sin React, Next ni Zustand.",
      ),
      prohibido("^@(mui|emotion|tanstack)(/|$)", "El servidor mock no usa MUI ni TanStack."),
    ]),
  },
  ...fronterasDeModulos(),
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "referencias/**",
  ]),
]);
