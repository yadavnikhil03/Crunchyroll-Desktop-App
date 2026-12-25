import { useState, useEffect, useRef, useCallback } from "react";
import iconUrl from "../../../assets/icon-128.png";
import Snow from "./Snow";

const ANIMATION_MS = 200;

const styles = {
  overlay: (hidden) => ({
    position: "absolute",
    inset: 0,
    zIndex: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
    transition: `opacity ${ANIMATION_MS}ms`,
    opacity: hidden ? 0 : 1,
  }),
  panel: (hidden) => ({
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 30,
    width: 380,
    display: "flex",
    flexDirection: "column",
    background: "var(--panel-bg)",
    borderLeft: "1px solid var(--color-hairline)",
    boxShadow: "var(--shadow-panel)",
    transition: `transform ${ANIMATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`,
    transform: hidden ? "translateX(100%)" : "translateX(0)",
    willChange: "transform",
    fontFamily: "var(--font-sans)",
  }),
  header: {
    display: "flex",
    alignItems: "center",
    padding: "32px 28px 24px",
    position: "relative",
    isolation: "isolate",
    borderBottom: "1px solid var(--color-hairline)",
  },
  headerIcon: {
    width: 44,
    height: 44,
    marginRight: 16,
    flexShrink: 0,
    borderRadius: "var(--radius-control)",
    border: "1px solid var(--color-hairline)",
    background: "var(--color-fill)",
    padding: 8,
    boxSizing: "border-box",
  },
  headerIconImg: {
    width: "100%",
    height: "100%",
    objectFit: "contain",
  },
  headerTitle: {
    fontFamily: "var(--font-sans)",
    fontSize: 20,
    fontWeight: 600,
    color: "var(--color-label)",
    letterSpacing: "var(--cr-track-tight)",
  },
  headerSubtitle: {
    fontFamily: "var(--font-sans)",
    fontSize: 11,
    fontWeight: 600,
    color: "#F47521",
    letterSpacing: "var(--cr-track-caps)",
    textTransform: "uppercase",
    marginTop: 4,
  },
  closeBtn: {
    marginLeft: "auto",
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "transparent",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    color: "var(--color-secondary)",
    transition: "background 200ms ease, color 200ms ease",
  },
  body: {
    flex: 1,
    overflowY: "auto",
    scrollbarGutter: "stable",
  },
  section: {
    padding: "28px 28px 8px",
  },
  sectionLabel: {
    fontFamily: "var(--font-sans)",
    fontSize: 11,
    fontWeight: 600,
    color: "var(--color-tertiary)",
    textTransform: "uppercase",
    letterSpacing: "var(--cr-track-caps)",
    marginBottom: 16,
  },
  rowGap: {
    marginTop: 10,
  },
  row: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    gap: 14,
    padding: "16px 20px",
    background: "var(--color-fill)",
    border: "1px solid var(--color-hairline)",
    borderRadius: "var(--radius-row)",
    cursor: "pointer",
    transition:
      "background 250ms cubic-bezier(0.16, 1, 0.3, 1), border-color 250ms cubic-bezier(0.16, 1, 0.3, 1), transform 250ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 250ms cubic-bezier(0.16, 1, 0.3, 1)",
    textAlign: "left",
    color: "var(--color-label)",
    fontSize: 14,
    fontWeight: 500,
  },
  toggleTrack: (on) => ({
    position: "relative",
    width: 48,
    height: 26,
    borderRadius: 13,
    background: on ? "#F47521" : "rgba(255, 255, 255, 0.12)",
    cursor: "pointer",
    transition: "background 300ms cubic-bezier(0.16, 1, 0.3, 1)",
    flexShrink: 0,
    border: "none",
    padding: 0,
  }),
  toggleThumb: (on) => ({
    position: "absolute",
    top: 2,
    left: on ? 24 : 2,
    width: 22,
    height: 22,
    borderRadius: "50%",
    background: "#fff",
    boxShadow: on ? "0 2px 6px rgba(244, 117, 33, 0.4)" : "0 2px 4px rgba(0,0,0,0.3)",
    transition: "left 300ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 300ms",
  }),
  option: (selected) => ({
    display: "flex",
    alignItems: "flex-start",
    gap: 12,
    width: "100%",
    padding: "12px 16px",
    textAlign: "left",
    cursor: "pointer",
    color: "var(--color-label)",
    background: selected ? "rgba(244, 117, 33, 0.12)" : "transparent",
    border: "none",
    borderRadius: 9,
    transition: "background 200ms ease",
  }),
  optionDot: (selected) => ({
    width: 16,
    height: 16,
    marginTop: 2,
    flexShrink: 0,
    borderRadius: "50%",
    boxSizing: "border-box",
    border: selected
      ? "5px solid #F47521"
      : "1.5px solid var(--color-tertiary)",
  }),
  optionTitle: { display: "block", fontSize: 14, fontWeight: 500 },
  hint: {
    display: "block",
    marginTop: 3,
    fontSize: 12,
    lineHeight: 1.45,
    color: "var(--color-secondary)",
  },
  group: {
    padding: 4,
    background: "var(--color-fill)",
    border: "1px solid var(--color-hairline)",
    borderRadius: "var(--radius-row)",
  },
  segments: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: 4,
  },
  segment: (selected) => ({
    padding: "8px 0",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    border: "none",
    borderRadius: 9,
    color: selected ? "#fff" : "var(--color-secondary)",
    background: selected ? "rgba(244, 117, 33, 0.85)" : "transparent",
    transition: "background 200ms ease, color 200ms ease",
  }),
  subLabel: {
    margin: "18px 0 8px",
    fontSize: 13,
    fontWeight: 500,
    color: "var(--color-label)",
  },
  restart: {
    width: "100%",
    marginTop: 10,
    padding: "11px 0",
    fontSize: 13,
    fontWeight: 600,
    color: "#1a0c02",
    background: "#F47521",
    border: "none",
    borderRadius: "var(--radius-row)",
    cursor: "pointer",
  },
  footer: {
    padding: "24px 28px",
    borderTop: "1px solid var(--color-hairline)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "auto",
  },
  footerDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#F47521",
    marginRight: 8,
    display: "inline-block",
    boxShadow: "0 0 8px rgba(244, 117, 33, 0.6)",
  },
  footerText: {
    fontFamily: "var(--font-sans)",
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "var(--cr-track-caps)",
    color: "var(--color-tertiary)",
    textTransform: "uppercase",
    fontVariantNumeric: "tabular-nums",
  },
};

function hoverHandlers(enter, leave) {
  return {
    onMouseEnter: (e) => Object.assign(e.currentTarget.style, enter),
    onMouseLeave: (e) => Object.assign(e.currentTarget.style, leave),
  };
}

const iconHover = hoverHandlers(
  { background: "var(--color-fill-hover)", color: "#fff" },
  { background: "transparent", color: "var(--color-secondary)" },
);

const rowHover = hoverHandlers(
  {
    background: "var(--color-fill-hover)",
    borderColor: "rgba(244, 117, 33, 0.4)",
    transform: "translateY(-1px)",
    boxShadow: "var(--shadow-raised)",
  },
  {
    background: "var(--color-fill)",
    borderColor: "var(--color-hairline)",
    transform: "translateY(0)",
    boxShadow: "none",
  },
);

function SnowflakeIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {[0, 60, 120].map((angle) => (
        <path
          key={angle}
          transform={`rotate(${angle} 12 12)`}
          d="M12 2v20M9.5 4 12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5"
        />
      ))}
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function UpdateIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-9.21l5.63-5.63"/>
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      style={{ opacity: 0.5 }}
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

const GRAPHICS_MODES = [
  {
    id: "auto",
    title: "Automatic",
    hint: "Windows picks the GPU. Effects adjust to what it can handle.",
  },
  {
    id: "performance",
    title: "Best quality",
    hint: "Uses the dedicated graphics card when there is one.",
  },
  {
    id: "efficiency",
    title: "Battery saver",
    hint: "Uses integrated graphics, with snow and automatic effects off.",
  },
  {
    id: "compatibility",
    title: "Compatibility",
    hint: "No GPU. Fixes black screens in Discord screen share and driver problems.",
  },
];

const PICTURE_MODES = [
  { id: "auto", title: "Auto" },
  { id: "off", title: "Off" },
  { id: "vivid", title: "Vivid" },
  { id: "sharp", title: "Sharp" },
];

const PICTURE_HINTS = {
  off: "Video is shown exactly as Crunchyroll sends it.",
  vivid: "Slightly richer colour and contrast. Light on any GPU.",
  sharp: "Sharper lines plus richer colour. Best on a dedicated GPU.",
};

const ACCENT = "#F47521";
const OK = "#34d399";
const MUTED = "var(--color-secondary)";

function gpuLabel({ activeMode, gpu }) {
  if (activeMode === "compatibility") return "Running without a GPU";
  if (gpu.tier === "unknown") return "Detecting your GPU...";
  if (gpu.tier === "software") return "No usable GPU found";
  return `Running on ${gpu.name || "your GPU"}`;
}

function updateLabel({ status, percent, version, error }) {
  switch (status) {
    case "checking":
      return "Checking for updates...";
    case "downloading":
      return `Downloading ${version}... ${percent}%`;
    case "downloaded":
      return `Restart to install ${version}`;
    case "up-to-date":
      return "You're up to date";
    case "unavailable":
      return "Updates only work in the installed app";
    case "error":
      return /\b404\b/.test(error)
        ? "Update files are missing from the release"
        : "Couldn't check for updates. Try again.";
    default:
      return "Check for updates";
  }
}

function ToggleRow({ icon, label, on, onChange, color = ACCENT, gap }) {
  return (
    <div
      style={gap ? { ...styles.row, ...styles.rowGap } : styles.row}
      onClick={() => onChange(!on)}
      {...rowHover}
    >
      <div style={{ color: on ? color : MUTED, flexShrink: 0 }}>{icon}</div>
      <span style={{ flex: 1 }}>{label}</span>
      <button
        role="switch"
        aria-checked={on}
        aria-label={label}
        style={styles.toggleTrack(on)}
      >
        <div style={styles.toggleThumb(on)} />
      </button>
    </div>
  );
}

function ActionRow({ icon, label, color = MUTED, busy, onClick, gap }) {
  return (
    <button
      style={{
        ...styles.row,
        ...(gap ? styles.rowGap : null),
        opacity: busy ? 0.6 : 1,
      }}
      disabled={busy}
      onClick={onClick}
      {...rowHover}
    >
      <div style={{ color, flexShrink: 0, transition: "color 300ms" }}>
        {icon}
      </div>
      <span style={{ flex: 1 }}>{label}</span>
      <ChevronIcon />
    </button>
  );
}

// Runs a clear operation and reports its result for a few seconds.
function useClearAction(run) {
  const [status, setStatus] = useState("idle");
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const show = useCallback((next) => {
    clearTimeout(timerRef.current);
    setStatus(next);
    timerRef.current = setTimeout(() => setStatus("idle"), 4000);
  }, []);

  const start = useCallback(async () => {
    clearTimeout(timerRef.current);
    setStatus("busy");
    const ok = await run().catch(() => false);
    show(ok ? "done" : "failed");
  }, [run, show]);

  return { status, start, confirm: () => show("confirm") };
}

export default function SettingsPanel({
  open,
  onClose,
  appearance,
  onAppearanceChange,
}) {
  const [graphics, setGraphics] = useState(null);
  const [resumeSession, setResumeSession] = useState(false);
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [discordConfigured, setDiscordConfigured] = useState(false);
  const [update, setUpdate] = useState({ status: "idle" });
  const [version, setVersion] = useState("");
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(true);
  const cache = useClearAction(window.electronAPI.cache.clear);
  const allData = useClearAction(window.electronAPI.cache.clearAll);

  useEffect(() => {
    const api = window.electronAPI;
    api.graphics.getState().then(setGraphics);
    api.app.getUpdateState().then(setUpdate);
    api.settings.get("resumeSession").then((v) => setResumeSession(v ?? false));
    api.discord.getEnabled().then(setDiscordEnabled);
    api.app.getConfig().then((cfg) => {
      setVersion(cfg.version);
      setDiscordConfigured(cfg.discordConfigured);
    });
    const unsubs = [
      api.graphics.onChange(setGraphics),
      api.app.onUpdateState(setUpdate),
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  useEffect(() => {
    if (open) {
      setMounted(true);
      let frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setHidden(false));
      });
      return () => cancelAnimationFrame(frame);
    }
    setHidden(true);
    const timer = setTimeout(() => setMounted(false), ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const setMode = (mode) =>
    window.electronAPI.graphics.setMode(mode).then(setGraphics);
  const setPicture = (picture) =>
    window.electronAPI.graphics.setPicture(picture).then(setGraphics);
  const setLook = (key, enabled) =>
    window.electronAPI.appearance.set(key, enabled).then(onAppearanceChange);

  const toggleResume = (enabled) => {
    setResumeSession(enabled);
    window.electronAPI.settings.set("resumeSession", enabled);
  };

  const toggleDiscord = (enabled) => {
    setDiscordEnabled(enabled);
    window.electronAPI.discord.setEnabled(enabled);
  };

  const handleUpdate = () => {
    if (update.status === "downloaded") {
      window.electronAPI.app.installUpdate();
    } else {
      window.electronAPI.app.checkForUpdates().then(setUpdate);
    }
  };

  const openRepo = () =>
    window.electronAPI.shell.openExternal(
      "https://github.com/yadavnikhil03/Crunchyroll-Desktop-App",
    );

  if (!mounted || !graphics) return null;

  const { gpu, mode, activeMode, picture, resolvedPicture } = graphics;
  const unusedCard =
    activeMode !== "performance" &&
    mode !== "performance" &&
    gpu.discreteName &&
    gpu.discreteName !== gpu.name;

  return (
    <>
      <div style={styles.overlay(hidden)} onClick={onClose} />

      <div style={styles.panel(hidden)} role="dialog" aria-label="Settings">
        <div style={styles.header}>
          {appearance.snowActive && <Snow minFlakes={22} opacity={0.6} />}
          <div style={styles.headerIcon}>
            <img src={iconUrl} alt="" style={styles.headerIconImg} />
          </div>
          <div>
            <div style={styles.headerTitle}>Settings</div>
            <div style={styles.headerSubtitle}>
              {appearance.winter ? "Winter update" : "Crunchyroll-Desktop-App"}
            </div>
          </div>
          <button
            style={styles.closeBtn}
            onClick={onClose}
            title="Close"
            aria-label="Close"
            {...iconHover}
          >
            <CloseIcon />
          </button>
        </div>

        <div style={styles.body}>
          <div style={styles.section}>
            <div style={styles.sectionLabel}>Graphics</div>

            <div style={styles.group} role="radiogroup" aria-label="Graphics">
              {GRAPHICS_MODES.map(({ id, title, hint }) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={mode === id}
                  style={styles.option(mode === id)}
                  onClick={() => setMode(id)}
                >
                  <span style={styles.optionDot(mode === id)} />
                  <span>
                    <span style={styles.optionTitle}>{title}</span>
                    <span style={styles.hint}>{hint}</span>
                  </span>
                </button>
              ))}
            </div>

            {mode !== activeMode && (
              <button
                style={styles.restart}
                onClick={() => window.electronAPI.app.restart()}
              >
                Restart to apply
              </button>
            )}

            <span style={{ ...styles.hint, marginTop: 10 }}>
              {gpuLabel(graphics)}
              {unusedCard && `. Choose Best quality to use ${gpu.discreteName}.`}
            </span>

            <div style={styles.subLabel}>Picture enhancement</div>
            <div
              style={{ ...styles.group, ...styles.segments }}
              role="radiogroup"
              aria-label="Picture enhancement"
            >
              {PICTURE_MODES.map(({ id, title }) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={picture === id}
                  style={styles.segment(picture === id)}
                  onClick={() => setPicture(id)}
                >
                  {title}
                </button>
              ))}
            </div>
            <span style={{ ...styles.hint, marginTop: 8 }}>
              {picture === "auto" &&
                `Using ${resolvedPicture} on this PC, and less if video starts dropping frames. `}
              {PICTURE_HINTS[resolvedPicture]}
            </span>
          </div>

          <div style={styles.section}>
            <div style={styles.sectionLabel}>Winter</div>
            <ToggleRow
              icon={<SnowflakeIcon />}
              label="Winter theme"
              color="#9fd4ff"
              on={appearance.winter}
              onChange={(on) => setLook("winterTheme", on)}
            />
            {appearance.winter && (
              <ToggleRow
                gap
                icon={<SnowflakeIcon />}
                label="Snowfall while browsing"
                color="#9fd4ff"
                on={appearance.snowfall}
                onChange={(on) => setLook("snowfall", on)}
              />
            )}
            {appearance.winter &&
              !appearance.snowfall &&
              appearance.reducedMotion && (
                <span style={{ ...styles.hint, marginTop: 8 }}>
                  Off because animations are turned off in Windows. You can
                  still turn it on here.
                </span>
              )}
            {appearance.winter &&
              appearance.snowfall &&
              !appearance.snowActive && (
                <span style={{ ...styles.hint, marginTop: 8 }}>
                  Snow is paused in this graphics mode to save power.
                </span>
              )}
          </div>

          <div style={styles.section}>
            <div style={styles.sectionLabel}>Behavior</div>
            <ToggleRow
              icon={<PlayIcon />}
              label="Resume last session"
              on={resumeSession}
              onChange={toggleResume}
            />
            {discordConfigured && (
              <ToggleRow
                gap
                icon={<DiscordIcon />}
                label="Discord Rich Presence"
                color="#5865F2"
                on={discordEnabled}
                onChange={toggleDiscord}
              />
            )}
          </div>

          <div style={styles.section}>
            <div style={styles.sectionLabel}>Data</div>
            <ActionRow
              icon={<TrashIcon />}
              color={cache.status === "done" ? OK : MUTED}
              busy={cache.status === "busy"}
              onClick={cache.start}
              label={
                {
                  busy: "Clearing...",
                  done: "Cache cleared",
                  failed: "Couldn't clear the cache",
                }[cache.status] || "Clear cache"
              }
            />
            <ActionRow
              gap
              icon={<TrashIcon />}
              color={
                { done: OK, confirm: "#ef4444" }[allData.status] || MUTED
              }
              busy={allData.status === "busy"}
              onClick={
                allData.status === "confirm" ? allData.start : allData.confirm
              }
              label={
                {
                  busy: "Clearing...",
                  done: "All data cleared",
                  failed: "Couldn't clear the data",
                  confirm: "Click again to sign out and clear",
                }[allData.status] || "Sign out and clear all data"
              }
            />
          </div>

          <div style={{ ...styles.section, paddingBottom: 28 }}>
            <div style={styles.sectionLabel}>About</div>
            <ActionRow
              icon={<UpdateIcon />}
              color={
                {
                  "up-to-date": OK,
                  downloading: ACCENT,
                  downloaded: ACCENT,
                  error: "#ef4444",
                }[update.status] || MUTED
              }
              busy={["checking", "downloading"].includes(update.status)}
              onClick={handleUpdate}
              label={updateLabel(update)}
            />
            <ActionRow
              gap
              icon={<GitHubIcon />}
              label="GitHub repository"
              onClick={openRepo}
            />
          </div>
        </div>

        <div style={styles.footer}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <span style={styles.footerDot} />
            <span style={styles.footerText}>
              {version ? `v${version}` : ""}
            </span>
          </div>
          <span style={styles.footerText}>By Nikhil Yadav</span>
        </div>
      </div>
    </>
  );
}
