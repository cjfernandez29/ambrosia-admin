import { TriangleAlert } from "lucide-react";
import { AvisoBloqueo, BloqueAviso } from "@/shared/componentes";
import { formatearHoraLima } from "@/shared/utils/dates";
import { ErrorIngreso } from "../dominio/error-ingreso";
import { textosAutenticacion } from "./autenticacion.textos";

const textos = textosAutenticacion.formulario.rechazo;

export function AvisoRechazoIngreso({ error }: { error: Error }) {
  if (error instanceof ErrorIngreso && error.motivo === "bloqueado") {
    const texto = error.reintentarEn
      ? textos.bloqueado(formatearHoraLima(error.reintentarEn))
      : textos.bloqueadoSinHora;
    return <AvisoBloqueo titulo={textos.bloqueadoTitulo} texto={texto} />;
  }
  const mensaje =
    error instanceof ErrorIngreso
      ? error.motivo === "inactivo"
        ? textos.inactivo
        : textos.credenciales
      : textos.general;
  return (
    <BloqueAviso variante="aviso" icono={TriangleAlert}>
      {mensaje}
    </BloqueAviso>
  );
}
