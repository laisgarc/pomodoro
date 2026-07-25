export function DoodleBackground() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id="wobble">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.04"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>

      <path
        d="M -10 22 Q 70 4 150 22 Q 230 40 310 22 Q 390 4 470 22 Q 550 40 630 22 Q 710 4 790 22 Q 870 40 950 22 Q 1030 4 1200 18"
        stroke="#2d1b08"
        strokeWidth="2.5"
        fill="none"
        opacity="0.07"
        filter="url(#wobble)"
      />
      <path
        d="M -10 680 Q 80 660 180 680 Q 280 700 380 680 Q 480 660 600 680 Q 720 700 900 680 Q 1050 660 1200 680"
        stroke="#2d1b08"
        strokeWidth="2.5"
        fill="none"
        opacity="0.07"
        filter="url(#wobble)"
      />

      <text x="4%" y="11%" fontSize="26" opacity="0.2" fill="#f5c842">✦</text>
      <text x="93%" y="7%" fontSize="30" opacity="0.18" fill="#e84141">★</text>
      <text x="90%" y="62%" fontSize="22" opacity="0.16" fill="#4caf7d">✦</text>
      <text x="3%" y="74%" fontSize="26" opacity="0.14" fill="#5b8dd9">★</text>
      <text x="48%" y="4%" fontSize="18" opacity="0.14" fill="#f5c842">✦</text>
      <text x="75%" y="93%" fontSize="20" opacity="0.15" fill="#e84141">✦</text>
      <text x="18%" y="95%" fontSize="22" opacity="0.14" fill="#4caf7d">★</text>
      <text x="5%" y="42%" fontSize="52" opacity="0.07">🍅</text>
      <text x="84%" y="32%" fontSize="44" opacity="0.07">⏰</text>
      <text x="7%" y="91%" fontSize="40" opacity="0.08">☕</text>
      <text x="87%" y="92%" fontSize="36" opacity="0.08">✏️</text>

      <circle cx="14%" cy="54%" r="4" fill="#f5c842" opacity="0.3" />
      <circle cx="82%" cy="47%" r="5" fill="#f5c842" opacity="0.22" />
      <circle cx="96%" cy="18%" r="3" fill="#e84141" opacity="0.25" />
      <path
        d="M 42 500 C 42 478 60 468 72 480 C 84 492 76 510 60 507 C 44 504 39 490 48 479 C 57 468 73 466 83 476"
        stroke="#e84141"
        strokeWidth="2.2"
        fill="none"
        opacity="0.22"
        filter="url(#wobble)"
      />
      <path
        d="M 860 370 L 882 358 L 904 370 L 926 358 L 948 370"
        stroke="#5b8dd9"
        strokeWidth="2.5"
        fill="none"
        opacity="0.22"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#wobble)"
      />
    </svg>
  );
}
