export type MotivoRechazoIngreso = "credenciales" | "inactivo" | "bloqueado";

export class ErrorIngreso extends Error {
  readonly motivo: MotivoRechazoIngreso;
  readonly reintentarEn: Date | null;

  constructor(motivo: MotivoRechazoIngreso, reintentarEn: Date | null = null) {
    super(`Ingreso rechazado: ${motivo}`);
    this.name = "ErrorIngreso";
    this.motivo = motivo;
    this.reintentarEn = motivo === "bloqueado" ? reintentarEn : null;
  }
}
