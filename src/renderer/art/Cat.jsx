import { useId } from "react";

// Catch, the odd-eyed cat. Everything is drawn around (0, 0), the middle of
// the face, at a head width of about 400 units.

export const FUR = "#3d2a80";
export const SHADE = "#2b1c61";
export const SHINE = "#6a52bd";
export const INK = "#160c30";
export const PINK = "#ff7391";

const IRIS = {
  gold: ["#a84a00", "#ffb01f", "#ffe98a"],
  aqua: ["#0a4c93", "#2fb8ea", "#b4f6ff"],
};

const EYE_SHAPE =
  "M-60 4 C-60 -40 -34 -64 2 -64 C38 -64 60 -40 60 2 C60 42 34 64 0 64 C-34 64 -60 42 -60 4 Z";

// `lid` goes from 0 (wide open) to 1 (shut). `pupil` goes from 0 (slit) to 1
// (round). The gaze follows the --look-x and --look-y CSS variables.
export function Eye({
  tone,
  flip,
  lid = 0,
  slant = 0,
  pupil = 0.45,
  look = [0, 0],
  happy,
  className = "",
}) {
  const id = useId();
  const [dark, mid, light] = IRIS[tone];
  const shut = lid >= 1;
  const lidY = -64 + 128 * lid;
  // `slant` lowers the inner corner of the lid for a glare.
  const lidLine = slant
    ? { from: -4 + slant * 0.4, bend: -34, to: -52 }
    : { from: lidY - 6, bend: lidY + 14, to: lidY - 14 };
  const hooded = lid > 0 || slant > 0;
  return (
    <g transform={flip ? "scale(-1 1)" : undefined} className={className}>
      {!shut && (
        <g className="eye-open">
          <defs>
            <clipPath id={`${id}c`}>
              <path d={EYE_SHAPE} />
            </clipPath>
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.05" stopColor={dark} />
              <stop offset="0.5" stopColor={mid} />
              <stop offset="1" stopColor={light} />
            </linearGradient>
          </defs>
          <g clipPath={`url(#${id}c)`}>
            <rect x="-70" y="-70" width="140" height="140" fill="#fff" />
            <rect x="-70" y="-70" width="140" height="34" fill="#cfc6f0" />
            <g transform={flip ? "scale(-1 1)" : undefined}>
              <g transform={`translate(${look[0]} ${look[1]})`}>
                <g className="eye-look">
                  <ellipse rx="49" ry="58" fill={dark} />
                  <ellipse rx="44" ry="53" fill={`url(#${id}g)`} />
                  <path
                    d="M-34 22 A36 36 0 0 0 34 22 A44 34 0 0 1 -34 22 Z"
                    fill="#fff"
                    opacity="0.55"
                  />
                  <ellipse
                    className="eye-pupil"
                    rx={7 + 24 * pupil}
                    ry={40 - 4 * pupil}
                    fill={INK}
                  />
                  <ellipse cx="-18" cy="-24" rx="15" ry="18" fill="#fff" />
                  <circle cx="20" cy="22" r="7" fill="#fff" />
                </g>
              </g>
            </g>
            {hooded && (
              <path
                d={`M-90 -90 H90 V${lidLine.to - 6} L66 ${lidLine.to} Q0 ${lidLine.bend} -66 ${lidLine.from} H-90 Z`}
                fill={SHADE}
              />
            )}
          </g>
          {hooded && (
            <path d={EYE_SHAPE} fill="none" stroke={FUR} strokeWidth="5" />
          )}
          {hooded ? (
            <path
              d={`M-70 ${lidLine.from} Q0 ${lidLine.bend} 74 ${lidLine.to}`}
              stroke={INK}
              strokeWidth="14"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <path
              d="M-64 2 C-66 -44 -38 -74 2 -75 C36 -75 56 -58 64 -34 L92 -52 C84 -22 72 -8 59 0 C56 -34 34 -56 0 -57 C-34 -56 -52 -34 -52 -2 Z"
              fill={INK}
            />
          )}
        </g>
      )}
      <path
        className={shut ? undefined : "eye-shut"}
        opacity={shut ? 1 : 0}
        d={happy ? "M-54 20 Q0 -48 54 20" : "M-56 0 Q0 46 58 -6"}
        stroke={INK}
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

export const HEAD =
  "M-202 44 C-207 4 -203 -40 -190 -78 L-184 -214 C-183 -236 -160 -244 -143 -229 L-68 -158 C-26 -170 26 -170 68 -158 L143 -229 C160 -244 183 -236 184 -214 L190 -78 C203 -40 207 4 202 44 C194 132 112 172 0 172 C-112 172 -194 132 -202 44 Z";

const MOUTHS = {
  smile: (
    <path
      d="M-26 92 Q-13 110 0 92 Q13 110 26 92"
      stroke={INK}
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  ),
  open: (
    <g>
      <path d="M-34 90 Q0 98 34 90 C32 142 -32 142 -34 90 Z" fill={INK} />
      <path d="M-20 118 Q0 104 20 118 Q0 134 -20 118 Z" fill={PINK} />
      <path d="M10 94 L26 92 L20 108 Z" fill="#fff" />
    </g>
  ),
  small: <ellipse cy="98" rx="9" ry="12" fill={INK} />,
  frown: (
    <path
      d="M-20 106 Q0 88 20 106"
      stroke={INK}
      strokeWidth="7"
      strokeLinecap="round"
      fill="none"
    />
  ),
};

export function CatHead({
  mouth = "smile",
  lid,
  pupil,
  happy,
  looks = [
    [0, 0],
    [0, 0],
  ],
  blush = true,
}) {
  return (
    <g>
      <path d={HEAD} fill={FUR} />
      <path d="M-166 -112 L-162 -190 L-112 -140 Q-146 -132 -166 -112 Z" fill={PINK} />
      <path d="M166 -112 L162 -190 L112 -140 Q146 -132 166 -112 Z" fill={PINK} />
      <path
        d="M-202 44 C-194 132 -112 172 0 172 C112 172 194 132 202 44 C178 104 100 136 0 136 C-100 136 -178 104 -202 44 Z"
        fill={SHADE}
      />
      {/* The band of light anime hair gets, and a stubborn cowlick. */}
      <path
        d="M-128 -104 L-104 -122 L-94 -104 L-66 -130 L-52 -108 L-18 -136 L-6 -110 L24 -136 L40 -110 L70 -130 L84 -106 L106 -121 L128 -102 L100 -92 L82 -96 L62 -88 L38 -96 L16 -88 L-8 -96 L-32 -88 L-54 -95 L-76 -86 L-98 -93 Z"
        fill={SHINE}
      />
      <path
        d="M-14 -160 C-26 -204 -4 -232 34 -236 C18 -220 14 -204 20 -192 C32 -204 48 -206 60 -202 C40 -192 30 -178 28 -158 Z"
        fill={FUR}
      />
      <g transform="translate(-92 14)">
        <Eye tone="gold" flip lid={lid} pupil={pupil} look={looks[0]} happy={happy} />
      </g>
      <g transform="translate(92 14)">
        <Eye tone="aqua" lid={lid} pupil={pupil} look={looks[1]} happy={happy} />
      </g>
      {blush && (
        <g stroke={PINK} strokeWidth="6" strokeLinecap="round">
          <path d="M-156 98 l10 -16 M-136 104 l10 -16 M-116 108 l10 -16" />
          <path d="M106 108 l10 -16 M126 104 l10 -16 M146 98 l10 -16" />
        </g>
      )}
      <path d="M-11 72 Q0 66 11 72 Q8 84 0 87 Q-8 84 -11 72 Z" fill={PINK} />
      {MOUTHS[mouth]}
    </g>
  );
}

export function Paw({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-58 90 V-8 C-58 -48 -34 -64 0 -64 C34 -64 58 -48 58 -8 V90 Z" fill={FUR} />
      <path
        d="M-20 -30 V2 M20 -30 V2"
        stroke={SHADE}
        strokeWidth="9"
        strokeLinecap="round"
      />
    </g>
  );
}

// Sitting with its back to us. The feet are at (0, 0).
export function CatBack({ fill = INK, className }) {
  return (
    <g fill={fill} className={className}>
      <path
        className="tail"
        d="M58 -14 C130 6 196 -22 190 -92 C187 -124 150 -126 148 -96 C147 -62 112 -46 66 -58 Z"
      />
      <path d="M-104 0 C-124 -72 -88 -170 -52 -206 H52 C88 -170 124 -72 104 0 Z" />
      <path transform="translate(0 -262) scale(0.52)" d={HEAD} />
    </g>
  );
}
