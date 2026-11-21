import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { avisarNoAutenticado } from "../infraestructura/auth-events";
import { ErrorNoAutenticado } from "../infraestructura/errors";

function revisarError(error: unknown): void {
  if (error instanceof ErrorNoAutenticado) avisarNoAutenticado();
}

export function crearClienteConsultas(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: revisarError }),
    mutationCache: new MutationCache({ onError: revisarError }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: (intentos, error) => !(error instanceof ErrorNoAutenticado) && intentos < 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}
