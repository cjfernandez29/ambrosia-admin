"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useQueryClient } from "@tanstack/react-query";
import { FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  textosPlatos,
  useCategoriasPlato,
  useEliminarCategoriaPlato,
  VentanaCrearCategoria,
  VentanaDetallePlato,
  type CategoriaPlato,
} from "@/modulos/platos";
import {
  BotonSecundario,
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  Icono,
  Tarjeta,
} from "@/shared/componentes";
import { useAvisos, useMontadaAlAbrir } from "@/shared/hooks";
import { ErrorConflicto } from "@/shared/infraestructura/errors";
import { mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { contarActivos, type IdSeccionMenu, type SeccionMenu } from "../dominio/menu-del-dia";
import { FilaPlatoMenu } from "./fila-plato-menu";
import { clavesMenuDelDia } from "./hooks/claves-consulta";
import { useAccionesMenu } from "./hooks/use-acciones-menu";
import { useMenuDelDia } from "./hooks/use-menu-del-dia";
import { textosMenuDelDia } from "./menu-del-dia.textos";
import { EsqueletoMenuDelDia } from "./esqueleto-menu-del-dia";

const VentanaAgregarPlato = dynamic(() =>
  import("./ventana-agregar-plato").then((modulo) => modulo.VentanaAgregarPlato),
);

const textos = textosMenuDelDia;
const textosEliminar = textosPlatos.categoriaEliminar;

interface PlatoAQuitar {
  seccion: IdSeccionMenu;
  platoId: string;
  nombre: string;
}

export function PantallaMenuDelDia() {
  const consulta = useMenuDelDia();
  const { agregar, quitar, cambiar } = useAccionesMenu();
  const [seccionAgregando, setSeccionAgregando] = useState<IdSeccionMenu | null>(null);
  const agregarMontada = useMontadaAlAbrir(seccionAgregando !== null);
  const [platoEnDetalle, setPlatoEnDetalle] = useState<string | null>(null);
  const [platoAQuitar, setPlatoAQuitar] = useState<PlatoAQuitar | null>(null);
  const [creandoCategoria, setCreandoCategoria] = useState(false);
  const [categoriaEnEdicion, setCategoriaEnEdicion] = useState<CategoriaPlato | null>(null);
  const [categoriaAEliminar, setCategoriaAEliminar] = useState<CategoriaPlato | null>(null);
  const clienteConsultas = useQueryClient();
  const categorias = useCategoriasPlato();
  const eliminarCategoria = useEliminarCategoriaPlato();
  const mostrar = useAvisos((estado) => estado.mostrar);

  const categoriaDe = (seccion: SeccionMenu) =>
    categorias.data?.find(({ id }) => id === seccion.categoria) ?? null;

  function refrescarMenu() {
    void clienteConsultas.invalidateQueries({ queryKey: clavesMenuDelDia.hoy });
  }

  function confirmarEliminarCategoria() {
    if (!categoriaAEliminar) return;
    eliminarCategoria.mutate(categoriaAEliminar, {
      onSuccess: refrescarMenu,
      onError: (error) =>
        mostrar(
          error instanceof ErrorConflicto
            ? textosEliminar.conPlatos
            : (mensajeDeError(error, textosEliminar.error) ?? textosEliminar.error),
        ),
      onSettled: () => setCategoriaAEliminar(null),
    });
  }

  const secciones = consulta.data?.secciones ?? [];
  const seccionActual = secciones.find(({ id }) => id === seccionAgregando) ?? null;

  function confirmarQuitar() {
    if (!platoAQuitar) return;
    quitar.mutate(platoAQuitar, { onSettled: () => setPlatoAQuitar(null) });
  }

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha
        titulo={textos.titulo}
        descripcion={textos.descripcion}
        accion={
          <BotonSecundario icono={FolderPlus} onClick={() => setCreandoCategoria(true)}>
            {textos.agregarCategoria}
          </BotonSecundario>
        }
      />
      {consulta.isPending ? (
        <EsqueletoMenuDelDia etiqueta={textos.cargando} />
      ) : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {consulta.data ? (
        <Box
          sx={{
            display: "grid",
            gap: 2,
            alignItems: "start",
            gridTemplateColumns: { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" },
          }}
        >
          {secciones.map((seccion: SeccionMenu) => {
            const categoria = categoriaDe(seccion);
            return (
              <Tarjeta key={seccion.id} component="section">
                <Box
                  role="group"
                  aria-labelledby={`seccion-${seccion.id}`}
                  sx={{ display: "grid", gap: 1 }}
                >
                  <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography id={`seccion-${seccion.id}`} variant="h2" component="h2">
                        {seccion.nombre}
                      </Typography>
                      <Typography variant="etiqueta" component="p">
                        {seccion.nota}
                      </Typography>
                      <Typography variant="etiqueta" component="p" aria-live="polite">
                        {textos.activos(contarActivos(seccion), seccion.platos.length)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexWrap: "wrap" }}>
                      {categoria ? (
                        <IconButton
                          aria-label={textos.editarCategoria(seccion.nombre)}
                          onClick={() => setCategoriaEnEdicion(categoria)}
                          sx={{ width: 44, height: 44 }}
                        >
                          <Icono icono={Pencil} />
                        </IconButton>
                      ) : null}
                      {categoria && !categoria.base ? (
                        <IconButton
                          aria-label={textos.eliminarCategoria(seccion.nombre)}
                          onClick={() => setCategoriaAEliminar(categoria)}
                          sx={{ width: 44, height: 44 }}
                        >
                          <Icono icono={Trash2} />
                        </IconButton>
                      ) : null}
                      <BotonSecundario icono={Plus} onClick={() => setSeccionAgregando(seccion.id)}>
                        {textos.agregar}
                      </BotonSecundario>
                    </Box>
                  </Box>
                  {seccion.platos.length === 0 ? (
                    <Typography variant="cuerpo" component="p" role="status" sx={{ py: 1.5 }}>
                      {textos.seccionVacia}
                    </Typography>
                  ) : (
                    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
                      {seccion.platos.map((plato) => (
                        <FilaPlatoMenu
                          key={plato.platoId}
                          plato={plato}
                          unidad={seccion.unidad}
                          ocupado={
                            cambiar.isPending && cambiar.variables?.platoId === plato.platoId
                          }
                          alVerDetalle={() => setPlatoEnDetalle(plato.platoId)}
                          alQuitar={() =>
                            setPlatoAQuitar({
                              seccion: seccion.id,
                              platoId: plato.platoId,
                              nombre: plato.nombre,
                            })
                          }
                          alCambiarActivo={(activo) =>
                            cambiar.mutate({
                              seccion: seccion.id,
                              platoId: plato.platoId,
                              nombre: plato.nombre,
                              activo,
                            })
                          }
                        />
                      ))}
                    </Box>
                  )}
                </Box>
              </Tarjeta>
            );
          })}
        </Box>
      ) : null}
      {agregarMontada ? (
        <VentanaAgregarPlato
          key={seccionAgregando ?? "ninguna"}
          seccion={seccionActual}
          ocupado={agregar.isPending}
          alAgregar={(seccion, platoId, nombre) =>
            agregar.mutate({ seccion: seccion.id, platoId, nombre })
          }
          alCerrar={() => setSeccionAgregando(null)}
        />
      ) : null}
      <VentanaDetallePlato platoId={platoEnDetalle} alCerrar={() => setPlatoEnDetalle(null)} />
      <VentanaCrearCategoria
        abierta={creandoCategoria}
        alCerrar={() => setCreandoCategoria(false)}
        alCrear={refrescarMenu}
      />
      {categoriaEnEdicion ? (
        <VentanaCrearCategoria
          key={categoriaEnEdicion.id}
          abierta
          categoria={categoriaEnEdicion}
          unidadBloqueada={categoriaEnEdicion.base}
          alCerrar={() => setCategoriaEnEdicion(null)}
          alCrear={refrescarMenu}
        />
      ) : null}
      <Confirmacion
        abierta={categoriaAEliminar !== null}
        titulo={textosEliminar.titulo}
        texto={textosEliminar.texto(categoriaAEliminar?.nombre ?? "")}
        confirmar={textosEliminar.confirmar}
        cancelar={textosEliminar.cancelar}
        alConfirmar={confirmarEliminarCategoria}
        alCancelar={() => setCategoriaAEliminar(null)}
        confirmando={eliminarCategoria.isPending}
      />
      <Confirmacion
        abierta={platoAQuitar !== null}
        titulo={textos.quitarConfirmacion.titulo}
        texto={textos.quitarConfirmacion.texto(platoAQuitar?.nombre ?? "")}
        confirmar={textos.quitarConfirmacion.confirmar}
        cancelar={textos.quitarConfirmacion.cancelar}
        alConfirmar={confirmarQuitar}
        alCancelar={() => setPlatoAQuitar(null)}
        confirmando={quitar.isPending}
      />
    </ContenedorPantalla>
  );
}
