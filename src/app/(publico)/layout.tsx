import type { ReactNode } from "react";
import { RequiereInvitado } from "@/modulos/autenticacion";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  return <RequiereInvitado>{children}</RequiereInvitado>;
}
