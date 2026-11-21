import { esquemaCamposDemasiadosIntentosDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import { ErrorIngreso } from "../../dominio/error-ingreso";

export function aErrorIngreso(error: unknown): unknown {
  if (!(error instanceof ErrorAplicacion)) return error;
  switch (error.codigo) {
    case "CREDENCIALES_INVALIDAS":
      return new ErrorIngreso("credenciales");
    case "USUARIO_INACTIVO":
      return new ErrorIngreso("inactivo");
    case "DEMASIADOS_INTENTOS": {
      const campos = esquemaCamposDemasiadosIntentosDto.safeParse(error.campos);
      return new ErrorIngreso(
        "bloqueado",
        campos.success ? new Date(campos.data.reintentarEn) : null,
      );
    }
    default:
      return error;
  }
}
