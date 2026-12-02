import type { ReactNode } from "react";

/**
 * Decorative country motifs (landmarks / signature scenery) used as a
 * watermark. Drawn locally so no external assets or CDN requests are needed.
 */
export function CountryMotif({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  const scene = SCENES[code.toUpperCase()] ?? generic;

  return (
    <svg
      viewBox="0 0 260 140"
      role="presentation"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      {scene}
    </svg>
  );
}

const sun = (cx: number, cy: number, r: number, opacity = "0.5") => (
  <circle cx={cx} cy={cy} r={r} opacity={opacity} />
);

const acacia = (x: number, y: number, scale = 1) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect x="-1.5" y="-26" width="3" height="30" />
    <ellipse cx="0" cy="-28" rx="24" ry="7" />
    <ellipse cx="-12" cy="-34" rx="13" ry="5" opacity="0.75" />
    <ellipse cx="11" cy="-35" rx="12" ry="5" opacity="0.75" />
  </g>
);

const SCENES: Record<string, ReactNode> = {
  // Kilimanjaro + acacia
  TZ: (
    <g>
      {sun(214, 34, 17)}
      <path d="M4 140 L76 44 L102 82 L126 56 L198 140 Z" />
      <path d="M76 44 L88 66 L76 62 L66 70 Z" opacity="0.4" />
      {acacia(46, 140, 1.15)}
      {acacia(150, 140, 0.8)}
    </g>
  ),

  // Pyramids of Giza
  EG: (
    <g>
      {sun(196, 30, 14, "0.45")}
      <path d="M14 140 L82 54 L150 140 Z" />
      <path d="M112 140 L166 78 L220 140 Z" opacity="0.72" />
      <path d="M176 140 L216 92 L256 140 Z" opacity="0.45" />
    </g>
  ),

  // Zuma Rock
  NG: (
    <g>
      {sun(206, 36, 15)}
      <path d="M92 140 Q84 62 132 46 Q180 62 172 140 Z" />
      <path d="M118 140 Q116 96 132 78 Q148 96 146 140 Z" opacity="0.35" />
      {acacia(48, 140, 0.95)}
    </g>
  ),

  // Table Mountain
  ZA: (
    <g>
      {sun(212, 34, 16)}
      <path d="M8 140 L40 86 L108 86 L128 96 L196 96 L232 140 Z" />
      <path d="M40 86 L56 74 L88 74 L108 86 Z" opacity="0.45" />
    </g>
  ),

  // Mount Kenya
  KE: (
    <g>
      {sun(210, 36, 16)}
      <path d="M6 140 L64 52 L86 84 L108 60 L146 104 L170 88 L214 140 Z" />
      <path d="M64 52 L74 70 L64 66 L55 72 Z" opacity="0.4" />
      {acacia(36, 140, 1)}
    </g>
  ),

  // Sahara dunes + palm
  DZ: (
    <g>
      {sun(198, 40, 18)}
      <path d="M0 140 Q46 96 96 110 Q150 124 190 96 Q226 72 260 104 L260 140 Z" />
      <path d="M60 140 L60 96" stroke="currentColor" strokeWidth="3" fill="none" />
      <path
        d="M60 96 Q44 84 30 84 M60 96 Q48 76 38 72 M60 96 Q76 84 90 84 M60 96 Q72 76 82 72"
        stroke="currentColor"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  ),

  // Koutoubia minaret + dunes
  MA: (
    <g>
      <rect x="146" y="44" width="30" height="96" />
      <rect x="139" y="30" width="44" height="14" />
      <rect x="156" y="14" width="10" height="16" />
      {sun(212, 34, 13, "0.4")}
      <circle cx="161" cy="10" r="4" />
      <path d="M0 140 Q50 110 100 122 Q160 136 200 116 Q232 102 260 122 L260 140 Z" opacity="0.85" />
    </g>
  ),

  // Independence Arch
  GH: (
    <g>
      {sun(206, 36, 15)}
      <path
        d="M86 140 L86 88 Q86 52 126 52 Q166 52 166 88 L166 140"
        stroke="currentColor"
        strokeWidth="9"
        fill="none"
      />
      <path d="M126 100 l7 16 h17 l-14 11 5 17 -15 -10 -15 10 5 -17 -14 -11 h17 Z" opacity="0.7" />
    </g>
  ),
};

const generic = (
  <g opacity="0.8">
    {sun(206, 32, 14)}
    <path d="M0 140 L52 82 L84 112 L116 74 L164 118 L196 96 L260 140 Z" />
    <ellipse cx="128" cy="72" rx="46" ry="16" opacity="0.25" />
  </g>
);
