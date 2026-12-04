import { createLucideIcon } from "lucide-react";

// Iconografia da UI: so icones de linha (lucide-react), nunca emoji. Tamanho e traco padrao do
// design/redesign.html (svg 24x24, stroke-width 2, ~18px na tela).
export const TAMANHO_ICONE = 18;
export const TRACO_ICONE = 2;

// O lucide nao tem bola de futebol, de basquete nem de tenis. Estes tres seguem os tracos do
// prototipo e saem pelo createLucideIcon, entao aceitam as mesmas props (size, strokeWidth, className).

export const IconeFutebol = createLucideIcon("Futebol", [
  ["circle", { cx: "12", cy: "12", r: "9", key: "contorno" }],
  ["path", { d: "M12 3a9 9 0 0 0 0 18M3 12h18M12 7l3 2-1 3h-4l-1-3z", key: "gomos" }],
]);

export const IconeBasquete = createLucideIcon("Basquete", [
  ["circle", { cx: "12", cy: "12", r: "9", key: "contorno" }],
  ["path", { d: "M12 3v18M3 12h18M6 6c3 2 3 10 0 12M18 6c-3 2-3 10 0 12", key: "linhas" }],
]);

export const IconeTenis = createLucideIcon("Tenis", [
  ["path", { d: "M18.1 5.9a9 9 0 0 1 0 12.2M5.9 18.1A9 9 0 0 1 5.9 5.9M12 3a9 9 0 0 1 0 18 9 9 0 0 1 0-18z", key: "bola" }],
]);
