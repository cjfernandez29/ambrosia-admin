"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";
import { BotonSecundario, EstadoError } from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { formatearFechaCorta } from "@/shared/utils/dates";
import { colores } from "@/styles";
import { textosClientes } from "./clientes.textos";
import { useComentariosCliente, useHistorialCliente } from "./hooks/use-clientes";

const textos = textosClientes.ficha;

type Pestana = "comentarios" | "historial";

interface PropsLista {
  cargando: boolean;
  error: boolean;
  vacio: boolean;
  textoVacio: string;
  hayMas: boolean;
  cargandoMas: boolean;
  alVerMas: () => void;
  alReintentar: () => void;
  children: ReactNode;
}

function ListaConVerMas({
  cargando,
  error,
  vacio,
  textoVacio,
  hayMas,
  cargandoMas,
  alVerMas,
  alReintentar,
  children,
}: PropsLista) {
  if (cargando) {
    return (
      <Box role="status" aria-label={textos.cargandoLista} aria-busy sx={{ display: "grid", gap: 1.5, py: 1 }}>
        {[0, 1, 2].map((indice) => (
          <Box key={indice} sx={{ display: "grid", gap: 0.5 }}>
            <Skeleton variant="text" width={96} height={18} />
            <Skeleton variant="text" width="85%" height={22} />
          </Box>
        ))}
      </Box>
    );
  }
  if (error) return <EstadoError texto={textos.errorLista} alReintentar={alReintentar} />;
  if (vacio) {
    return (
      <Typography variant="cuerpo" component="p" role="status" sx={{ py: 2 }}>
        {textoVacio}
      </Typography>
    );
  }
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {children}
      </Box>
      {hayMas ? (
        <Box>
          <BotonSecundario cargando={cargandoMas} onClick={alVerMas}>
            {textos.verMas}
          </BotonSecundario>
        </Box>
      ) : null}
    </Box>
  );
}

function PanelComentarios({ id }: { id: string }) {
  const consulta = useComentariosCliente(id);
  const items = consulta.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <ListaConVerMas
      cargando={consulta.isPending}
      error={consulta.isError}
      vacio={items.length === 0}
      textoVacio={textos.sinComentarios}
      hayMas={Boolean(consulta.hasNextPage)}
      cargandoMas={consulta.isFetchingNextPage}
      alVerMas={() => void consulta.fetchNextPage()}
      alReintentar={() => void consulta.refetch()}
    >
      {items.map((comentario) => (
        <Box
          component="li"
          key={`${comentario.fecha}-${comentario.texto}`}
          sx={{ py: 1.25, borderTop: `1px solid ${colores.borde}` }}
        >
          <Typography variant="etiqueta" component="p">
            {formatearFechaCorta(new Date(comentario.fecha))}
          </Typography>
          <Typography variant="cuerpo" component="p">
            {comentario.texto}
          </Typography>
        </Box>
      ))}
    </ListaConVerMas>
  );
}

function PanelHistorial({ id }: { id: string }) {
  const consulta = useHistorialCliente(id);
  const items = consulta.data?.pages.flatMap((pagina) => pagina.items) ?? [];

  return (
    <ListaConVerMas
      cargando={consulta.isPending}
      error={consulta.isError}
      vacio={items.length === 0}
      textoVacio={textos.sinHistorial}
      hayMas={Boolean(consulta.hasNextPage)}
      cargandoMas={consulta.isFetchingNextPage}
      alVerMas={() => void consulta.fetchNextPage()}
      alReintentar={() => void consulta.refetch()}
    >
      {items.map((pedido) => (
        <Box
          component="li"
          key={pedido.codigo}
          sx={{
            display: "grid",
            gridTemplateColumns: { movil: "1fr auto", tablet: "110px 1fr 120px 90px" },
            gap: 1,
            py: 1.25,
            borderTop: `1px solid ${colores.borde}`,
            alignItems: "center",
          }}
        >
          <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
            {pedido.codigo}
          </Typography>
          <Typography
            variant="textoTabla"
            component="span"
            sx={{ gridColumn: { movil: "1 / -1", tablet: "auto" }, order: { movil: 3, tablet: 0 } }}
          >
            {pedido.plato}
          </Typography>
          <Typography variant="etiqueta" component="span">
            {formatearFechaCorta(new Date(pedido.fecha))}
          </Typography>
          <Typography variant="textoTabla" component="span" sx={{ textAlign: "right" }}>
            {formatearPrecio(pedido.totalCentimos)}
          </Typography>
        </Box>
      ))}
    </ListaConVerMas>
  );
}

export function PestanasFicha({ id }: { id: string }) {
  const [pestana, setPestana] = useState<Pestana>("comentarios");

  return (
    <Box>
      <Tabs
        value={pestana}
        onChange={(_evento, valor: Pestana) => setPestana(valor)}
        aria-label={textos.pestanas}
        variant="fullWidth"
      >
        <Tab
          value="comentarios"
          label={textos.comentarios}
          id="pestana-comentarios"
          aria-controls="panel-comentarios"
        />
        <Tab
          value="historial"
          label={textos.historial}
          id="pestana-historial"
          aria-controls="panel-historial"
        />
      </Tabs>
      <Box
        role="tabpanel"
        id={`panel-${pestana}`}
        aria-labelledby={`pestana-${pestana}`}
        sx={{ pt: 1 }}
      >
        {pestana === "comentarios" ? <PanelComentarios id={id} /> : <PanelHistorial id={id} />}
      </Box>
    </Box>
  );
}
