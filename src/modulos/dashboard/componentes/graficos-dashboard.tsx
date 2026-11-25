import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import NextLink from "next/link";
import { RUTAS } from "@/shared/config/routes";
import { coloresBloqueEtapa, colores, radios } from "@/styles";
import { estadosVisibles, porcentajeDelMaximo, type ResumenDia } from "../dominio/dashboard";
import { textosDashboard } from "./dashboard.textos";

const ALTO_BARRAS = 120;

export function BloquesPorEstado({ porEstado }: { porEstado: ResumenDia["porEstado"] }) {
  return (
    <Box
      component="ul"
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        display: "grid",
        gap: 1,
        gridTemplateColumns: {
          movil: "repeat(2, minmax(0, 1fr))",
          tablet: "repeat(4, minmax(0, 1fr))",
          escritorio: "repeat(7, minmax(0, 1fr))",
        },
      }}
    >
      {estadosVisibles(porEstado).map(({ estado, cantidad }) => {
        const { fondo, texto } = coloresBloqueEtapa[estado];
        const nombre = textosDashboard.etapas[estado];
        return (
          <Box component="li" key={estado}>
            <Link
              component={NextLink}
              href={`${RUTAS.pedidos}?estado=${estado}`}
              underline="none"
              aria-label={textosDashboard.porEstado.verPedidos(nombre, cantidad)}
              sx={{
                display: "grid",
                height: "100%",
                gap: 0.25,
                p: 1.25,
                minHeight: 80,
                borderRadius: `${radios.tarjeta}px`,
                backgroundColor: fondo,
                color: texto,
                "&:focus-visible": { outline: `3px solid ${colores.verdeHoja}`, outlineOffset: 2 },
              }}
            >
              <Typography variant="cifraIndicador" component="span" sx={{ color: "inherit" }}>
                {cantidad}
              </Typography>
              <Typography variant="etiquetaAdmin" component="span" sx={{ color: "inherit" }}>
                {nombre}
              </Typography>
            </Link>
          </Box>
        );
      })}
    </Box>
  );
}

export function GraficoPorFranja({ porFranja }: { porFranja: ResumenDia["porFranja"] }) {
  const cantidades = porFranja.map(({ cantidad }) => cantidad);
  return (
    <Box
      component="ul"
      sx={{
        listStyle: "none",
        m: 0,
        p: 0,
        display: "flex",
        alignItems: "flex-end",
        gap: { movil: 0.75, tablet: 1.5 },
        height: ALTO_BARRAS + 56,
        overflowX: "auto",
      }}
    >
      {porFranja.map(({ franja, cantidad }) => (
        <Box
          component="li"
          key={franja}
          aria-label={textosDashboard.porFranja.barra(franja, cantidad)}
          sx={{
            flex: 1,
            minWidth: 56,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 0.5,
          }}
        >
          <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
            {cantidad}
          </Typography>
          <Box
            aria-hidden
            sx={{
              width: "70%",
              height: `${(porcentajeDelMaximo(cantidad, cantidades) / 100) * ALTO_BARRAS}px`,
              backgroundColor: colores.verdeHoja,
              borderRadius: `${radios.chip}px ${radios.chip}px 0 0`,
              minHeight: cantidad > 0 ? 4 : 0,
            }}
          />
          <Typography
            variant="etiqueta"
            component="span"
            aria-hidden
            sx={{ textAlign: "center", fontSize: 11 }}
          >
            {franja}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

export function GraficoPlatosMasPedidos({ platos }: { platos: ResumenDia["platosMasPedidos"] }) {
  const cantidades = platos.map(({ cantidad }) => cantidad);
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.25 }}>
      {platos.map(({ plato, cantidad }) => (
        <Box
          component="li"
          key={plato}
          aria-label={textosDashboard.platos.barra(plato, cantidad)}
          sx={{ display: "grid", gap: 0.25 }}
        >
          <Box aria-hidden sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
            <Typography variant="textoTabla" component="span" sx={{ fontWeight: 700 }}>
              {plato}
            </Typography>
            <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
              {cantidad}
            </Typography>
          </Box>
          <Box
            aria-hidden
            sx={{ height: 12, borderRadius: `${radios.chip}px`, backgroundColor: colores.suave }}
          >
            <Box
              sx={{
                height: "100%",
                width: `${porcentajeDelMaximo(cantidad, cantidades)}%`,
                borderRadius: `${radios.chip}px`,
                backgroundColor: colores.naranja,
              }}
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
