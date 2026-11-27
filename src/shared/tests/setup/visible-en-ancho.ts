function aplicaEnAncho(textoMedio: string, ancho: number): boolean {
  const minimo = /min-width:\s*([\d.]+)px/.exec(textoMedio);
  const maximo = /max-width:\s*([\d.]+)px/.exec(textoMedio);
  if (minimo && ancho < Number(minimo[1])) return false;
  if (maximo && ancho > Number(maximo[1])) return false;
  return true;
}

function reglasDeEstilo(reglas: CSSRuleList, ancho: number): CSSStyleRule[] {
  const resultado: CSSStyleRule[] = [];
  for (const regla of Array.from(reglas)) {
    if (regla instanceof CSSMediaRule) {
      if (aplicaEnAncho(regla.media.mediaText, ancho)) {
        resultado.push(...reglasDeEstilo(regla.cssRules, ancho));
      }
    } else if (regla instanceof CSSStyleRule) {
      resultado.push(regla);
    }
  }
  return resultado;
}

function displayEnAncho(elemento: Element, reglas: readonly CSSStyleRule[]): string | null {
  let valor: string | null = null;
  for (const regla of reglas) {
    let coincide = false;
    try {
      coincide = elemento.matches(regla.selectorText);
    } catch {
      coincide = false;
    }
    const display = regla.style.getPropertyValue("display");
    if (coincide && display) valor = display;
  }
  return valor;
}

export function visibleEnAncho(elemento: Element, ancho: number): boolean {
  const reglas = Array.from(document.styleSheets).flatMap((hoja) =>
    reglasDeEstilo(hoja.cssRules, ancho),
  );
  for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
    if (displayEnAncho(actual, reglas) === "none") return false;
  }
  return true;
}
