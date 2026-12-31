import { CatBack, CatHead, Eye, FUR, INK, Paw, PINK, SHADE } from "./Cat";

const GOLD = "#ffc531";
const AQUA = "#5fd4f0";
const SHU = "#ff6b3d";

// Same "random" numbers every time, so a card always looks the same.
function randoms(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const round = (n) => Math.round(n * 10) / 10;

// Printed screentone: dots that shrink as they rise.
function halftone({ x, y, width, height, gap = 34, max = 17 }) {
  let d = "";
  const rows = Math.floor(height / gap);
  for (let row = 0; row < rows; row++) {
    const r = round(max * (1 - row / rows));
    if (r < 1) break;
    const cy = y - row * gap;
    for (let cx = x + (row % 2 ? gap / 2 : 0); cx < x + width; cx += gap) {
      d += `M${round(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    }
  }
  return d;
}

// Focus lines: wedges pointing at the centre of the action.
function focusLines({ cx, cy, count, inner, spread, seed }) {
  const next = randoms(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = ((i + next() * 0.8) / count) * Math.PI * 2;
    const w = 0.006 + next() * 0.022;
    const r = inner + next() * spread;
    const at = (angle, radius) =>
      `${round(cx + Math.cos(angle) * radius * 1.25)} ${round(cy + Math.sin(angle) * radius)}`;
    d += `M${at(a, r)}L${at(a - w, 1500)}L${at(a + w, 1500)}Z`;
  }
  return d;
}

function speedLines({ count, seed, width = 1900, height = 900 }) {
  const next = randoms(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const y = round(next() * height);
    const x = round(next() * width - 300);
    const len = 260 + next() * 700;
    const h = 2 + next() * 7;
    d += `M${x} ${y}l${round(len)} ${round(h / 2)}l${round(-len)} ${round(h / 2)}Z`;
  }
  return d;
}

const TONE_PEEK = halftone({ x: -20, y: 900, width: 1640, height: 640 });
const TONE_HANAMI = halftone({ x: -20, y: 900, width: 1640, height: 420 });
const TONE_MOON = halftone({ x: -20, y: 900, width: 1640, height: 360, max: 15 });
const FOCUS_A = focusLines({ cx: 1080, cy: 500, count: 84, inner: 380, spread: 150, seed: 11 });
const FOCUS_B = focusLines({ cx: 1080, cy: 500, count: 84, inner: 390, spread: 160, seed: 47 });
const SPEED_A = speedLines({ count: 46, seed: 5 });
const SPEED_B = speedLines({ count: 46, seed: 23 });

function Peek() {
  return (
    <>
      <rect width="1600" height="900" fill={PINK} />
      <path d={TONE_PEEK} fill="#ff9db2" />
      <g className="enter-up">
        <g transform="translate(1140 690) scale(1.95)">
          <CatHead pupil={0.75} />
        </g>
        <Paw x={690} y={866} scale={1.4} />
        <Paw x={1590} y={866} scale={1.4} />
      </g>
    </>
  );
}

function Stare() {
  return (
    <>
      <rect width="1600" height="900" fill={INK} />
      <g className="enter-left">
        <clipPath id="stare-top">
          <path d="M0 0 H1600 V250 L0 520 Z" />
        </clipPath>
        <g clipPath="url(#stare-top)">
          <rect width="1600" height="900" fill={GOLD} />
          <path d={SPEED_A} fill="#fff" className="flicker-a" />
          <path d={SPEED_B} fill="#ff9d1f" className="flicker-b" />
          <path d="M300 -20 H1500 L1330 300 L470 446 Z" fill={FUR} />
          <g transform="translate(930 150) scale(3.1)">
            <Eye tone="gold" flip pupil={0} slant={26} />
          </g>
        </g>
      </g>
      <g className="enter-right">
        <clipPath id="stare-bottom">
          <path d="M0 640 L1600 370 V900 H0 Z" />
        </clipPath>
        <g clipPath="url(#stare-bottom)">
          <rect width="1600" height="900" fill={AQUA} />
          <path d={SPEED_B} fill="#fff" className="flicker-a" />
          <path d={SPEED_A} fill="#259ad6" className="flicker-b" />
          <path d="M260 590 L1090 450 L1290 920 H120 Z" fill={FUR} />
          <g transform="translate(690 772) scale(3.1)">
            <Eye tone="aqua" pupil={0} slant={26} />
          </g>
        </g>
      </g>
      <path d="M-10 518 L1610 245 V372 L-10 645 Z" fill={INK} />
    </>
  );
}

function Zoom() {
  return (
    <>
      <rect width="1600" height="900" fill={GOLD} />
      <path d={FOCUS_A} fill="#fff" className="flicker-a" />
      <path d={FOCUS_B} fill={SHU} className="flicker-b" />
      <g className="enter-pop">
        <path
          d="M1080 190 L1140 262 L1236 196 L1252 292 L1382 268 L1362 372 L1482 420 L1388 494 L1450 604 L1330 612 L1332 734 L1220 690 L1160 800 L1076 712 L972 796 L936 688 L812 726 L826 606 L700 588 L776 490 L684 402 L806 372 L790 256 L910 292 L946 190 L1026 256 Z"
          fill="#fff"
          stroke={INK}
          strokeWidth="14"
          strokeLinejoin="round"
        />
        <g transform="translate(1080 520) rotate(-8) scale(1.12)">
          <CatHead pupil={0} mouth="open" />
        </g>
      </g>
    </>
  );
}

const STARS = (() => {
  const next = randoms(91);
  return Array.from({ length: 60 }, () => [
    round(next() * 1600),
    round(next() * 560),
    round(1 + next() * 3),
  ]);
})();

function Midnight() {
  return (
    <>
      <rect width="1600" height="900" fill="#0d0722" />
      {/* Moonlight from a window, and the cat sitting just outside it. */}
      <path d="M150 900 L520 250 H900 L650 900 Z" fill="#2a1d5e" />
      <path d="M392 900 L700 250 H722 L420 900 Z M250 725 L305 628 H775 L738 725 Z" fill="#0d0722" />
      <g className="enter-fade">
        <g transform="translate(1150 590) scale(1.65)">
          <path
            d="M-202 44 C-207 4 -203 -40 -190 -78 L-184 -214 C-183 -236 -160 -244 -143 -229 L-68 -158 C-26 -170 26 -170 68 -158 L143 -229 C160 -244 183 -236 184 -214 L190 -78 C203 -40 207 4 202 44 C194 132 112 172 0 172 C-112 172 -194 132 -202 44 Z"
            fill="#160d36"
          />
          <g transform="translate(-92 14)">
            <Eye tone="gold" flip pupil={1} />
          </g>
          <g transform="translate(92 14)">
            <Eye tone="aqua" pupil={1} />
          </g>
        </g>
      </g>
    </>
  );
}

const PETAL = "M0 0 C-22 -12 -26 -38 -8 -54 L0 -46 L8 -54 C26 -38 22 -12 0 0 Z";

function Blossom({ x, y, s = 1, r = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a})`} fill="#ffd3e0" />
      ))}
      <circle r="11" fill={PINK} />
    </g>
  );
}

const PETALS = (() => {
  const next = randoms(33);
  return Array.from({ length: 22 }, () => ({
    x: round(next() * 1700),
    y: round(next() * 900),
    s: round(0.4 + next() * 0.7),
    r: Math.round(next() * 360),
    delay: -round(next() * 9),
  }));
})();

function Hanami() {
  return (
    <>
      <rect width="1600" height="900" fill="#7ccdf5" />
      <path d={TONE_HANAMI} fill="#a9e0fb" />
      <g className="enter-up">
        <g transform="translate(1130 670) scale(1.72)">
          <CatHead
            pupil={0.8}
            mouth="small"
            looks={[
              [20, 14],
              [-20, 14],
            ]}
          />
          <g transform="translate(6 74) rotate(24) scale(0.85)">
            <path d={PETAL} fill="#ffe3ec" stroke={PINK} strokeWidth="4" />
          </g>
        </g>
      </g>
      <path
        d="M1620 60 C1500 96 1420 70 1320 118 C1250 150 1190 140 1130 176 C1200 164 1252 176 1322 150 C1350 200 1330 236 1300 270 C1360 246 1382 200 1376 134 C1460 112 1540 140 1620 124 Z"
        fill="#5b2f4a"
      />
      {[
        [1130, 170, 1.3, 10],
        [1220, 120, 1.1, 40],
        [1300, 268, 1.3, 70],
        [1330, 96, 1.5, 25],
        [1440, 130, 1.7, 55],
        [1400, 214, 1, 12],
        [1540, 84, 1.6, 5],
        [1580, 180, 1.4, 44],
      ].map(([x, y, s, r]) => (
        <Blossom key={x} x={x} y={y} s={s} r={r} />
      ))}
      {PETALS.map(({ x, y, s, r, delay }, i) => (
        <g key={i} className="petal" style={{ animationDelay: `${delay}s` }}>
          <path
            d={PETAL}
            transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
            fill="#ffd3e0"
          />
        </g>
      ))}
    </>
  );
}

function Burst({ x, y, r, color, core = "#fff", delay = 0 }) {
  const rays = Array.from({ length: 20 }, (_, i) => (i / 20) * Math.PI * 2);
  const ring = (from, to, offset = 0) =>
    rays
      .map((a) => {
        const c = Math.cos(a + offset);
        const s = Math.sin(a + offset);
        return `M${round(c * from)} ${round(s * from)}L${round(c * to)} ${round(s * to)}`;
      })
      .join("");
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        className="burst"
        style={{ animationDelay: `${delay}s` }}
        fill="none"
        strokeLinecap="round"
      >
        <path d={ring(r * 0.55, r)} stroke={color} strokeWidth={r * 0.055} />
        <path d={ring(r * 0.3, r * 0.68, 0.157)} stroke={core} strokeWidth={r * 0.035} />
        <path d={ring(r * 1.1, r * 1.11)} stroke={color} strokeWidth={r * 0.075} />
      </g>
    </g>
  );
}

function Hanabi() {
  return (
    <>
      <rect width="1600" height="900" fill="#17246b" />
      <Burst x={1140} y={360} r={270} color={GOLD} core="#fff3c4" />
      <Burst x={1440} y={190} r={140} color={PINK} delay={0.35} />
      <Burst x={610} y={500} r={125} color={AQUA} delay={0.55} />
      <Burst x={1410} y={520} r={105} color={AQUA} delay={0.75} />
      <path
        d="M-20 900 V812 L260 760 L420 790 L620 742 H1620 V900 Z"
        fill="#0b1240"
      />
      <path
        d="M620 742 H1620 V764 H620 Z M690 764 V900 M860 764 V900 M1030 764 V900 M1200 764 V900 M1370 764 V900 M1540 764 V900"
        fill="#060a29"
        stroke="#060a29"
        strokeWidth="12"
      />
      <g className="enter-up">
        <g transform="translate(1145 748) scale(0.92)">
          <CatBack fill="#060a29" />
        </g>
      </g>
    </>
  );
}

function Dango({ x, y }) {
  return (
    <>
      <circle cx={x} cy={y} r="27" fill="#fffaf0" />
      <path
        d={`M${x - 27} ${y} a27 27 0 0 0 54 0 a34 27 0 0 1 -54 0`}
        fill="#d8cfe8"
      />
    </>
  );
}

const GRASS = [
  [90, 520, -30],
  [150, 610, 10],
  [215, 560, 44],
  [1490, 570, -40],
  [1545, 500, 20],
];

function Tsukimi() {
  return (
    <>
      <rect width="1600" height="900" fill="#175063" />
      <circle cx="1130" cy="450" r="352" fill="#ffe28a" className="enter-fade" />
      <path
        d="M966 268 a56 56 0 1 0 1 0 M1270 214 a34 34 0 1 0 1 0 M1360 440 a50 50 0 1 0 1 0 M880 500 a28 28 0 1 0 1 0"
        fill="#f7cd62"
      />
      <path d={TONE_MOON} fill="#0f3d4e" />
      <path d="M-20 900 V806 Q500 740 1000 772 T1620 790 V900 Z" fill="#0a2733" />
      <g className="enter-up">
        <g transform="translate(1110 784) scale(1.42)">
          <CatBack fill="#0a2733" />
        </g>
      </g>
      <g className="enter-up" transform="translate(-700 -6)">
        <path d="M1296 700 H1464 L1452 722 H1308 Z M1326 722 H1434 V786 H1326 Z" fill="#b0683a" />
        <path d="M1326 722 H1434 V736 H1326 Z" fill="#8a4c26" />
        <Dango x={1326} y={674} />
        <Dango x={1380} y={674} />
        <Dango x={1434} y={674} />
        <Dango x={1353} y={630} />
        <Dango x={1407} y={630} />
        <Dango x={1380} y={586} />
      </g>
      {GRASS.map(([x, y, lean]) => (
        <g key={x} className="sway" style={{ transformOrigin: `${x}px 860px` }}>
          <path
            d={`M${x} 870 Q${x} ${y + 120} ${x + lean} ${y}`}
            stroke="#e8c98f"
            strokeWidth="6"
            fill="none"
          />
          <path
            d={`M${x + lean} ${y} q${lean * 0.5} -46 ${lean * 1.8} -64 M${x + lean} ${y + 14} q${lean * 0.7} -30 ${lean * 2} -30 M${x + lean} ${y + 26} q${lean * 0.7} -14 ${lean * 1.9} 4`}
            stroke="#f6e3b8"
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      ))}
    </>
  );
}

const FLAKES = (() => {
  const next = randoms(77);
  return Array.from({ length: 34 }, () => ({
    x: round(90 + next() * 420),
    y: round(330 + next() * 340),
    r: round(3 + next() * 5),
    delay: -round(next() * 6),
  }));
})();

function Kotatsu() {
  return (
    <>
      <rect width="1600" height="900" fill="#56409a" />
      <rect y="740" width="1600" height="160" fill="#a98a4c" />
      <path d="M0 740 H1600 V752 H0 Z M520 752 L440 900 H452 L532 752 Z M1290 752 L1370 900 H1382 L1302 752 Z" fill="#7d6330" />
      {/* Window, low enough to leave room for a title. */}
      <g transform="translate(20 152) scale(0.8)">
        <clipPath id="kotatsu-window">
          <rect x="90" y="330" width="420" height="330" />
        </clipPath>
        <g clipPath="url(#kotatsu-window)">
          <rect x="90" y="330" width="420" height="330" fill="#1b2f63" />
          {FLAKES.map(({ x, y, r, delay }, i) => (
            <circle
              key={i}
              className="flake"
              style={{ animationDelay: `${delay}s` }}
              cx={x}
              cy={y}
              r={r}
              fill="#fff"
            />
          ))}
          <path d="M90 660 V622 Q200 596 300 616 T510 606 V660 Z" fill="#e6efff" />
        </g>
        <path
          d="M78 318 H522 V672 H78 Z M94 334 V656 H506 V334 Z M292 334 H308 V656 H292 Z M94 486 H506 V500 H94 Z"
          fill="#2f2168"
          fillRule="evenodd"
        />
      </g>
      {/* Cat, warm. */}
      <g className="enter-up">
        <g transform="translate(1130 500) scale(1.28)">
          <CatHead lid={0.62} pupil={0.8} />
          <g transform="translate(-4 -196)">
            <path
              d="M-58 4 C-58 -36 -30 -52 0 -52 C30 -52 58 -36 58 4 C58 34 34 48 0 48 C-34 48 -58 34 -58 4 Z"
              fill="#ff8a1f"
            />
            <path d="M-58 4 C-58 34 -34 48 0 48 C34 48 58 34 58 4 C48 26 28 34 0 34 C-28 34 -48 26 -58 4 Z" fill="#e06a0c" />
            <path d="M-2 -50 C6 -78 34 -80 48 -70 C38 -52 18 -44 -2 -50 Z" fill="#3f9b57" />
          </g>
        </g>
      </g>
      {/* Kotatsu */}
      <path
        d="M750 742 H1510 L1650 912 H610 Z"
        fill={SHU}
      />
      <g fill="#ffd9a8">
        {[
          [700, 800],
          [820, 800],
          [940, 800],
          [1060, 800],
          [1180, 800],
          [1300, 800],
          [1410, 800],
          [640, 866],
          [770, 866],
          [900, 866],
          [1040, 866],
          [1180, 866],
          [1320, 866],
          [1450, 866],
        ].map(([left, y]) => [left + 90, y]).map(([x, y]) => (
          <path key={`${x}${y}`} d={`M${x} ${y - 20} l20 20 l-20 20 l-20 -20 Z`} />
        ))}
      </g>
      <path d="M700 696 H1560 Q1574 696 1574 712 V728 Q1574 744 1560 744 H700 Q686 744 686 728 V712 Q686 696 700 696 Z" fill="#8a4c26" />
      <path d="M700 696 H1560 Q1574 696 1574 712 H686 Q686 696 700 696 Z" fill="#b0683a" />
      <clipPath id="kotatsu-top">
        <rect y="560" width="1600" height="152" />
      </clipPath>
      <g clipPath="url(#kotatsu-top)">
        <Paw x={940} y={706} scale={0.8} />
        <Paw x={1320} y={706} scale={0.8} />
      </g>
    </>
  );
}

// `text` is the colour of the words on top of the card.
const SCENES = {
  peek: { Scene: Peek, text: INK },
  stare: { Scene: Stare, text: "#ffffff" },
  zoom: { Scene: Zoom, text: INK },
  midnight: { Scene: Midnight, text: GOLD },
  hanami: { Scene: Hanami, text: INK },
  hanabi: { Scene: Hanabi, text: "#ffffff" },
  tsukimi: { Scene: Tsukimi, text: "#ffe28a" },
  kotatsu: { Scene: Kotatsu, text: "#ffffff" },
};

export default function Card({ id, still = false, children }) {
  const { Scene, text } = SCENES[id];
  return (
    <div className={`card card-${id} ${still ? "is-still" : ""}`} style={{ color: text }}>
      <svg
        className="card-art"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <Scene />
      </svg>
      {children && <div className="card-words">{children}</div>}
    </div>
  );
}
