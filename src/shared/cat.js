// Catch, sitting in the corner of the Crunchyroll page. Built from plain DOM
// calls inside a closed shadow root, so the site's styles and content policy
// do not affect it and it does not affect the site.
const SVG_NS = "http://www.w3.org/2000/svg";
const FUR = "#3d2a80";
const SHADE = "#2b1c61";
const EDGE = "#6a52bd";
const INK = "#160c30";
const PINK = "#ff7391";

const HEAD =
  "M-202 44 C-207 4 -203 -40 -190 -78 L-184 -214 C-183 -236 -160 -244 -143 -229 L-68 -158 C-26 -170 26 -170 68 -158 L143 -229 C160 -244 183 -236 184 -214 L190 -78 C203 -40 207 4 202 44 C194 132 112 172 0 172 C-112 172 -194 132 -202 44 Z";
const BODY = "M-62 0 C-76 -46 -54 -100 -30 -122 H30 C54 -100 76 -46 62 0 Z";
const TAIL =
  "M40 -8 C84 6 122 -14 118 -58 C116 -78 94 -78 93 -61 C92 -40 72 -32 44 -38 Z";

const SIZE = { width: 104, height: 112 };
const MARGIN = 18;
const SLEEP_AFTER = 60000;
const HAPPY_MS = 900;

function make(name, attrs = {}, children = []) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  el.append(...children);
  return el;
}

function makeEye(x, dark, light) {
  const look = make("g", {}, [
    make("ellipse", { rx: 48, ry: 57, fill: dark }),
    make("ellipse", { rx: 42, ry: 50, cy: 4, fill: light }),
    make("ellipse", { rx: 21, ry: 38, fill: INK }),
    make("ellipse", { cx: -17, cy: -23, rx: 16, ry: 19, fill: "#fff" }),
  ]);
  const open = make("g", {}, [
    make("ellipse", { rx: 62, ry: 65, fill: "#fff" }),
    look,
    make("path", {
      d: "M-66 -8 C-60 -56 -34 -76 0 -76 C34 -76 60 -56 66 -8",
      stroke: INK,
      "stroke-width": 16,
      "stroke-linecap": "round",
      fill: "none",
    }),
  ]);
  const shut = make("path", {
    stroke: INK,
    "stroke-width": 16,
    "stroke-linecap": "round",
    fill: "none",
    visibility: "hidden",
  });
  const group = make("g", { transform: `translate(${x} 14)` }, [open, shut]);
  return { group, look, open, shut };
}

function draw(scarf) {
  const outline = { fill: FUR, stroke: EDGE, "stroke-width": 3 };
  const tail = make("path", { d: TAIL, ...outline });
  const eyes = [makeEye(-92, "#a84a00", "#ffb01f"), makeEye(92, "#0a4c93", "#2fb8ea")];
  const head = make("g", { transform: "translate(0 -158) scale(0.4)" }, [
    make("path", { d: HEAD, ...outline, "stroke-width": 8 }),
    make("path", { d: "M-166 -112 L-162 -190 L-112 -140 Q-146 -132 -166 -112 Z", fill: PINK }),
    make("path", { d: "M166 -112 L162 -190 L112 -140 Q146 -132 166 -112 Z", fill: PINK }),
    make("path", {
      d: "M-128 -104 L-94 -124 L-66 -104 L-18 -130 L24 -106 L70 -126 L128 -102 L62 -86 L0 -94 L-62 -86 Z",
      fill: EDGE,
    }),
    ...eyes.map((eye) => eye.group),
    make("path", { d: "M-12 84 Q0 78 12 84 Q8 97 0 100 Q-8 97 -12 84 Z", fill: PINK }),
    make("path", {
      d: "M-26 106 Q-13 124 0 106 Q13 124 26 106",
      stroke: INK,
      "stroke-width": 9,
      "stroke-linecap": "round",
      fill: "none",
    }),
  ]);
  const cat = make("g", {}, [
    tail,
    make("path", { d: BODY, ...outline }),
    make("path", {
      d: "M-12 0 V-30 M12 0 V-30",
      stroke: SHADE,
      "stroke-width": 5,
      "stroke-linecap": "round",
    }),
    ...(scarf
      ? [
          make("path", { d: "M16 -98 L40 -44 L18 -38 L4 -92 Z", fill: "#d9264a" }),
          make("path", { d: "M-46 -112 Q0 -84 46 -112 L44 -88 Q0 -64 -44 -88 Z", fill: "#ff4d6d" }),
        ]
      : []),
    head,
  ]);
  const svg = make(
    "svg",
    { viewBox: "-100 -262 240 264", width: "100%", height: "100%", "aria-hidden": "true" },
    [cat],
  );
  return { svg, cat, tail, eyes };
}

function startCat({ animate = true, winter = false } = {}) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  Object.assign(host.style, {
    position: "fixed",
    bottom: "0",
    right: `${MARGIN}px`,
    width: `${SIZE.width}px`,
    height: `${SIZE.height}px`,
    zIndex: "2147482000",
    // Only the drawing itself takes clicks, not the box around it.
    pointerEvents: "none",
  });

  const { svg, cat, tail, eyes } = draw(winter);
  svg.style.display = "block";
  svg.style.overflow = "visible";
  cat.style.pointerEvents = "auto";
  cat.style.cursor = "pointer";
  host.attachShadow({ mode: "closed" }).append(svg);

  let onLeft = false;
  let mood = "awake";
  let sleepTimer = null;
  let happyTimer = null;
  let frame = 0;

  function setMood(next) {
    mood = next;
    const open = next === "awake";
    for (const eye of eyes) {
      eye.open.setAttribute("visibility", open ? "visible" : "hidden");
      eye.shut.setAttribute("visibility", open ? "hidden" : "visible");
      eye.shut.setAttribute(
        "d",
        next === "happy" ? "M-50 22 Q0 -48 50 22" : "M-52 4 Q0 48 52 4",
      );
    }
  }

  function stayAwake() {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => setMood("asleep"), SLEEP_AFTER);
    if (mood === "asleep") setMood("awake");
  }

  function onMove({ clientX, clientY }) {
    stayAwake();
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = host.getBoundingClientRect();
      const dx = clientX - (box.left + box.width * 0.42);
      const dy = clientY - (box.top + box.height * 0.42);
      const distance = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, distance / 120);
      const x = ((dx / distance) * 15 * pull).toFixed(1);
      const y = ((dy / distance) * 11 * pull).toFixed(1);
      for (const eye of eyes) eye.look.setAttribute("transform", `translate(${x} ${y})`);
    });
  }

  // Hops to the other corner, so it can be moved off anything it covers.
  function onClick(event) {
    event.preventDefault();
    event.stopPropagation();
    const from = host.getBoundingClientRect().left;
    onLeft = !onLeft;
    host.style.left = onLeft ? `${MARGIN}px` : "";
    host.style.right = onLeft ? "" : `${MARGIN}px`;
    const shift = from - host.getBoundingClientRect().left;
    setMood("happy");
    clearTimeout(happyTimer);
    happyTimer = setTimeout(() => setMood("awake"), HAPPY_MS);
    if (!animate) return;
    host.animate(
      [
        { transform: `translate(${shift}px, 0)`, easing: "ease-out" },
        { transform: `translate(${shift / 2}px, -90px)`, easing: "ease-in" },
        { transform: "none" },
      ],
      { duration: 620 },
    );
  }

  if (animate) {
    tail.style.transformOrigin = "44px -16px";
    tail.animate(
      [{ transform: "rotate(-5deg)" }, { transform: "rotate(9deg)" }],
      { duration: 1600, iterations: Infinity, direction: "alternate", easing: "steps(12)" },
    );
    for (const eye of eyes) {
      eye.open.animate(
        [
          { transform: "none", offset: 0 },
          { transform: "none", offset: 0.95 },
          { transform: "scaleY(0.08)", offset: 0.97 },
          { transform: "none", offset: 0.99 },
          { transform: "none", offset: 1 },
        ],
        { duration: 5200, iterations: Infinity },
      );
    }
  }

  cat.addEventListener("click", onClick);
  window.addEventListener("mousemove", onMove, { passive: true });
  stayAwake();
  document.documentElement.append(host);

  return {
    host,
    stop() {
      clearTimeout(sleepTimer);
      clearTimeout(happyTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", onMove);
      host.remove();
    },
  };
}

module.exports = { startCat };
