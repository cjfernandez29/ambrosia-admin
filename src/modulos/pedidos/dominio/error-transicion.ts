export class ErrorTransicionInvalida extends Error {
  constructor() {
    super("El pedido no puede pasar a ese estado desde el actual.");
    this.name = "ErrorTransicionInvalida";
  }
}
