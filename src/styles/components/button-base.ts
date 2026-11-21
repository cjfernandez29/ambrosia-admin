import type { Components, Theme } from "@mui/material/styles";
import Link from "next/link";

export const botonBase: Components<Theme>["MuiButtonBase"] = {
  defaultProps: {
    LinkComponent: Link,
  },
};
