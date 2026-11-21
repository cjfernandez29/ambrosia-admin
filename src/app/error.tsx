"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { RotateCcw } from "lucide-react";
import { textosComunes } from "@/shared/textos/comunes.textos";

const textos = textosComunes.error;

export default function PaginaError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
      <Button variant="outlined" onClick={reset} startIcon={<RotateCcw strokeWidth={1.9} />}>
        {textos.reintentar}
      </Button>
    </Stack>
  );
}
