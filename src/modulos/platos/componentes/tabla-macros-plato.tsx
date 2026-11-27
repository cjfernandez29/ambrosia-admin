import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { CampoTexto } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import { sumaMacros, type TotalesNutricionales } from "../dominio/plato";
import type { ValoresFormularioPlato } from "./esquema-formulario-plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario;

const FILAS = [
  { campo: "proteina", etiqueta: textos.proteina, kcal: "proteinaKcal" },
  { campo: "carbohidratos", etiqueta: textos.carbohidratos, kcal: "carbohidratosKcal" },
  { campo: "grasa", etiqueta: textos.grasa, kcal: "grasaKcal" },
] as const;

const COLUMNAS = { movil: "1fr 1fr", tablet: "minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr)" };

interface Props {
  register: UseFormRegister<ValoresFormularioPlato>;
  errores: FieldErrors<ValoresFormularioPlato>;
  totales: TotalesNutricionales;
}

function Sufijo({ texto }: { texto: string }) {
  return <InputAdornment position="end">{texto}</InputAdornment>;
}

export function TablaMacrosPlato({ register, errores, totales }: Props) {
  return (
    <Box
      component="fieldset"
      sx={{
        border: `1px solid ${colores.borde}`,
        borderRadius: `${radios.tarjeta}px`,
        m: 0,
        p: 0,
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      <Box
        component="legend"
        sx={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
        }}
      >
        {textos.componentes}
      </Box>
      <Box
        aria-hidden
        sx={{
          display: { movil: "none", tablet: "grid" },
          gridTemplateColumns: COLUMNAS.tablet,
          gap: 1.5,
          px: 2,
          py: 1.25,
          bgcolor: colores.suave,
        }}
      >
        <Typography variant="etiqueta" sx={{ fontWeight: 800, textTransform: "uppercase" }}>
          {textos.componentes}
        </Typography>
        <Typography variant="etiqueta" sx={{ fontWeight: 800, textTransform: "uppercase" }}>
          {textos.kcal}
        </Typography>
        <Typography variant="etiqueta" sx={{ fontWeight: 800, textTransform: "uppercase" }}>
          {textos.gramos}
        </Typography>
      </Box>
      {FILAS.map((fila) => {
        const error = errores[fila.campo];
        return (
          <Box
            key={fila.campo}
            sx={{
              display: "grid",
              gridTemplateColumns: COLUMNAS,
              gap: 1.5,
              px: 2,
              py: 1.25,
              alignItems: "start",
              borderTop: `1px solid ${colores.borde}`,
            }}
          >
            <Typography
              variant="cuerpo"
              component="p"
              sx={{ gridColumn: { movil: "1 / -1", tablet: "auto" }, pt: { tablet: 1 } }}
            >
              {fila.etiqueta}
            </Typography>
            <CampoTexto
              label={textos.kcalDe(fila.etiqueta)}
              value={String(totales[fila.kcal])}
              size="small"
              slotProps={{
                htmlInput: { readOnly: true, "aria-readonly": true, tabIndex: -1 },
                input: {
                  sx: { bgcolor: colores.suave },
                  endAdornment: <Sufijo texto={textos.sufijoKcal} />,
                },
                inputLabel: { shrink: true },
              }}
            />
            <CampoTexto
              {...register(fila.campo)}
              label={textos.gramosDe(fila.etiqueta)}
              size="small"
              error={Boolean(error)}
              helperText={error?.message}
              slotProps={{
                htmlInput: { inputMode: "decimal" },
                input: { endAdornment: <Sufijo texto={textos.sufijoGramos} /> },
                inputLabel: { shrink: true },
              }}
            />
          </Box>
        );
      })}
      <Box
        aria-live="polite"
        sx={{
          display: "grid",
          gridTemplateColumns: COLUMNAS,
          gap: 1.5,
          px: 2,
          py: 1.5,
          bgcolor: colores.suave,
          borderTop: `1px solid ${colores.borde}`,
        }}
      >
        <Typography
          variant="cuerpo"
          component="p"
          sx={{ fontWeight: 800, gridColumn: { movil: "1 / -1", tablet: "auto" } }}
        >
          {textos.total}
        </Typography>
        <Typography variant="cuerpo" component="p" sx={{ fontWeight: 800 }}>
          {textos.totalKcal(totales.kcal)}
        </Typography>
        <Typography variant="cuerpo" component="p" sx={{ fontWeight: 800 }}>
          {textos.totalGramos(sumaMacros(totales))}
        </Typography>
      </Box>
    </Box>
  );
}
