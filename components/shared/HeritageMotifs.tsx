/**
 * Hand-drawn heritage motifs.
 *
 * These are decorative abstractions — ridge silhouettes, contour lines and leaf
 * line-art — never a geographic map and never a data visualisation. Everything is
 * aria-hidden, so screen readers skip straight past them.
 */

/** A layered ridge horizon, used to close an evergreen section. */
export function RidgeDivider({
  className = "",
  tone = "ivory",
}: {
  className?: string;
  tone?: "ivory" | "evergreen";
}) {
  const near = tone === "ivory" ? "#F6F4E9" : "#092A20";
  const mid = tone === "ivory" ? "rgba(246,244,233,0.45)" : "rgba(9,42,32,0.45)";
  const far = tone === "ivory" ? "rgba(246,244,233,0.18)" : "rgba(9,42,32,0.18)";

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 132"
      preserveAspectRatio="none"
      className={className}
    >
      <path
        d="M0 92 C 110 70 190 88 292 70 C 392 52 470 86 566 78 C 668 70 744 44 848 62 C 950 80 1030 66 1128 74 C 1224 82 1300 62 1382 74 L1440 78 L1440 132 L0 132 Z"
        fill={far}
      />
      <path
        d="M0 108 C 96 92 172 106 268 92 C 360 78 436 104 532 98 C 630 92 706 74 800 88 C 894 102 972 92 1064 98 C 1156 104 1240 88 1326 96 L1440 100 L1440 132 L0 132 Z"
        fill={mid}
      />
      <path
        d="M0 122 C 112 112 196 120 300 112 C 404 104 484 120 584 116 C 684 112 764 102 864 110 C 964 118 1046 112 1146 114 C 1246 116 1340 108 1440 114 L1440 132 L0 132 Z"
        fill={near}
      />
    </svg>
  );
}

/** Concentric topographic contours — a quiet watermark for banner surfaces. */
export function ContourWatermark({ className = "" }: { className?: string }) {
  const rings = [1, 0.86, 0.72, 0.58, 0.44, 0.3, 0.16];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 400 400"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      {rings.map((scale, index) => (
        <ellipse
          key={scale}
          cx="200"
          cy="200"
          rx={190 * scale}
          ry={152 * scale}
          transform={`rotate(${index * 7 - 12} 200 200)`}
          opacity={0.5 - index * 0.045}
        />
      ))}
      {rings.map((scale, index) => (
        <ellipse
          key={`inner-${scale}`}
          cx="212"
          cy="188"
          rx={132 * scale}
          ry={104 * scale}
          transform={`rotate(${index * -5 + 18} 212 188)`}
          opacity={0.32 - index * 0.03}
        />
      ))}
    </svg>
  );
}

/** A single stem of leaf line-art, the recurring botanical mark. */
export function LeafLineArt({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 120 200"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    >
      <path d="M60 196 C60 150 58 96 62 26" />
      {[0, 1, 2, 3, 4].map((index) => {
        const y = 168 - index * 30;
        return (
          <g key={index}>
            <path d={`M60 ${y} C40 ${y - 8} 24 ${y - 22} 18 ${y - 40}`} />
            <path d={`M60 ${y - 4} C80 ${y - 12} 96 ${y - 26} 102 ${y - 44}`} />
          </g>
        );
      })}
    </svg>
  );
}

/** A four-quarter seed mark used as the brand glyph in the shell. */
export function SeedGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 28 C16 20 16 12 16 4" />
      <path d="M16 12 C11 12 7 8.5 6 4 C11.5 3.6 15 7 16 12 Z" />
      <path d="M16 18 C21.5 18 26 14.5 27 9.5 C21 9 17 12.5 16 18 Z" />
      <path d="M16 25 C11.5 25 8 22 7 18 C12 17.6 15 20.5 16 25 Z" />
    </svg>
  );
}

/** A soft radial wash used behind editorial pull-quotes. */
export function EmberWash({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
      style={{
        background:
          "radial-gradient(60% 60% at 30% 30%, rgba(194,165,107,0.28) 0%, rgba(194,165,107,0) 70%)",
      }}
    />
  );
}
