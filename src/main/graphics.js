const { app } = require("electron");
const settings = require("./settings");
const { config } = require("./config");

const MODES = ["auto", "performance", "efficiency", "compatibility"];
const PICTURE_MODES = ["auto", "off", "vivid", "sharp"];
const GPU_INFO_TIMEOUT = 10000;
const GPU_CRASH_LIMIT = 3;
const GPU_CRASH_WINDOW = 2 * 60 * 1000;

const VENDOR_NVIDIA = 0x10de;
const VENDOR_AMD = 0x1002;
const VENDOR_INTEL = 0x8086;
const VENDOR_MICROSOFT = 0x1414;

let activeMode = "auto";
let gpu = { tier: "unknown", name: null, discreteName: null };
let crashTimes = [];

function getSavedMode() {
  const saved = settings.get("graphicsMode");
  if (MODES.includes(saved)) return saved;
  // Settings written before v1.2.0 only had an on/off switch.
  const accelerated = settings.get(
    "hardwareAcceleration",
    config.hardwareAcceleration,
  );
  return accelerated === false ? "compatibility" : "auto";
}

function getSavedPicture() {
  const saved = settings.get("pictureMode");
  return PICTURE_MODES.includes(saved) ? saved : "auto";
}

// GPU selection is fixed at process start, so this must run before app ready.
function applyStartupMode() {
  activeMode = getSavedMode();
  if (activeMode === "compatibility") {
    app.disableHardwareAcceleration();
  } else if (activeMode === "performance") {
    app.commandLine.appendSwitch("force_high_performance_gpu");
  } else if (activeMode === "efficiency") {
    app.commandLine.appendSwitch("force_low_power_gpu");
  }
}

function classify(device) {
  const name = device.deviceString || "";
  switch (device.vendorId) {
    case VENDOR_NVIDIA:
      return "discrete";
    case VENDOR_AMD:
      // Integrated parts are named "... Graphics", e.g. "Radeon RX Vega 11 Graphics".
      return /\b(RX|Pro|R[579]|HD|FirePro|VII)\b/i.test(name) &&
        !/Graphics\s*$/i.test(name)
        ? "discrete"
        : "integrated";
    case VENDOR_INTEL:
      // "Arc A770" is a card, plain "Arc Graphics" is built into the CPU.
      return /\bArc\b.*\b[A-Z]\d{3}M?\b/i.test(name)
        ? "discrete"
        : "integrated";
    case VENDOR_MICROSOFT:
      return "software";
    default:
      return "integrated";
  }
}

function describe(devices) {
  const active = devices.find((d) => d.active && d.vendorId);
  const discrete = devices.find((d) => classify(d) === "discrete");
  return {
    tier: active ? classify(active) : "software",
    name: active?.deviceString || null,
    discreteName: discrete?.deviceString || null,
  };
}

async function detectGpu() {
  if (activeMode === "compatibility") {
    gpu = { tier: "software", name: null, discreteName: null };
    return gpu;
  }
  let timer;
  try {
    const info = await Promise.race([
      app.getGPUInfo("complete"),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("GPU info timed out")),
          GPU_INFO_TIMEOUT,
        );
      }),
    ]);
    gpu = describe(info.gpuDevice || []);
    const status = app.getGPUFeatureStatus().gpu_compositing || "";
    if (!status.startsWith("enabled")) gpu.tier = "software";
  } catch (err) {
    console.error("Unable to detect the GPU:", err);
  }
  return gpu;
}

function resolvePicture() {
  const saved = getSavedPicture();
  if (saved !== "auto") return { level: saved, adaptive: false };

  let level = "off";
  if (activeMode !== "efficiency") {
    if (gpu.tier === "discrete") level = "sharp";
    else if (gpu.tier === "integrated") level = "vivid";
  }
  return { level, adaptive: true };
}

// Animations are skipped wherever the CPU would have to draw them.
function allowsAnimation() {
  return (
    activeMode !== "efficiency" &&
    (gpu.tier === "discrete" || gpu.tier === "integrated")
  );
}

function getState() {
  return {
    mode: getSavedMode(),
    activeMode,
    picture: getSavedPicture(),
    resolvedPicture: resolvePicture().level,
    gpu,
  };
}

// Returns true once the driver has crashed often enough that the next launch
// should not use it.
function recordGpuCrash() {
  const now = Date.now();
  crashTimes = crashTimes.filter((t) => now - t < GPU_CRASH_WINDOW);
  crashTimes.push(now);
  if (crashTimes.length < GPU_CRASH_LIMIT) return false;
  settings.set("graphicsMode", "compatibility");
  settings.flush();
  return true;
}

module.exports = {
  MODES,
  PICTURE_MODES,
  applyStartupMode,
  allowsAnimation,
  classify,
  describe,
  detectGpu,
  getState,
  recordGpuCrash,
  resolvePicture,
  isEfficiency: () => activeMode === "efficiency",
};
