import { USAR_MOCKS } from "@/shared/config/flags";
import type { RepositorioCategoriasPlato } from "../dominio/repositorio-categorias-plato";
import { crearRepositorioCategoriasPlatoMock } from "./mocks/repositorio-categorias-plato-mock";

export function crearRepositorioCategoriasPlato(): RepositorioCategoriasPlato {
  // TODO: devolver crearRepositorioCategoriasPlatoHttp() (GET y POST /admin/categorias-plato, specs-backend/admin/BACKEND.md §5) cuando USAR_MOCKS sea false (SPEC 20).
  if (!USAR_MOCKS) throw new Error("No hay adaptador HTTP de categorías todavía.");
  return crearRepositorioCategoriasPlatoMock();
}
