import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ChefHat, Truck, Wallet, type LucideIcon } from "lucide-react";
import { Icono, LogoAmbrosia, TextoResaltado, type ColorIcono } from "@/shared/componentes";
import { colores, radios, sombras } from "@/styles";
import { textosAutenticacion } from "./autenticacion.textos";

const textos = textosAutenticacion.bienvenida;

interface Vineta {
  icono: LucideIcon;
  fondo: keyof typeof colores;
  color: ColorIcono;
  texto: string;
}

const VINETAS: readonly Vineta[] = [
  { icono: Wallet, fondo: "fondoMiel", color: "iconoMiel", texto: textos.vinetas.pagos },
  { icono: ChefHat, fondo: "fondoHoja", color: "iconoHoja", texto: textos.vinetas.cocina },
  { icono: Truck, fondo: "blanco", color: "verdeBosque", texto: textos.vinetas.entregas },
];

export function PanelBienvenida() {
  return (
    <Box
      component="section"
      sx={{
        display: { movil: "none", tablet: "flex" },
        flexDirection: "column",
        justifyContent: "center",
        backgroundColor: colores.fondoIngreso,
        px: { tablet: "40px", escritorio: "64px", escritorioAmplio: "88px" },
        py: { tablet: "40px", escritorio: "56px" },
      }}
    >
      <Stack spacing={{ tablet: 3, escritorio: 3.5 }} sx={{ maxWidth: 520, mx: "auto" }}>
        <LogoAmbrosia variante="completo" ancho={150} prioridad />

        <Typography variant="heroe" component="p" sx={{ color: colores.verdeBosque }}>
          {textos.heroeAntes} <TextoResaltado>{textos.heroeResaltado}</TextoResaltado>
        </Typography>

        <Typography variant="cuerpo" sx={{ color: colores.textoSuave }}>
          {textos.texto}
        </Typography>

        <Stack component="ul" spacing={1.5} sx={{ listStyle: "none", m: 0, p: 0 }}>
          {VINETAS.map(({ icono, fondo, color, texto }) => (
            <Box
              component="li"
              key={texto}
              sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: `${radios.cuadroIcono}px`,
                  backgroundColor: colores[fondo],
                  boxShadow: fondo === "blanco" ? sombras.tarjeta : "none",
                }}
              >
                <Icono icono={icono} color={color} />
              </Box>
              <Typography variant="destacado" component="span" sx={{ color: colores.verdeBosque }}>
                {texto}
              </Typography>
            </Box>
          ))}
        </Stack>

        <Typography variant="etiqueta" component="p" sx={{ color: colores.textoSuave }}>
          {textos.pie}
        </Typography>
      </Stack>
    </Box>
  );
}
