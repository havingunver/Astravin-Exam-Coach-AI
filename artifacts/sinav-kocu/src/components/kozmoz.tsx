type KozmozExpression = "normal" | "happy" | "thinking" | "celebrating";

interface KozmozProps {
  expression?: KozmozExpression;
  size?: number;
  className?: string;
  animate?: boolean;
}

export function Kozmoz({ expression = "normal", size = 80, className = "", animate = true }: KozmozProps) {
  const id = `kozmoz-${expression}-${Math.random().toString(36).slice(2, 7)}`;

  const eyes = {
    normal: (
      <>
        <circle cx="38" cy="50" r="10" fill="#0a0012" />
        <circle cx="62" cy="50" r="10" fill="#0a0012" />
        <circle cx="38" cy="50" r="7" fill="#1a0040" />
        <circle cx="62" cy="50" r="7" fill="#1a0040" />
        <circle cx="38" cy="50" r="4" fill="#a855f7" />
        <circle cx="62" cy="50" r="4" fill="#a855f7" />
        <circle cx="40" cy="48" r="1.5" fill="white" />
        <circle cx="64" cy="48" r="1.5" fill="white" />
      </>
    ),
    happy: (
      <>
        <circle cx="38" cy="50" r="10" fill="#0a0012" />
        <circle cx="62" cy="50" r="10" fill="#0a0012" />
        <path d="M31 50 Q38 57 45 50" stroke="#FFD700" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M55 50 Q62 57 69 50" stroke="#FFD700" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="36" cy="48" r="1.5" fill="white" />
        <circle cx="60" cy="48" r="1.5" fill="white" />
        <text x="38" y="53" textAnchor="middle" fontSize="10" fill="#FFD700">★</text>
        <text x="62" y="53" textAnchor="middle" fontSize="10" fill="#FFD700">★</text>
      </>
    ),
    thinking: (
      <>
        <circle cx="38" cy="50" r="10" fill="#0a0012" />
        <circle cx="62" cy="50" r="10" fill="#0a0012" />
        <circle cx="38" cy="48" r="5" fill="#a855f7" />
        <circle cx="62" cy="48" r="5" fill="#a855f7" />
        <circle cx="39" cy="46" r="1.5" fill="white" />
        <circle cx="63" cy="46" r="1.5" fill="white" />
        <text x="76" y="38" textAnchor="middle" fontSize="9" fill="#FFD700" fontWeight="bold">?</text>
        <line x1="68" y1="38" x2="73" y2="36" stroke="#FFD700" strokeWidth="1.5" />
      </>
    ),
    celebrating: (
      <>
        <circle cx="38" cy="50" r="10" fill="#0a0012" />
        <circle cx="62" cy="50" r="10" fill="#0a0012" />
        <path d="M31 50 Q38 58 45 50" stroke="#FFD700" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M55 50 Q62 58 69 50" stroke="#FFD700" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="36" cy="47" r="2" fill="#FFD700" />
        <circle cx="60" cy="47" r="2" fill="#FFD700" />
        {/* Confetti */}
        <circle cx="20" cy="28" r="2.5" fill="#FFD700" opacity="0.8" />
        <circle cx="80" cy="24" r="2" fill="#a855f7" opacity="0.8" />
        <rect x="15" y="42" width="4" height="4" rx="1" fill="#FFD700" opacity="0.7" transform="rotate(30 17 44)" />
        <rect x="83" y="38" width="4" height="4" rx="1" fill="#a855f7" opacity="0.7" transform="rotate(-20 85 40)" />
        <text x="14" y="30" fontSize="10">✦</text>
        <text x="80" y="30" fontSize="8">✦</text>
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animate ? "kozmoz-float" : ""} ${className}`}
      style={{ overflow: "visible" }}
    >
      <defs>
        <radialGradient id={`bg-${id}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="60%" stopColor="#4B0082" />
          <stop offset="100%" stopColor="#2d0057" />
        </radialGradient>
        <radialGradient id={`belly-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5f0ff" />
          <stop offset="100%" stopColor="#ddd6fe" />
        </radialGradient>
        <radialGradient id={`eye-ring-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFD700" />
          <stop offset="100%" stopColor="#d4a800" />
        </radialGradient>
        <filter id={`glow-${id}`}>
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* Ear tufts */}
      <path d="M28 32 L22 14 L36 26 Z" fill={`url(#bg-${id})`} />
      <path d="M72 32 L78 14 L64 26 Z" fill={`url(#bg-${id})`} />
      <path d="M29 30 L24 16 L35 26 Z" fill="#7c3aed" opacity="0.5" />
      <path d="M71 30 L76 16 L65 26 Z" fill="#7c3aed" opacity="0.5" />

      {/* Main body/head */}
      <ellipse cx="50" cy="72" rx="28" ry="32" fill={`url(#bg-${id})`} />
      <ellipse cx="50" cy="46" rx="30" ry="28" fill={`url(#bg-${id})`} />

      {/* Robot panel lines */}
      <rect x="38" y="80" width="24" height="2" rx="1" fill="#7c3aed" opacity="0.6" />
      <rect x="42" y="86" width="16" height="2" rx="1" fill="#7c3aed" opacity="0.4" />

      {/* Belly */}
      <ellipse cx="50" cy="82" rx="15" ry="14" fill={`url(#belly-${id})`} />

      {/* Eye rings (gold) */}
      <circle cx="38" cy="50" r="13" fill={`url(#eye-ring-${id})`} opacity="0.9" />
      <circle cx="62" cy="50" r="13" fill={`url(#eye-ring-${id})`} opacity="0.9" />
      <circle cx="38" cy="50" r="11.5" fill="#2d0057" />
      <circle cx="62" cy="50" r="11.5" fill="#2d0057" />

      {/* Eyes (expression-specific) */}
      <g className={animate ? "kozmoz-blink" : ""} style={{ transformOrigin: "50px 50px" }}>
        {eyes[expression]}
      </g>

      {/* Beak */}
      <path d="M47 62 L50 67 L53 62 Z" fill="#FFD700" />

      {/* Antenna */}
      <line x1="50" y1="18" x2="50" y2="26" stroke="#FFD700" strokeWidth="2" strokeLinecap="round" />
      <circle cx="50" cy="16" r="4" fill="#FFD700" filter={`url(#glow-${id})`} />
      <circle cx="50" cy="16" r="2.5" fill="white" opacity="0.6" />

      {/* Wings */}
      <path d="M22 68 Q10 75 14 88 Q20 82 28 78 Z" fill={`url(#bg-${id})`} />
      <path d="M78 68 Q90 75 86 88 Q80 82 72 78 Z" fill={`url(#bg-${id})`} />

      {/* Robot chest badge */}
      <rect x="43" y="75" width="14" height="8" rx="3" fill="#FFD700" opacity="0.85" />
      <circle cx="50" cy="79" r="2.5" fill="#4B0082" />
      <circle cx="50" cy="79" r="1.5" fill="#FFD700" opacity="0.6" />

      {/* Feet */}
      <ellipse cx="42" cy="104" rx="6" ry="3.5" fill={`url(#bg-${id})`} />
      <ellipse cx="58" cy="104" rx="6" ry="3.5" fill={`url(#bg-${id})`} />
      <ellipse cx="42" cy="103" rx="5" ry="2.5" fill="#7c3aed" opacity="0.5" />
      <ellipse cx="58" cy="103" rx="5" ry="2.5" fill="#7c3aed" opacity="0.5" />
    </svg>
  );
}

/* Celebration sparkle wrapper */
export function KozmozWithSparkles({ size = 80 }: { size?: number }) {
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <Kozmoz expression="celebrating" size={size} />
      <svg style={{ position: "absolute", inset: -size * 0.3, width: size * 1.6, height: size * 1.6, pointerEvents: "none" }} viewBox="0 0 160 160">
        {[0, 72, 144, 216, 288].map((angle, i) => {
          const r = 65;
          const x = 80 + r * Math.cos((angle * Math.PI) / 180);
          const y = 80 + r * Math.sin((angle * Math.PI) / 180);
          return (
            <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="14"
              style={{ animation: `kozmoz-sparkle ${1.2 + i * 0.3}s ${i * 0.2}s ease-in-out infinite` }}>
              ✦
            </text>
          );
        })}
      </svg>
    </div>
  );
}
