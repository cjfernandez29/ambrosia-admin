"use client";

import Box from "@mui/material/Box";
import { Bike, CircleCheck, Truck } from "lucide-react";
import { useState } from "react";
import {
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  Paginacion,
  TarjetaIndicador,
} from "@/shared/componentes";
import { TAMANO_PAGINA_MIS_ENTREGAS, type EntregaRepartidor } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";
import { useMarcarEntregado, useMisEntregas } from "./hooks/use-mis-entregas";
import { TarjetaEntrega } from "./tarjeta-entrega";
import { EsqueletoEntregas } from "./esqueleto-entregas";

const textos = textosEntregas.misEntregas;

export function PantallaMisEntregas() {
  const [pagina, setPagina] = useState(1);
  const consulta = useMisEntregas(pagina);
  const marcar = useMarcarEntregado();
  const [porMarcar, setPorMarcar] = useState<EntregaRepartidor | null>(null);
  const datos = consulta.data;
  const ultimaPagina = datos
    ? Math.max(1, Math.ceil(datos.entregas.total / TAMANO_PAGINA_MIS_ENTREGAS))
    : pagina;
  if (pagina > ultimaPagina) setPagina(ultimaPagina);

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      {consulta.isPending ? <EsqueletoEntregas etiqueta={textos.cargando} /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {datos ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              maxWidth: { escritorio: 640 },
            }}
          >
            <TarjetaIndicador
              icono={Truck}
              etiqueta={textos.indicadores.porEntregar}
              valor={String(datos.porEntregar)}
            />
            <TarjetaIndicador
              icono={CircleCheck}
              tono="miel"
              etiqueta={textos.indicadores.entregadosHoy}
              valor={String(datos.entregadosHoy)}
            />
          </Box>
          {datos.entregas.items.length === 0 && datos.entregas.total === 0 ? (
            <EstadoVacio icono={Bike} titulo={textos.vacio} />
          ) : (
            <Box
              sx={{
                display: "grid",
                gap: 2,
                alignItems: "start",
                gridTemplateColumns: {
                  movil: "1fr",
                  tablet: "repeat(2, minmax(0, 1fr))",
                  escritorio: "repeat(3, minmax(0, 1fr))",
                },
              }}
            >
              {datos.entregas.items.map((entrega) => (
                <TarjetaEntrega
                  key={entrega.id}
                  entrega={entrega}
                  ocupado={marcar.isPending}
                  alMarcarEntregado={() => setPorMarcar(entrega)}
                />
              ))}
            </Box>
          )}
          {datos.entregas.total > TAMANO_PAGINA_MIS_ENTREGAS ? (
            <Paginacion
              total={datos.entregas.total}
              porPagina={TAMANO_PAGINA_MIS_ENTREGAS}
              pagina={datos.entregas.pagina}
              unidad={textos.unidad}
              onCambiar={setPagina}
            />
          ) : null}
        </Box>
      ) : null}
      <Confirmacion
        abierta={porMarcar !== null}
        titulo={textos.confirmacion.titulo}
        texto={textos.confirmacion.texto(porMarcar?.codigo ?? "", porMarcar?.cliente.nombre ?? "")}
        confirmar={textos.confirmacion.confirmar}
        cancelar={textos.confirmacion.cancelar}
        confirmando={marcar.isPending}
        alCancelar={() => setPorMarcar(null)}
        alConfirmar={() => {
          if (!porMarcar) return;
          marcar.mutate(porMarcar.id, { onSettled: () => setPorMarcar(null) });
        }}
      />
    </ContenedorPantalla>
  );
}
