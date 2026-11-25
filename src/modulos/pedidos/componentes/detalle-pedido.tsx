"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  CreditCard,
  CupSoda,
  MapPin,
  Plus,
  Salad,
  Soup,
  Truck,
  UtensilsCrossed,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Icono } from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { colores, radios } from "@/styles";
import type { PedidoAdmin } from "../dominio/pedido";
import { textosPedidos } from "./pedidos.textos";

const textos = textosPedidos.detalle;

function FilaPlato({
  icono,
  etiqueta,
  valor,
  peso,
  ultima = false,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  peso?: string;
  ultima?: boolean;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "24px minmax(0, 1fr) auto",
        gap: 1.5,
        alignItems: "center",
        px: 1.75,
        py: 1.5,
        borderBottom: ultima ? "none" : `1px solid ${colores.borde}`,
      }}
    >
      <Icono icono={icono} />
      <Typography variant="cuerpo" component="p">
        <Box component="span" sx={{ color: colores.textoSuave }}>
          {textos.conEtiqueta(etiqueta)}
        </Box>{" "}
        <Box component="strong">{valor}</Box>
      </Typography>
      {peso ? (
        <Typography
          variant="destacado"
          component="span"
          sx={{ fontVariantNumeric: "tabular-nums" }}
        >
          {peso}
        </Typography>
      ) : (
        <span />
      )}
    </Box>
  );
}

function LineaSeccion({ icono, children }: { icono: LucideIcon; children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "24px minmax(0, 1fr)",
        gap: 1.5,
        alignItems: "start",
        borderTop: `1px solid ${colores.borde}`,
        pt: 1.75,
      }}
    >
      <Icono icono={icono} />
      <Box sx={{ display: "grid", gap: 0.5, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

function EtiquetaValor({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Typography variant="cuerpo" component="p">
      <Box component="span" sx={{ color: colores.textoSuave }}>
        {textos.conEtiqueta(etiqueta)}
      </Box>{" "}
      <Box component="strong">{valor}</Box>
    </Typography>
  );
}

export interface PropsDetallePedido {
  pedido: PedidoAdmin;
  totalFijo?: boolean;
}

export function DetallePedido({ pedido, totalFijo = false }: PropsDetallePedido) {
  const { plato } = pedido;
  const tieneAlergias = pedido.alergias.length > 0;
  const metodo = textosPedidos.metodos[pedido.pago.metodo];
  const pago =
    pedido.pago.estado === "confirmado"
      ? metodo
      : `${metodo} · ${textos.pagoEstados[pedido.pago.estado]}`;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.25, flex: 1 }}>
      <Box sx={{ display: "grid", gap: 1 }}>
        <Typography
          variant="cuerpo"
          component="p"
          sx={
            tieneAlergias
              ? {
                  backgroundColor: colores.fondoAlerta,
                  color: colores.textoAlerta,
                  borderRadius: `${radios.cuadroIcono}px`,
                  px: 1.5,
                  py: 1,
                  fontWeight: 700,
                }
              : undefined
          }
        >
          <Box component="span" sx={{ fontWeight: 800 }}>
            {textos.conEtiqueta(textos.alergias)}
          </Box>{" "}
          {tieneAlergias ? pedido.alergias.join(", ") : textos.sinAlergias}
        </Typography>
        <Typography variant="cuerpo" component="p">
          <Box component="span" sx={{ fontWeight: 800 }}>
            {textos.conEtiqueta(textos.notas)}
          </Box>{" "}
          {pedido.nota ?? textos.sinNotas}
        </Typography>
      </Box>

      <Box
        component="section"
        aria-label={textos.plato}
        sx={{
          border: `1px solid ${colores.borde}`,
          borderRadius: `${radios.campo}px`,
          overflow: "hidden",
        }}
      >
        <FilaPlato
          icono={Soup}
          etiqueta={textos.plato}
          valor={plato.nombre}
          peso={textos.gramos(plato.gramos)}
        />
        <FilaPlato
          icono={Wheat}
          etiqueta={textos.carbohidratos}
          valor={plato.carbohidrato.nombre}
          peso={textos.gramos(plato.carbohidrato.gramos)}
        />
        <FilaPlato
          icono={CupSoda}
          etiqueta={textos.bebida}
          valor={plato.bebida?.nombre ?? textos.ninguno}
          peso={textos.mililitros(plato.bebida?.gramos ?? 0)}
        />
        <FilaPlato
          icono={Salad}
          etiqueta={textos.ensalada}
          valor={plato.ensalada?.nombre ?? textos.ninguno}
          peso={textos.gramos(plato.ensalada?.gramos ?? 0)}
        />
        <FilaPlato
          icono={UtensilsCrossed}
          etiqueta={textos.cubiertos}
          valor={plato.cubiertos ? textos.si : textos.no}
          ultima={plato.extras.length === 0}
        />
        {plato.extras.length > 0 ? (
          <FilaPlato icono={Plus} etiqueta={textos.extras} valor={plato.extras.join(", ")} ultima />
        ) : null}
      </Box>

      <Box component="section" aria-label={textos.entrega} sx={{ display: "grid", gap: 1.75 }}>
        <LineaSeccion icono={MapPin}>
          <Typography variant="cuerpo" component="p">
            <Box component="strong" sx={{ textTransform: "uppercase" }}>
              {textos.conEtiqueta(textos.entrega)}
            </Box>{" "}
            <Box component="strong">
              {pedido.tipoEntrega === "delivery"
                ? textos.entregaDelivery(pedido.franja)
                : textos.entregaRecojo(pedido.franja)}
            </Box>
          </Typography>
          {pedido.direccion ? (
            <Typography variant="cuerpo" component="p" sx={{ color: colores.textoMedio }}>
              {pedido.direccion}
            </Typography>
          ) : null}
          {pedido.referencia ? (
            <Typography variant="cuerpo" component="p" sx={{ color: colores.textoSuave }}>
              {pedido.referencia}
            </Typography>
          ) : null}
        </LineaSeccion>
        {pedido.tipoEntrega === "delivery" ? (
          <LineaSeccion icono={Truck}>
            <EtiquetaValor
              etiqueta={textos.repartidor}
              valor={pedido.repartidor?.nombre ?? textos.sinRepartidor}
            />
          </LineaSeccion>
        ) : null}
        <LineaSeccion icono={CreditCard}>
          <EtiquetaValor etiqueta={textos.pago} valor={pago.toUpperCase()} />
        </LineaSeccion>
      </Box>

      <Box
        sx={{
          mt: "auto",
          pt: 1.75,
          backgroundColor: colores.superficie,
          ...(totalFijo ? { position: "sticky", bottom: 0 } : {}),
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            backgroundColor: colores.verdeBosque,
            color: colores.blanco,
            borderRadius: `${radios.campo}px`,
            px: 2.25,
            py: 1.75,
          }}
        >
          <Typography
            variant="etiquetaAdmin"
            component="span"
            sx={{ color: colores.textoSobreVerde }}
          >
            {textos.total}
          </Typography>
          <Typography variant="cifraIndicador" component="strong">
            {formatearPrecio(pedido.totalCentimos)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
