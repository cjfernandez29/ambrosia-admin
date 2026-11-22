import type { ReactNode } from "react";
import { RequiereSesion } from "@/modulos/autenticacion";
import { EstructuraConContadores } from "./estructura-con-contadores";

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <RequiereSesion>
      <EstructuraConContadores>{children}</EstructuraConContadores>
    </RequiereSesion>
  );
}
