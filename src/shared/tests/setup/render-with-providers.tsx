import { ThemeProvider } from "@mui/material/styles";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { AvisoBreve } from "@/shared/componentes";
import { temaClaro } from "@/styles";

export function renderizarConProveedores(
  ui: ReactElement,
  opciones?: Omit<RenderOptions, "wrapper">,
) {
  const clienteConsultas = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  function Envoltorio({ children }: { children: ReactNode }) {
    return (
      <ThemeProvider theme={temaClaro}>
        <QueryClientProvider client={clienteConsultas}>
          {children}
          <AvisoBreve />
        </QueryClientProvider>
      </ThemeProvider>
    );
  }

  return {
    usuario: userEvent.setup(),
    clienteConsultas,
    ...render(ui, { wrapper: Envoltorio, ...opciones }),
  };
}
