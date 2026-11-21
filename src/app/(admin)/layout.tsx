import type { ReactNode } from "react";
import { RequiereSesion } from "@/modulos/autenticacion";
import { EstructuraAdmin } from "@/modulos/navegacion";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <RequiereSesion>
      <EstructuraAdmin contadores={null}>{children}</EstructuraAdmin>
    </RequiereSesion>
  );
}
