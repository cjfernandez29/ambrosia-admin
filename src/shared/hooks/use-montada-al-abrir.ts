"use client";

import { useState } from "react";

export function useMontadaAlAbrir(abierta: boolean): boolean {
  const [montada, setMontada] = useState(abierta);
  if (abierta && !montada) setMontada(true);
  return montada || abierta;
}
