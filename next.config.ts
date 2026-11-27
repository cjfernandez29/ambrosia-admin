import analizadorPaquetes from "@next/bundle-analyzer";
import type { NextConfig } from "next";
import { env } from "./src/shared/config/env";

const esDesarrollo = process.env.NODE_ENV !== "production";

function origenDe(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

const origenCdn = origenDe(env.urlCdn);

function fuentes(...extra: (string | null)[]): string {
  return ["'self'", origenCdn, ...extra].filter(Boolean).join(" ");
}

// TODO: CSP con nonce por petición y proxy.ts cuando llegue el backend real (SPEC 20).
function politicaContenido(): string {
  const conexiones = [
    "'self'",
    origenDe(env.urlApi),
    origenDe(env.urlMetricas),
    esDesarrollo ? "ws:" : null,
  ].filter(Boolean);
  const directivas = [
    "default-src 'self'",
    `script-src ${fuentes("'unsafe-inline'", esDesarrollo ? "'unsafe-eval'" : null)}`,
    `style-src ${fuentes("'unsafe-inline'")}`,
    `img-src ${fuentes("data:", "blob:")}`,
    `font-src ${fuentes()}`,
    `connect-src ${conexiones.join(" ")}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ];
  return directivas.join("; ");
}

const cabecerasSeguridad = [
  { key: "Content-Security-Policy", value: politicaContenido() },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "geolocation=(), camera=(), microphone=(), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  ...(esDesarrollo
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]),
];

const UN_DIA_S = 86_400;

const cacheImagenes = {
  key: "Cache-Control",
  value: `public, max-age=${UN_DIA_S}, stale-while-revalidate=${UN_DIA_S * 7}`,
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  reactCompiler: true,
  allowedDevOrigins: ["192.168.101.12"],
  assetPrefix: env.urlCdn,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: UN_DIA_S * 30,
  },
  async headers() {
    return [
      { source: "/:path*", headers: cabecerasSeguridad },
      { source: "/images/:path*", headers: [cacheImagenes] },
    ];
  },
};

const conAnalizador = analizadorPaquetes({
  enabled: process.env.ANALIZAR === "true" || process.env.npm_lifecycle_event === "analizar",
});

export default conAnalizador(nextConfig);
