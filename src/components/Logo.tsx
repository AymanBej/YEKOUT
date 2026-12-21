type Props = { className?: string; withWord?: boolean; light?: boolean };

// Pierre facettée Yekout (même dessin que le kit d'identité visuelle).
export function Gem({ className = "h-8 w-8", light = false }: { className?: string; light?: boolean }) {
  const gem = light ? "#6f8faf" : "#4a6a8c";
  const line = light ? "#dce6f0" : "#9db0c4";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <polygon points="30,12 70,12 90,38 50,92 10,38" fill={gem} />
      <polygon points="30,12 50,12 40,38" fill="#8aa6c2" />
      <polygon points="50,12 70,12 60,38" fill="#8aa6c2" />
      <polygon points="40,38 60,38 50,92" fill="#8aa6c2" />
      <polyline points="10,38 90,38" fill="none" stroke={line} strokeWidth="3" />
      <polygon points="30,12 70,12 90,38 50,92 10,38" fill="none" stroke={line} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className = "", withWord = true, light = false }: Props) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Gem className="h-8 w-8" light={light} />
      {withWord && (
        <span
          className={`font-titre text-2xl font-semibold tracking-[0.2em] ${light ? "text-yk-ciel" : "text-yk-nuit"}`}
          style={{ fontFamily: "var(--font-titre)" }}
        >
          YEKOUT
        </span>
      )}
    </span>
  );
}
