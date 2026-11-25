"use client";

import { Plus } from "lucide-react";
import { BotonSecundario } from "@/shared/componentes";

export interface PropsBotonAgregar {
  texto: string;
  deshabilitado?: boolean;
  alAgregar: () => void;
}

export function BotonAgregar({ texto, deshabilitado = false, alAgregar }: PropsBotonAgregar) {
  return (
    <BotonSecundario icono={Plus} deshabilitado={deshabilitado} onClick={alAgregar}>
      {texto}
    </BotonSecundario>
  );
}
