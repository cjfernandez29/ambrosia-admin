import {
  crearErrorApi,
  esquemaConsultaClientesDto,
  esquemaConsultaPagina,
  esquemaId,
  type ClienteFichaDto,
  type ClienteResumenDto,
  type ComentarioClienteDto,
  type PaginaDto,
  type PedidoHistorialDto,
} from "@/api";
import { aFicha, aResumen } from "../calculos/cliente";
import { leerDb, type ClienteDb, type Db } from "../db";
import { exigirRol } from "../reglas/permisos";
import { normalizarTexto, paginar, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

function buscarCliente(db: Db, id: unknown): ClienteDb {
  const idValido = validarEntrada(esquemaId, id);
  const cliente = db.clientes.find((candidato) => candidato.id === idValido);
  if (!cliente) throw crearErrorApi("NO_ENCONTRADO", "El cliente no existe.");
  return cliente;
}

export const handlerClientes = {
  listar(entrada: unknown): PaginaDto<ClienteResumenDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaClientesDto, entrada ?? {});
    const texto = normalizarTexto(consulta.q ?? "");
    const filtrados = db.clientes
      .filter((cliente) => !texto || normalizarTexto(cliente.nombre).includes(texto))
      .sort((a, b) => b.registradoEn.localeCompare(a.registradoEn))
      .map(aResumen);
    return paginar(filtrados, consulta.pagina, consulta.tamano);
  },

  obtener(id: unknown): ClienteFichaDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return aFicha(buscarCliente(db, id));
  },

  historial(id: unknown, entrada: unknown): PaginaDto<PedidoHistorialDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const cliente = buscarCliente(db, id);
    const { pagina, tamano } = validarEntrada(esquemaConsultaPagina, entrada ?? {});
    const ordenado = [...cliente.historial].sort((a, b) => b.fecha.localeCompare(a.fecha));
    return paginar(ordenado, pagina, tamano);
  },

  comentarios(id: unknown, entrada: unknown): PaginaDto<ComentarioClienteDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const cliente = buscarCliente(db, id);
    const { pagina, tamano } = validarEntrada(esquemaConsultaPagina, entrada ?? {});
    const ordenado = [...cliente.comentarios].sort((a, b) => b.fecha.localeCompare(a.fecha));
    return paginar(ordenado, pagina, tamano);
  },
};
