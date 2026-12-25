const FRAME_MS = 1000 / 30;
const AREA_PER_FLAKE = 14000;

// Draws falling snow on a canvas at 30fps. Returns a function that stops it.
function startSnow(canvas, { minFlakes = 12, maxFlakes = 70, opacity = 0.7 } = {}) {
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let flakes = [];
  let frame = 0;
  let last = 0;

  const makeFlake = (y) => ({
    x: Math.random() * width,
    y,
    r: 0.8 + Math.random() * 1.8,
    speed: 14 + Math.random() * 26,
    phase: Math.random() * Math.PI * 2,
    alpha: (0.35 + Math.random() * 0.65) * opacity,
  });

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width;
    canvas.height = height;
    const count = Math.min(
      maxFlakes,
      Math.max(minFlakes, Math.round((width * height) / AREA_PER_FLAKE)),
    );
    flakes = Array.from({ length: count }, () =>
      makeFlake(Math.random() * height),
    );
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const elapsed = now - last;
    if (elapsed < FRAME_MS - 2) return;
    last = now;
    const dt = Math.min(elapsed, 100) / 1000;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#e8f4ff";
    for (const flake of flakes) {
      flake.y += flake.speed * dt;
      flake.phase += dt;
      flake.x += Math.sin(flake.phase) * 8 * dt;
      if (flake.y > height + 3) Object.assign(flake, makeFlake(-3));
      ctx.globalAlpha = flake.alpha;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  frame = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    ctx.clearRect(0, 0, width, height);
  };
}

module.exports = { startSnow };
