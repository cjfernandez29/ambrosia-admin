import { Nunito, Outfit } from "next/font/google";

export const fuenteOutfit = Outfit({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--fuente-outfit",
});

export const fuenteNunito = Nunito({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--fuente-nunito",
});
