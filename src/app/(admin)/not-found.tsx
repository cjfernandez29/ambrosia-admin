import { SearchX } from "lucide-react";
import { BotonSecundario, ContenedorPantalla, EstadoVacio } from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { textosComunes } from "@/shared/textos/comunes.textos";

const textos = textosComunes.noEncontrado;

export default function PaginaNoEncontradaAdmin() {
  return (
    <ContenedorPantalla>
      <EstadoVacio
        icono={SearchX}
        titulo={textos.titulo}
        texto={textos.texto}
        accion={<BotonSecundario href={RUTAS.inicio}>{textos.volver}</BotonSecundario>}
      />
    </ContenedorPantalla>
  );
}
