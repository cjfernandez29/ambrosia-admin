"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ClipboardList, Plus, Wallet } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  AvisoBloqueo,
  BotonPrincipal,
  Buscador,
  ContenedorPantalla,
  EncabezadoAdmin,
  EtiquetaAlergia,
  FiltrosChips,
  InsigniaContador,
  Interruptor,
  PastillaEstado,
  Pista,
  TablaPaginada,
  TarjetaIndicador,
  type ColumnaTabla,
} from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import type { TonoEtapa } from "@/styles";
import { textosSistemaDiseno as textos } from "./sistema-diseno.textos";

type ValorFiltro = (typeof textos.filtros.opciones)[number]["valor"];

interface FilaEjemplo {
  codigo: string;
  cliente: string;
  plato: string;
  totalCentimos: number;
}

const POR_PAGINA = 5;

const FILAS: FilaEjemplo[] = Array.from({ length: 23 }, (_, indice) => ({
  codigo: `AM-${String(1001 + indice)}`,
  cliente: textos.tabla.clientes[indice % textos.tabla.clientes.length] ?? "",
  plato: textos.tabla.platos[indice % textos.tabla.platos.length] ?? "",
  totalCentimos: 1790 + (indice % 3) * 100,
}));

const COLUMNAS: ColumnaTabla<FilaEjemplo>[] = [
  {
    id: "codigo",
    encabezado: textos.tabla.columnas.codigo,
    celda: (fila) => fila.codigo,
    esencial: true,
  },
  {
    id: "cliente",
    encabezado: textos.tabla.columnas.cliente,
    celda: (fila) => fila.cliente,
    esencial: true,
  },
  { id: "plato", encabezado: textos.tabla.columnas.plato, celda: (fila) => fila.plato },
  {
    id: "total",
    encabezado: textos.tabla.columnas.total,
    celda: (fila) => formatearPrecio(fila.totalCentimos),
    alinear: "right",
    esencial: true,
  },
];

const TONOS = Object.keys(textos.etapas) as TonoEtapa[];

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Box component="section" sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Typography variant="h2" component="h2">
        {titulo}
      </Typography>
      {children}
    </Box>
  );
}

export function MuestraSistemaDiseno() {
  const [filtro, setFiltro] = useState<ValorFiltro>("todos");
  const [busqueda, setBusqueda] = useState("");
  const [activo, setActivo] = useState(true);
  const [pagina, setPagina] = useState(1);

  const filas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return texto
      ? FILAS.filter(
          (fila) =>
            fila.codigo.toLowerCase().includes(texto) || fila.cliente.toLowerCase().includes(texto),
        )
      : FILAS;
  }, [busqueda]);

  const visibles = filas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <ContenedorPantalla>
      <EncabezadoAdmin
        titulo={textos.titulo}
        fecha={new Date()}
        descripcion={textos.descripcion}
        accion={<BotonPrincipal icono={Plus}>{textos.accion}</BotonPrincipal>}
      />
      <Stack spacing={4}>
        <Seccion titulo={textos.secciones.indicadores}>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: {
                movil: "repeat(2, minmax(0, 1fr))",
                escritorio: "repeat(3, minmax(0, 1fr))",
              },
            }}
          >
            <TarjetaIndicador
              icono={ClipboardList}
              etiqueta={textos.indicadores.pedidos.etiqueta}
              valor={textos.indicadores.pedidos.valor}
              detalle={textos.indicadores.pedidos.detalle}
            />
            <TarjetaIndicador
              icono={Wallet}
              tono="miel"
              etiqueta={textos.indicadores.ventas.etiqueta}
              valor={textos.indicadores.ventas.valor}
              detalle={textos.indicadores.ventas.detalle}
            />
            <TarjetaIndicador
              icono={Wallet}
              tono="destacado"
              etiqueta={textos.indicadores.pagos.etiqueta}
              valor={textos.indicadores.pagos.valor}
              enlace={{ texto: textos.indicadores.pagos.enlace, href: "/sistema-diseno" }}
            />
          </Box>
        </Seccion>

        <Seccion titulo={textos.secciones.estados}>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {TONOS.map((tono) => (
              <PastillaEstado key={tono} tono={tono}>
                {textos.etapas[tono]}
              </PastillaEstado>
            ))}
          </Box>
        </Seccion>

        <Seccion titulo={textos.secciones.insignias}>
          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
            <InsigniaContador cantidad={3} descripcion={textos.insignia} />
            <EtiquetaAlergia alergias={textos.alergias} />
            <Pista etiqueta={textos.pista.etiqueta} texto={textos.pista.texto} />
          </Box>
        </Seccion>

        <Seccion titulo={textos.secciones.filtros}>
          <Box
            sx={{
              display: "flex",
              gap: 1.5,
              flexDirection: { movil: "column", tablet: "row" },
              alignItems: { tablet: "center" },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <FiltrosChips
                etiqueta={textos.filtros.etiqueta}
                opciones={textos.filtros.opciones}
                valor={filtro}
                onCambiar={setFiltro}
              />
            </Box>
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
        </Seccion>

        <Seccion titulo={textos.secciones.interruptor}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Interruptor activo={activo} nombre={textos.interruptor} onCambiar={setActivo} />
            <Typography variant="destacado" component="p">
              {textos.interruptor}
            </Typography>
          </Box>
        </Seccion>

        <Seccion titulo={textos.secciones.tabla}>
          <TablaPaginada
            titulo={textos.tabla.titulo}
            columnas={COLUMNAS}
            filas={visibles}
            claveFila={(fila) => fila.codigo}
            textoVacio={textos.tabla.vacio}
            paginacion={{
              total: filas.length,
              porPagina: POR_PAGINA,
              pagina,
              unidad: textos.tabla.unidad,
              onCambiar: setPagina,
            }}
          />
        </Seccion>

        <Seccion titulo={textos.secciones.bloqueo}>
          <AvisoBloqueo titulo={textos.bloqueo.titulo} texto={textos.bloqueo.texto} />
        </Seccion>
      </Stack>
    </ContenedorPantalla>
  );
}
