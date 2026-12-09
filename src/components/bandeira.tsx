// Bandeiras do cabecalho de liga (.flag do design/redesign.html), em SVG inline. So os paises do feed
// por enquanto; pais sem bandeira mostra so o nome. Aceita o nome em portugues e o do API-Football.

const BANDEIRAS: Record<string, React.ReactNode> = {
  brasil: (
    <>
      <rect width="28" height="20" fill="#009c3b" />
      <polygon points="14,2.5 25.5,10 14,17.5 2.5,10" fill="#ffdf00" />
      <circle cx="14" cy="10" r="4" fill="#002776" />
    </>
  ),
  inglaterra: (
    <>
      <rect width="28" height="20" fill="#fff" />
      <rect x="11.5" width="5" height="20" fill="#ce1124" />
      <rect y="7.5" width="28" height="5" fill="#ce1124" />
    </>
  ),
  frança: (
    <>
      <rect width="28" height="20" fill="#ffffff" />
      <rect width="9.34" height="20" fill="#0055a4" />
      <rect x="18.66" width="9.34" height="20" fill="#ef4135" />
    </>
  ),
  itália: (
    <>
      <rect width="28" height="20" fill="#ffffff" />
      <rect width="9.34" height="20" fill="#009246" />
      <rect x="18.66" width="9.34" height="20" fill="#ce2b37" />
    </>
  ),
  espanha: (
    <>
      <rect width="28" height="20" fill="#aa151b" />
      <rect y="5" width="28" height="10" fill="#f1bf00" />
    </>
  ),
};
const SINONIMOS: Record<string, string> = {
  brazil: "brasil",
  england: "inglaterra",
  france: "frança",
  franca: "frança",
  italy: "itália",
  italia: "itália",
  spain: "espanha",
};

export function Bandeira({ pais }: { pais: string | null }) {
  const nome = (pais ?? "").trim().toLowerCase();
  const desenho = BANDEIRAS[SINONIMOS[nome] ?? nome];
  if (!desenho) return null;
  return (
    <span aria-hidden className="inline-block h-[11px] w-4 shrink-0 overflow-hidden rounded-[2px] leading-none shadow-[0_0_0_1px_#0005]">
      <svg viewBox="0 0 28 20" preserveAspectRatio="none" className="block size-full">
        {desenho}
      </svg>
    </span>
  );
}
