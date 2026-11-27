"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Plus } from "lucide-react";
import { useState } from "react";
import { usePlatosDelCatalogo } from "@/modulos/platos";
import {
  BotonSecundario,
  Buscador,
  EsqueletoTarjeta,
  EstadoError,
  Ventana,
} from "@/shared/componentes";
import { useValorDiferido } from "@/shared/hooks";
import { formatearPrecio } from "@/shared/utils/currency";
import { colores } from "@/styles";
import { estaEnSeccion, type SeccionMenu } from "../dominio/menu-del-dia";
import { textosMenuDelDia } from "./menu-del-dia.textos";

const textos = textosMenuDelDia.agregarVentana;

export interface PropsVentanaAgregarPlato {
  seccion: SeccionMenu | null;
  ocupado: boolean;
  alAgregar: (seccion: SeccionMenu, platoId: string, nombre: string) => void;
  alCerrar: () => void;
}

export function VentanaAgregarPlato({
  seccion,
  ocupado,
  alAgregar,
  alCerrar,
}: PropsVentanaAgregarPlato) {
  const [busqueda, setBusqueda] = useState("");
  const q = useValorDiferido(busqueda.trim(), 250);
  const catalogo = usePlatosDelCatalogo({ categoria: seccion?.categoria, q: q || undefined });

  return (
    <Ventana
      abierta={seccion !== null}
      alCerrar={alCerrar}
      titulo={seccion ? textos.titulo(seccion.nombre) : ""}
      forma="completa-en-movil"
      ancho={560}
      acciones={<BotonSecundario onClick={alCerrar}>{textos.cerrar}</BotonSecundario>}
    >
      <Box sx={{ display: "grid", gap: 1.5 }}>
        <Buscador
          etiqueta={textos.buscador}
          marcador={textos.marcador}
          valor={busqueda}
          onCambiar={setBusqueda}
        />
        {catalogo.isPending ? <EsqueletoTarjeta etiqueta={textos.cargando} conTitulo={false} lineas={5} /> : null}
        {catalogo.isError ? (
          <EstadoError texto={textos.error} alReintentar={() => void catalogo.refetch()} />
        ) : null}
        {catalogo.data && catalogo.data.items.length === 0 ? (
          <Typography variant="cuerpo" component="p" role="status">
            {textos.sinResultados}
          </Typography>
        ) : null}
        {catalogo.data && seccion ? (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {catalogo.data.items.map((plato) => {
              const yaEsta = estaEnSeccion(seccion, plato.id);
              return (
                <Box
                  component="li"
                  key={plato.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    py: 0.75,
                    borderTop: `1px solid ${colores.borde}`,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="textoTabla" component="p" sx={{ fontWeight: 700 }}>
                      {plato.nombre}
                    </Typography>
                    <Typography variant="etiqueta" component="p">
                      {`${plato.codigo} · ${plato.totales.kcal} kcal · ${formatearPrecio(plato.precioCentimos)}`}
                    </Typography>
                  </Box>
                  {yaEsta ? (
                    <Typography variant="etiqueta" component="span">
                      {textos.yaEsta}
                    </Typography>
                  ) : (
                    <BotonSecundario
                      icono={Plus}
                      deshabilitado={ocupado}
                      onClick={() => alAgregar(seccion, plato.id, plato.nombre)}
                    >
                      {textosMenuDelDia.agregar}
                    </BotonSecundario>
                  )}
                </Box>
              );
            })}
          </Box>
        ) : null}
      </Box>
    </Ventana>
  );
}
