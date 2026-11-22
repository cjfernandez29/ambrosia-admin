"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BloqueAviso, CampoTexto } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import type { PreviaPlato } from "../dominio/plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario.previa;

export interface PropsPreviaPorcion {
  kcalCliente: number;
  kcalBebida: number;
  alCambiarKcalCliente: (valor: number) => void;
  alCambiarKcalBebida: (valor: number) => void;
  previa: PreviaPlato | undefined;
  cargando: boolean;
  error: boolean;
  completa: boolean;
}

export function PreviaPorcion({
  kcalCliente,
  kcalBebida,
  alCambiarKcalCliente,
  alCambiarKcalBebida,
  previa,
  cargando,
  error,
  completa,
}: PropsPreviaPorcion) {
  return (
    <Box
      component="section"
      aria-label={textos.titulo}
      sx={{
        border: `1px solid ${colores.borde}`,
        borderRadius: `${radios.tarjeta}px`,
        backgroundColor: colores.suave,
        p: 1.75,
        display: "grid",
        gap: 1.25,
      }}
    >
      <Typography variant="h3" component="h3">
        {textos.titulo}
      </Typography>
      <Box sx={{ display: "grid", gap: 1.25, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        <CampoTexto
          label={textos.kcalCliente}
          type="number"
          value={Number.isNaN(kcalCliente) ? "" : kcalCliente}
          onChange={(evento) => alCambiarKcalCliente(numeroDeCampo(evento.target.value))}
        />
        <CampoTexto
          label={textos.kcalBebida}
          type="number"
          value={Number.isNaN(kcalBebida) ? "" : kcalBebida}
          onChange={(evento) => alCambiarKcalBebida(numeroDeCampo(evento.target.value))}
        />
      </Box>
      <Box aria-live="polite">
        {error ? <BloqueAviso>{textos.error}</BloqueAviso> : null}
        {!error && !completa ? (
          <Typography variant="etiqueta" component="p">
            {textos.sinDatos}
          </Typography>
        ) : null}
        {!error && completa && !previa && cargando ? (
          <Typography variant="etiqueta" component="p">
            {textos.calculando}
          </Typography>
        ) : null}
        {!error && completa && previa ? (
          <Box>
            <Typography variant="cuerpo" component="p" sx={{ fontWeight: 700, mb: 0.75 }}>
              {textos.encabezado(previa.porcion.kcalCliente, previa.porcion.kcalBebida)}
            </Typography>
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.5 }}>
              {previa.porcion.componentes.map((componente) => (
                <Box
                  component="li"
                  key={componente.nombre}
                  sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}
                >
                  <Typography variant="textoTabla" component="span">
                    {componente.nombre}
                  </Typography>
                  <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
                    {textos.gramos(componente.gramos)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}

function numeroDeCampo(texto: string): number {
  return texto === "" ? Number.NaN : Number(texto);
}
