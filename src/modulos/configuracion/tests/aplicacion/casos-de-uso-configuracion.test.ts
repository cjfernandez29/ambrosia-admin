import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { guardarFranjas } from "../../aplicacion/guardar-franjas";
import { guardarHorarioPedidos } from "../../aplicacion/guardar-horario-pedidos";
import { guardarMetodosPago } from "../../aplicacion/guardar-metodos-pago";
import { guardarZonas } from "../../aplicacion/guardar-zonas";
import { obtenerConfiguracion } from "../../aplicacion/obtener-configuracion";
import { crearRepositorioConfiguracionFake } from "../fakes/repositorio-configuracion-fake";

describe("casos de uso de configuración", () => {
  it("obtenerConfiguracion lee del repositorio", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    expect(await obtenerConfiguracion(repositorio)).toBe(repositorio.guardada);
  });

  it("guardarHorarioPedidos guarda un horario válido", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    const horario = { horaInicio: "07:00", horaFin: "10:30", entregaInmediataMin: "25-35" };
    const resultado = await guardarHorarioPedidos(repositorio, horario);
    expect(resultado.pedidos).toEqual(horario);
  });

  it("guardarHorarioPedidos no llama al repositorio si el horario es inválido", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    await expect(
      guardarHorarioPedidos(repositorio, {
        horaInicio: "11:00",
        horaFin: "08:00",
        entregaInmediataMin: "35-45",
      }),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual([]);
  });

  it("guardarFranjas exige una franja activa", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    await expect(
      guardarFranjas(repositorio, [{ id: "f", inicio: "12:00", fin: "12:30", activa: false }]),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await guardarFranjas(repositorio, [{ id: "f", inicio: "12:00", fin: "12:30", activa: true }]);
    expect(repositorio.llamadas).toEqual(["franjas"]);
  });

  it("guardarZonas valida el costo", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    await expect(
      guardarZonas(repositorio, [{ id: "z", nombre: "Zona", costoCentimos: 9999, activa: true }]),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await guardarZonas(repositorio, [
      { id: "z", nombre: "Zona", costoCentimos: 700, activa: true },
    ]);
    expect(repositorio.guardada.zonas[0]?.costoCentimos).toBe(700);
  });

  it("guardarMetodosPago exige un método activo", async () => {
    const repositorio = crearRepositorioConfiguracionFake();
    await expect(
      guardarMetodosPago(repositorio, [{ id: "yape", nombre: "Yape", nota: "", activo: false }]),
    ).rejects.toBeInstanceOf(ErrorValidacion);
    await guardarMetodosPago(repositorio, [{ id: "plin", nombre: "Plin", nota: "", activo: true }]);
    expect(repositorio.llamadas).toEqual(["metodos"]);
  });
});
