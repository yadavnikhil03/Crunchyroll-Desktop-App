// The transition between an eyecatch and the page: a cat's pupil that opens
// from a slit until it fills the screen.
const OPEN_MS = 820;
const CLOSE_MS = 620;
const RINGS = [
  ["ink", 1.5],
  ["gold", 1.36],
  ["glow", 1.08],
];

function pupil(cx, cy, w, h) {
  // The curve reaches 3/4 of its control points.
  const c = (w * 4) / 3;
  return (
    `M${cx} ${cy - h}C${cx + c} ${cy - h * 0.4} ${cx + c} ${cy + h * 0.4} ${cx} ${cy + h}` +
    `C${cx - c} ${cy + h * 0.4} ${cx - c} ${cy - h * 0.4} ${cx} ${cy - h}Z`
  );
}

const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t ** 3;

function sizeAt(t, width, height) {
  if (t < 0.36) {
    const k = easeOut(t / 0.36);
    return [width * 0.035 * k, height * 0.4 * k];
  }
  const k = easeIn((t - 0.36) / 0.64);
  return [
    width * (0.035 + 1.6 * k),
    height * 0.4 + Math.max(height, width) * 1.9 * k,
  ];
}

function draw(card, rings, t) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const cx = width / 2;
  const cy = height / 2;
  const [w, h] = sizeAt(t, width, height);
  card.style.clipPath = `path(evenodd, "M0 0H${width}V${height}H0Z${pupil(cx, cy, w, h)}")`;
  rings.setAttribute("viewBox", `0 0 ${width} ${height}`);
  RINGS.forEach(([, scale], i) => {
    // Rings are widest while the eye is a slit and thin out as it opens.
    const extra = (scale - 1) * Math.min(width * 0.16, w * 1.5 + width * 0.03 * Math.min(1, t * 4));
    rings.children[i].setAttribute(
      "d",
      pupil(cx, cy, w + extra, h + extra * 0.7) + pupil(cx, cy, w, h),
    );
  });
}

function run(card, rings, from, to, duration) {
  return new Promise((resolve) => {
    let start = null;
    const frame = (now) => {
      start ??= now;
      const k = Math.min(1, (now - start) / duration);
      draw(card, rings, from + (to - from) * k);
      if (k < 1) requestAnimationFrame(frame);
      else resolve();
    };
    draw(card, rings, from);
    requestAnimationFrame(frame);
  });
}

// Reveals the page.
export const openIris = (card, rings) => run(card, rings, 0, 1, OPEN_MS);

// Covers the page.
export async function closeIris(card, rings) {
  await run(card, rings, 1, 0, CLOSE_MS);
  card.style.clipPath = "";
  for (const ring of rings.children) ring.removeAttribute("d");
}

export const RING_NAMES = RINGS.map(([name]) => name);
