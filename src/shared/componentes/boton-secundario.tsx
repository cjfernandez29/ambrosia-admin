import { BotonMarca, type PropsBoton } from "./boton-principal";

export function BotonSecundario(props: PropsBoton) {
  return <BotonMarca variante="outlined" {...props} />;
}
