"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { temaClaro } from "@/styles";
import { AvisoBreve } from "../componentes/aviso-breve";
import { MedirVitales } from "./medir-vitales";
import { crearClienteConsultas } from "./query-client";

export function ProveedoresApp({ children }: { children: ReactNode }) {
  const [clienteConsultas] = useState(crearClienteConsultas);

  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={temaClaro}>
        <CssBaseline />
        <QueryClientProvider client={clienteConsultas}>
          {children}
          <AvisoBreve />
          <MedirVitales />
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
