interface OpcionesError {
  cause?: unknown;
  campos?: Record<string, string>;
}

interface OpcionesErrorValidacion extends OpcionesError {
  codigo?: string;
}

export class ErrorAplicacion extends Error {
  readonly codigo: string;
  readonly campos?: Readonly<Record<string, string>>;

  constructor(codigo: string, mensaje: string, opciones?: OpcionesError) {
    super(mensaje, opciones);
    this.name = "ErrorAplicacion";
    this.codigo = codigo;
    if (opciones?.campos) this.campos = Object.freeze({ ...opciones.campos });
  }
}

export class ErrorValidacion extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesErrorValidacion) {
    super(opciones?.codigo ?? "VALIDACION", mensaje, opciones);
    this.name = "ErrorValidacion";
  }
}

export class ErrorNoEncontrado extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("NO_ENCONTRADO", mensaje, opciones);
    this.name = "ErrorNoEncontrado";
  }
}

export class ErrorConflicto extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("CONFLICTO", mensaje, opciones);
    this.name = "ErrorConflicto";
  }
}

export class ErrorNoAutenticado extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("NO_AUTENTICADO", mensaje, opciones);
    this.name = "ErrorNoAutenticado";
  }
}

export class ErrorSinPermiso extends ErrorAplicacion {
  constructor(mensaje: string, opciones?: OpcionesError) {
    super("SIN_PERMISO", mensaje, opciones);
    this.name = "ErrorSinPermiso";
  }
}
