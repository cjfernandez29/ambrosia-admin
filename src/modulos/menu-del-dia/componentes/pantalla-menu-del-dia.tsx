"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { Plus } from "lucide-react";
import { useState } from "react";
import { VentanaDetallePlato } from "@/modulos/platos";
import {
  BotonSecundario,
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  Tarjeta,
} from "@/shared/componentes";
import { contarActivos, type IdSeccionMenu, type SeccionMenu } from "../dominio/menu-del-dia";
import { FilaPlatoMenu } from "./fila-plato-menu";
import { useAccionesMenu } from "./hooks/use-acciones-menu";
import { useMenuDelDia } from "./hooks/use-menu-del-dia";
import { textosMenuDelDia } from "./menu-del-dia.textos";
import { VentanaAgregarPlato } from "./ventana-agregar-plato";

const textos = textosMenuDelDia;

interface PlatoAQuitar {
  seccion: IdSeccionMenu;
  platoId: string;
  nombre: string;
}

export function PantallaMenuDelDia() {
  const consulta = useMenuDelDia();
  const { agregar, quitar, cambiar } = useAccionesMenu();
  const [seccionAgregando, setSeccionAgregando] = useState<IdSeccionMenu | null>(null);
  const [platoEnDetalle, setPlatoEnDetalle] = useState<string | null>(null);
  const [platoAQuitar, setPlatoAQuitar] = useState<PlatoAQuitar | null>(null);

  const secciones = consulta.data?.secciones ?? [];
  const seccionActual = secciones.find(({ id }) => id === seccionAgregando) ?? null;

  function confirmarQuitar() {
    if (!platoAQuitar) return;
    quitar.mutate(platoAQuitar, { onSettled: () => setPlatoAQuitar(null) });
  }

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      {consulta.isPending ? (
        <Box
          role="status"
          aria-busy
          aria-label={textos.cargando}
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { movil: "1fr", escritorio: "1fr 1fr" },
          }}
        >
          {[0, 1, 2, 3].map((indice) => (
            <Skeleton key={indice} variant="rounded" height={220} />
          ))}
        </Box>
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
          {secciones.map((seccion: SeccionMenu) => (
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
                  <BotonSecundario icono={Plus} onClick={() => setSeccionAgregando(seccion.id)}>
                    {textos.agregar}
                  </BotonSecundario>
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
                        ocupado={cambiar.isPending}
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
          ))}
        </Box>
      ) : null}
      <VentanaAgregarPlato
        key={seccionAgregando ?? "ninguna"}
        seccion={seccionActual}
        ocupado={agregar.isPending}
        alAgregar={(seccion, platoId, nombre) =>
          agregar.mutate({ seccion: seccion.id, platoId, nombre })
        }
        alCerrar={() => setSeccionAgregando(null)}
      />
      <VentanaDetallePlato platoId={platoEnDetalle} alCerrar={() => setPlatoEnDetalle(null)} />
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
