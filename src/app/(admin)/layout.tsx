import type { ReactNode } from "react";
import { RequiereSesion } from "@/modulos/autenticacion";
import { EstructuraAdmin } from "@/modulos/navegacion";
import { ContadoresDelMenu } from "./contadores-del-menu";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <RequiereSesion>
      <ContadoresDelMenu>
        <EstructuraAdmin>{children}</EstructuraAdmin>
      </ContadoresDelMenu>
    </RequiereSesion>
  );
}
