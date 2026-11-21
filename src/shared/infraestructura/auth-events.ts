type Oyente = () => void;

const oyentes = new Set<Oyente>();

export function avisarNoAutenticado(): void {
  for (const oyente of Array.from(oyentes)) oyente();
}

export function escucharNoAutenticado(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
