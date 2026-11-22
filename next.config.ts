import type { NextConfig } from "next";

const esDesarrollo = process.env.NODE_ENV !== "production";
const urlApi = process.env.NEXT_PUBLIC_URL_API?.trim();

function origenApi(): string | null {
  if (!urlApi) return null;
  try {
    return new URL(urlApi).origin;
  } catch {
    return null;
  }
}

// TODO: CSP con nonce por petición y proxy.ts cuando llegue el backend real (SPEC 20).
function politicaContenido(): string {
  const conexiones = ["'self'", origenApi(), esDesarrollo ? "ws:" : null].filter(Boolean);
  const directivas = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ["192.168.101.12"],
  async headers() {
    return [{ source: "/:path*", headers: cabecerasSeguridad }];
  },
};

export default nextConfig;
