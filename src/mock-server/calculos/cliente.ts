import type { ClienteFichaDto, ClienteResumenDto } from "@/api";

export function calcularImc(tallaCm: number, pesoKg: number): number {
  const metros = tallaCm / 100;
  return Math.round((pesoKg / (metros * metros)) * 10) / 10;
}

interface DatosCliente extends Omit<ClienteFichaDto, "imc"> {
  comentarios: unknown;
  historial: unknown;
}

export function aResumen(cliente: DatosCliente): ClienteResumenDto {
  return {
    id: cliente.id,
    nombre: cliente.nombre,
    registradoEn: cliente.registradoEn,
    edad: cliente.edad,
    imc: calcularImc(cliente.tallaCm, cliente.pesoKg),
    objetivo: cliente.objetivo,
    ultimoPedidoEn: cliente.ultimoPedidoEn,
    controlHoy: cliente.controlHoy,
  };
}

export function aFicha(cliente: DatosCliente): ClienteFichaDto {
  return {
    ...aResumen(cliente),
    sexo: cliente.sexo,
    tallaCm: cliente.tallaCm,
    pesoKg: cliente.pesoKg,
    comidasPorDia: cliente.comidasPorDia,
    alergias: [...cliente.alergias],
    noMeGusta: [...cliente.noMeGusta],
  };
}
