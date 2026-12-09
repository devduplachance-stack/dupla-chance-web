import { createLucideIcon } from "lucide-react";

// Iconografia da UI: so icones de linha (lucide-react), nunca emoji. Tamanho e traco padrao do
// design/redesign.html (svg 24x24, stroke-width 2, ~18px na tela).
export const TAMANHO_ICONE = 18;
export const TRACO_ICONE = 2;

// O lucide nao tem bola de futebol, de basquete, de tenis nem de futebol americano. Estes seguem os tracos do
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

export const IconeFutebolAmericano = createLucideIcon("FutebolAmericano", [
  ["path", { d: "M4.6 19.4C3.2 14.9 5 9.4 8.3 6.3s9.6-4.5 11.1-1.7c1.4 2.8-.1 8.4-3.4 11.6s-8.6 4.6-11.4 3.2z", key: "bola" }],
  ["path", { d: "M9.5 14.5l5-5M10.5 11.5l2 2M12.5 9.5l2 2M8.5 13.5l2 2", key: "costura" }],
]);
