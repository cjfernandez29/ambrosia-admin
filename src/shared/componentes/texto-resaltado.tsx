import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { coloresTransparentes } from "@/styles";

export function TextoResaltado({ children }: { children: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        background: `linear-gradient(transparent 56%, ${coloresTransparentes.mielResaltado} 56% 92%, transparent 92%)`,
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
      }}
    >
      {children}
    </Box>
  );
}
