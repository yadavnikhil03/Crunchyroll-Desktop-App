import { LATIN, KANA } from "./glyphs";

const STEP = [0, 867, 1565, 2290, 2997, 3738, 4251, 4958];

// "Eyecatch" with cat ears on the "a", because there is a cat in the name.
export default function Wordmark({ className = "", title = "Eyecatch" }) {
  return (
    <svg
      className={`wordmark ${className}`}
      viewBox="20 -800 5610 1080"
      role="img"
      aria-label={title}
      fill="currentColor"
    >
      {LATIN.map((d, i) => (
        <g key={i} className="wordmark-letter" style={{ "--i": i }}>
          <path d={d} />
          {i === 4 && (
            <path
              transform={`translate(${STEP[4]} 0)`}
              d="M96 -450 L104 -706 Q108 -746 142 -722 L322 -540 Q200 -520 96 -450 Z M640 -450 L632 -706 Q628 -746 594 -722 L414 -540 Q540 -520 640 -450 Z"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

export function Kana({ className = "" }) {
  return (
    <svg
      className={`kana ${className}`}
      viewBox="0 -780 6000 810"
      aria-hidden="true"
      fill="currentColor"
    >
      {KANA.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
