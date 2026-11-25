"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { textosAutenticacion, useSesion } from "@/modulos/autenticacion";
import {
  AvatarIniciales,
  ContenedorPantalla,
  EncabezadoConFecha,
  Tarjeta,
} from "@/shared/componentes";
import { colores } from "@/styles";
import { FormularioContrasena } from "./formulario-contrasena";
import { textosMiPerfil } from "./mi-perfil.textos";

const textos = textosMiPerfil;

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Box component="div" sx={{ display: "grid", gap: 0.25, minWidth: 0 }}>
      <Typography component="dt" variant="etiquetaAdmin" sx={{ color: colores.textoSuave }}>
        {etiqueta}
      </Typography>
      <Typography component="dd" variant="destacado" sx={{ m: 0, overflowWrap: "anywhere" }}>
        {valor}
      </Typography>
    </Box>
  );
}

export function PantallaMiPerfil() {
  const { usuario } = useSesion();
  if (!usuario) return null;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box
        sx={{
          display: "grid",
          gap: 2,
          alignItems: "start",
          gridTemplateColumns: { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" },
        }}
      >
        <Tarjeta component="section">
          <Typography variant="h2" component="h2" sx={{ mb: 2 }}>
            {textos.datos.titulo}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
            <AvatarIniciales iniciales={usuario.iniciales} tamano={68} />
            <Typography variant="h3" component="p">
              {usuario.nombre}
            </Typography>
          </Box>
          <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.5 }}>
            <Dato etiqueta={textos.datos.nombre} valor={usuario.nombre} />
            <Dato etiqueta={textos.datos.correo} valor={usuario.correo} />
            <Dato etiqueta={textos.datos.rol} valor={textosAutenticacion.roles[usuario.rol]} />
          </Box>
          <Typography variant="cuerpo" component="p" sx={{ mt: 2, color: colores.textoSuave }}>
            {textos.datos.ayuda}
          </Typography>
        </Tarjeta>
        <FormularioContrasena />
      </Box>
    </ContenedorPantalla>
  );
}
