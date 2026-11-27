import { Nunito, Outfit } from "next/font/google";

export const fuenteOutfit = Outfit({
  subsets: ["latin"],
  weight: ["600", "800"],
  display: "swap",
  variable: "--fuente-outfit",
});

export const fuenteNunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--fuente-nunito",
});
