import type { Configuracion } from "../../dominio/configuracion";
import type { RepositorioConfiguracion } from "../../dominio/repositorio-configuracion";

export function crearConfiguracionDePrueba(): Configuracion {
  return {
    pedidos: { horaInicio: "08:00", horaFin: "11:00", entregaInmediataMin: "35-45" },
    franjas: [
      { id: "franja-1200", inicio: "12:00", fin: "12:30", activa: true },
      { id: "franja-1400", inicio: "14:00", fin: "14:30", activa: false },
    ],
    zonas: [
      { id: "zona-chiclayo", nombre: "Chiclayo (cercado)", costoCentimos: 500, activa: true },
    ],
    puntosRecojo: [
      { id: "recojo-1", nombre: "Local Ambrosía", direccion: "Centro", estado: "activo" },
    ],
    metodosPago: [{ id: "yape", nombre: "Yape", nota: "Con captura.", activo: true }],
  };
}

export interface RepositorioConfiguracionFake extends RepositorioConfiguracion {
  guardada: Configuracion;
  llamadas: string[];
}

function conIds<T extends { id?: string | undefined }>(
  items: readonly T[],
  prefijo: string,
): (T & { id: string })[] {
  return items.map((item, indice) => ({ ...item, id: item.id ?? `${prefijo}-nuevo-${indice}` }));
}

export function crearRepositorioConfiguracionFake(
  inicial: Configuracion = crearConfiguracionDePrueba(),
): RepositorioConfiguracionFake {
  const fake: RepositorioConfiguracionFake = {
    guardada: inicial,
    llamadas: [],
    async obtener() {
      fake.llamadas.push("obtener");
      return fake.guardada;
    },
    async guardarPedidos(pedidos) {
      fake.llamadas.push("pedidos");
      fake.guardada = { ...fake.guardada, pedidos };
      return fake.guardada;
    },
    async guardarFranjas(franjas) {
      fake.llamadas.push("franjas");
      fake.guardada = { ...fake.guardada, franjas: conIds(franjas, "franja") };
      return fake.guardada;
    },
    async guardarZonas(zonas) {
      fake.llamadas.push("zonas");
      fake.guardada = { ...fake.guardada, zonas: conIds(zonas, "zona") };
      return fake.guardada;
    },
    async guardarPuntosRecojo(puntosRecojo) {
      fake.llamadas.push("puntos");
      fake.guardada = { ...fake.guardada, puntosRecojo: conIds(puntosRecojo, "recojo") };
      return fake.guardada;
    },
    async guardarMetodosPago(metodosPago) {
      fake.llamadas.push("metodos");
      fake.guardada = { ...fake.guardada, metodosPago: conIds(metodosPago, "metodo") };
      return fake.guardada;
    },
  };
  return fake;
}
