import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { RUTAS } from "@/shared/config/routes";
import { textosComunes } from "@/shared/textos/comunes.textos";

const textos = textosComunes.noEncontrado;

export default function PaginaNoEncontrada() {
  return (
    <Stack
      component="main"
      spacing={2}
      sx={{ alignItems: "center", textAlign: "center", py: 10, px: 2 }}
    >
      <Typography variant="h1">{textos.titulo}</Typography>
      <Typography variant="cuerpo" color="text.secondary">
        {textos.texto}
      </Typography>
      <Button href={RUTAS.inicio} variant="outlined">
        {textos.volver}
      </Button>
    </Stack>
  );
}
