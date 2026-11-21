import Box from "@mui/material/Box";
import Radio from "@mui/material/Radio";
import Typography from "@mui/material/Typography";
import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { colores, radios, sombras } from "@/styles";
import { Icono } from "./icono";

export interface PropsTarjetaOpcionRadio {
  valor: string;
  nombre: string;
  titulo: string;
  descripcion?: string;
  icono: LucideIcon;
  seleccionada: boolean;
  onSeleccionar: (valor: string) => void;
  deshabilitada?: boolean;
}

export function TarjetaOpcionRadio({
  valor,
  nombre,
  titulo,
  descripcion,
  icono,
  seleccionada,
  onSeleccionar,
  deshabilitada = false,
}: PropsTarjetaOpcionRadio) {
  const idDescripcion = useId();

  return (
    <Box
      component="label"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.75,
        p: 2,
        minHeight: 72,
        cursor: deshabilitada ? "not-allowed" : "pointer",
        opacity: deshabilitada ? 0.55 : 1,
        borderRadius: `${radios.tarjeta}px`,
        backgroundColor: colores.superficie,
        border: `2px solid ${seleccionada ? colores.verdeBosque : colores.borde}`,
        boxShadow: sombras.tarjeta,
        transition: "border-color .15s ease",
        "&:has(input:focus-visible)": {
          outline: `3px solid ${colores.verdeHoja}`,
          outlineOffset: 2,
        },
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
          borderRadius: `${radios.campo}px`,
          backgroundColor: seleccionada ? colores.fondoPrecio : colores.suave,
          color: colores.verdeBosque,
        }}
      >
        <Icono icono={icono} tamano={22} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="destacado" component="span" sx={{ display: "block" }}>
          {titulo}
        </Typography>
        {descripcion ? (
          <Typography
            id={idDescripcion}
            variant="etiqueta"
            component="span"
            sx={{ display: "block", color: colores.textoSuave, fontWeight: 600 }}
          >
            {descripcion}
          </Typography>
        ) : null}
      </Box>
      <Radio
        value={valor}
        name={nombre}
        checked={seleccionada}
        disabled={deshabilitada}
        onChange={() => onSeleccionar(valor)}
        slotProps={{
          input: { "aria-describedby": descripcion ? idDescripcion : undefined },
        }}
      />
    </Box>
  );
}
