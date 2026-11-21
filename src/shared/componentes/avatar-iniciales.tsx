import Avatar from "@mui/material/Avatar";

export interface PropsAvatarIniciales {
  iniciales: string;
  tamano?: 68 | 40;
}

export function AvatarIniciales({ iniciales, tamano = 40 }: PropsAvatarIniciales) {
  return (
    <Avatar aria-hidden sx={{ width: tamano, height: tamano, fontSize: Math.round(tamano * 0.38) }}>
      {iniciales.slice(0, 2).toUpperCase()}
    </Avatar>
  );
}
