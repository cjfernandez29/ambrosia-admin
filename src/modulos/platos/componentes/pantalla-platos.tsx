"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import { Pencil, Plus, Salad, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  BotonPrincipal,
  Buscador,
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  FiltrosChips,
  Icono,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { useAvisos, useValorDiferido } from "@/shared/hooks";
import { ErrorConflicto } from "@/shared/infraestructura/errors";
import { mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { etiquetaCantidad, type PlatoCatalogo } from "../dominio/plato";
import { FormularioPlato } from "./formulario-plato";
import { useCategoriasPlato } from "./hooks/use-categorias-plato";
import { useEliminarPlato } from "./hooks/use-eliminar-plato";
import { usePlatos } from "./hooks/use-platos";
import { textosPlatos } from "./platos.textos";

const POR_PAGINA = 10;
const textos = textosPlatos;

const TODAS = "todas";

type Ventana = { tipo: "crear" } | { tipo: "editar"; plato: PlatoCatalogo } | null;

export function PantallaPlatos() {
  const [categoria, setCategoria] = useState<string>(TODAS);
  const categorias = useCategoriasPlato();
  const opcionesCategoria = [
    { valor: TODAS, etiqueta: textos.todas },
    ...(categorias.data ?? []).map(({ id, nombre }) => ({ valor: id, etiqueta: nombre })),
  ];
  const nombreCategoria = (id: string) =>
    categorias.data?.find((opcion) => opcion.id === id)?.nombre ?? id;
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [ventana, setVentana] = useState<Ventana>(null);
  const [platoAEliminar, setPlatoAEliminar] = useState<PlatoCatalogo | null>(null);
  const eliminar = useEliminarPlato();
  const mostrar = useAvisos((estado) => estado.mostrar);

  function confirmarEliminar() {
    if (!platoAEliminar) return;
    eliminar.mutate(platoAEliminar, {
      onError: (error) =>
        mostrar(
          error instanceof ErrorConflicto
            ? textos.eliminar.enMenu
            : (mensajeDeError(error, textos.eliminar.error) ?? textos.eliminar.error),
        ),
      onSettled: () => setPlatoAEliminar(null),
    });
  }
  const q = useValorDiferido(busqueda.trim(), 250);
  const consulta = usePlatos({
    categoria: categoria === TODAS ? undefined : categoria,
    q: q || undefined,
    pagina,
    tamano: POR_PAGINA,
  });

  const columnas: ColumnaTabla<PlatoCatalogo>[] = [
    { id: "codigo", encabezado: textos.tabla.columnas.codigo, celda: (fila) => fila.codigo },
    {
      id: "nombre",
      encabezado: textos.tabla.columnas.nombre,
      celda: (fila) => fila.nombre,
      esencial: true,
    },
    {
      id: "cantidad",
      encabezado: textos.tabla.columnas.cantidad,
      celda: (fila) => etiquetaCantidad(fila),
    },
    { id: "kcal", encabezado: textos.tabla.columnas.kcal, celda: (fila) => fila.totales.kcal },
    {
      id: "proteina",
      encabezado: textos.tabla.columnas.proteina,
      celda: (fila) => textos.tabla.gramos(fila.totales.proteinaG),
    },
    {
      id: "carbohidratos",
      encabezado: textos.tabla.columnas.carbohidratos,
      celda: (fila) => textos.tabla.gramos(fila.totales.carbohidratosG),
    },
    {
      id: "grasa",
      encabezado: textos.tabla.columnas.grasa,
      celda: (fila) => textos.tabla.gramos(fila.totales.grasaG),
    },
    {
      id: "servicio",
      encabezado: textos.tabla.columnas.servicio,
      celda: (fila) => textos.servicio[fila.servicio],
    },
    {
      id: "categoria",
      encabezado: textos.tabla.columnas.categoria,
      celda: (fila) => nombreCategoria(fila.categoria),
    },
    {
      id: "precio",
      encabezado: textos.tabla.columnas.precio,
      celda: (fila) => formatearPrecio(fila.precioCentimos),
      alinear: "right",
      esencial: true,
    },
    {
      id: "acciones",
      encabezado: textos.tabla.columnas.acciones,
      alinear: "center",
      esencial: true,
      celda: (fila) => (
        <Box sx={{ display: "inline-flex", gap: 0.5 }}>
          <IconButton
            aria-label={textos.editarPlato(fila.nombre)}
            onClick={() => setVentana({ tipo: "editar", plato: fila })}
            sx={{ width: 44, height: 44 }}
          >
            <Icono icono={Pencil} />
          </IconButton>
          <IconButton
            aria-label={textos.eliminarPlato(fila.nombre)}
            onClick={() => setPlatoAEliminar(fila)}
            sx={{ width: 44, height: 44 }}
          >
            <Icono icono={Trash2} />
          </IconButton>
        </Box>
      ),
    },
  ];

  const pagina_ = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha
        titulo={textos.titulo}
        descripcion={textos.descripcion}
        accion={
          <BotonPrincipal icono={Plus} onClick={() => setVentana({ tipo: "crear" })}>
            {textos.crear}
          </BotonPrincipal>
        }
      />
      <Box
        sx={{
          display: "flex",
          gap: 1.5,
          mb: 2,
          flexDirection: { movil: "column", escritorio: "row" },
          alignItems: { movil: "stretch", escritorio: "center" },
          justifyContent: "space-between",
        }}
      >
        <FiltrosChips
          etiqueta={textos.filtroCategoria}
          opciones={opcionesCategoria}
          valor={categoria}
          onCambiar={(valor) => {
            setCategoria(valor);
            setPagina(1);
          }}
        />
        <Buscador
          etiqueta={textos.buscador.etiqueta}
          marcador={textos.buscador.marcador}
          valor={busqueda}
          onCambiar={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
        />
      </Box>
      {consulta.isPending ? (
        <Skeleton
          variant="rounded"
          height={420}
          aria-busy
          aria-label={textos.cargando}
          role="status"
        />
      ) : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {pagina_ && pagina_.total === 0 && !q && categoria === TODAS ? (
        <EstadoVacio icono={Salad} titulo={textos.tabla.vacio} />
      ) : null}
      {pagina_ && (pagina_.total > 0 || q || categoria !== TODAS) ? (
        <TablaPaginada
          titulo={textos.tabla.titulo}
          columnas={columnas}
          filas={pagina_.items}
          claveFila={(fila) => fila.id}
          textoVacio={textos.tabla.vacio}
          paginacion={{
            total: pagina_.total,
            porPagina: POR_PAGINA,
            pagina: pagina_.pagina,
            unidad: textos.tabla.unidad,
            onCambiar: setPagina,
          }}
        />
      ) : null}
      {ventana ? (
        <FormularioPlato
          key={ventana.tipo === "editar" ? ventana.plato.id : "nuevo"}
          plato={ventana.tipo === "editar" ? ventana.plato : null}
          alCerrar={() => setVentana(null)}
        />
      ) : null}
      <Confirmacion
        abierta={platoAEliminar !== null}
        titulo={textos.eliminar.titulo}
        texto={textos.eliminar.texto(platoAEliminar?.nombre ?? "")}
        confirmar={textos.eliminar.confirmar}
        cancelar={textos.eliminar.cancelar}
        alConfirmar={confirmarEliminar}
        alCancelar={() => setPlatoAEliminar(null)}
        confirmando={eliminar.isPending}
      />
    </ContenedorPantalla>
  );
}
