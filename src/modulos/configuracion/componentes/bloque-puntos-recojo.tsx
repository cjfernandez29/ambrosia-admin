import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Pastilla, Tarjeta } from "@/shared/componentes";
import type { PuntoRecojo } from "../dominio/configuracion";
import { textosConfiguracion } from "./configuracion.textos";

const textos = textosConfiguracion.puntosRecojo;

export function BloquePuntosRecojo({ puntos }: { puntos: readonly PuntoRecojo[] }) {
  return (
    <Tarjeta component="section">
      <Box role="group" aria-labelledby="titulo-puntos-recojo" sx={{ display: "grid", gap: 2 }}>
        <Box>
          <Typography id="titulo-puntos-recojo" variant="h2" component="h2">
            {textos.titulo}
          </Typography>
          <Typography variant="cuerpo" component="p" sx={{ mt: 0.5 }}>
            {textos.texto}
          </Typography>
        </Box>
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.25 }}>
          {puntos.map((punto) => (
            <Box
              component="li"
              key={punto.id}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}
            >
              <Box sx={{ flex: 1, minWidth: 160 }}>
                <Typography variant="textoTabla" component="p">
                  {punto.nombre}
                </Typography>
                <Typography variant="etiqueta" component="p">
                  {punto.direccion}
                </Typography>
              </Box>
              <Pastilla variante={punto.estado === "activo" ? "info" : "macro"}>
                {punto.estado === "activo" ? textos.activo : textos.proximamente}
              </Pastilla>
            </Box>
          ))}
        </Box>
      </Box>
    </Tarjeta>
  );
}
