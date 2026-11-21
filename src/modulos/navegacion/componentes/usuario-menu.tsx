import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { textosAutenticacion, type UsuarioSesion } from "@/modulos/autenticacion";
import { AvatarIniciales } from "@/shared/componentes";
import { colores } from "@/styles";

export function UsuarioMenu({ usuario }: { usuario: UsuarioSesion }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
      <AvatarIniciales iniciales={usuario.iniciales} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="destacado" component="p" noWrap>
          {usuario.nombre}
        </Typography>
        <Typography component="p" noWrap sx={{ fontSize: 12, color: colores.textoSuave }}>
          {textosAutenticacion.roles[usuario.rol]}
        </Typography>
      </Box>
    </Box>
  );
}
