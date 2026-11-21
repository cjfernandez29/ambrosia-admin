export const textosAutenticacion = {
  metadata: {
    ingresar: "Ingresar · Ambrosía Admin",
  },
  bienvenida: {
    heroeAntes: "Pedidos, pagos y cocina",
    heroeResaltado: "en un solo lugar.",
    texto:
      "Las porciones llegan calculadas en gramos desde la app: tú confirmas el pago y la cocina sirve el plato exacto.",
    vinetas: {
      pagos: "Pagos por Yape, Plin o transferencia, confirmados a mano",
      cocina: "Cocina con la porción exacta de cada cliente en gramos",
      entregas: "Entregas asignadas a cada repartidor",
    },
    pie: "Chiclayo · Solo para el equipo de Ambrosía",
  },
  formulario: {
    titulo: "Ingresar",
    texto: "Entra con el correo y la contraseña de tu usuario.",
    correo: "Correo",
    contrasena: "Contraseña",
    mostrarContrasena: "Mostrar contraseña",
    ocultarContrasena: "Ocultar contraseña",
    entrar: "Entrar",
    errores: {
      correoObligatorio: "Escribe tu correo.",
      correoInvalido: "Escribe un correo válido, por ejemplo nombre@ambrosia.com.",
      contrasenaObligatoria: "Escribe tu contraseña.",
      contrasenaLarga: "La contraseña es demasiado larga.",
    },
    rechazo: {
      credenciales: "Correo o contraseña incorrectos.",
      inactivo: "Tu usuario está desactivado. Habla con el administrador.",
      bloqueadoTitulo: "Ingreso",
      bloqueado: (hora: string) =>
        `Hubo demasiados intentos fallidos con este correo. Vuelve a intentarlo a las ${hora}.`,
      bloqueadoSinHora:
        "Hubo demasiados intentos fallidos con este correo. Vuelve a intentarlo en 15 minutos.",
      general: "No pudimos ingresar. Inténtalo de nuevo.",
    },
  },
  guardas: {
    verificando: "Verificando tu sesión",
  },
  sesionTerminada: "Tu sesión terminó. Vuelve a ingresar.",
  roles: {
    administrador: "Administrador · Nutricionista",
    cocinero: "Cocinero",
    repartidor: "Repartidor",
  },
} as const;
