import { useState, useEffect, useRef, useCallback } from "react";
import Card from "../art/Cards";
import { CatHead } from "../art/Cat";
import Snow from "./Snow";

const ANIMATION_MS = 200;
const REPO_URL = "https://github.com/yadavnikhil03/Crunchyroll-Desktop-App";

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
    hint: "Uses integrated graphics, with snow, animated eyecatches and automatic effects off.",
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

// A switch that is an eye: open when on, shut when off.
function EyeSwitch() {
  return (
    <svg className="eye-switch" viewBox="0 0 56 32" aria-hidden="true">
      <g className="switch-open">
        <path d="M3 17 Q28 -9 53 17 Q28 41 3 17 Z" fill="#fff" />
        <circle cx="28" cy="16.5" r="12" fill="#a84a00" />
        <circle cx="28" cy="16.5" r="10" fill="#ffb01f" />
        <ellipse cx="28" cy="16.5" rx="3.2" ry="8.5" fill="#160c30" />
        <circle cx="24" cy="11.5" r="3" fill="#fff" />
      </g>
      <path
        className="switch-lash"
        d="M4 15 Q28 33 52 15 M12 21.5 L8.5 26.5 M28 24.5 V30.5 M44 21.5 L47.5 26.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ToggleRow({ label, hint, on, onChange }) {
  return (
    <button
      className="row"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
    >
      <span className="row-text">
        <span className="row-label">{label}</span>
        {hint && <span className="hint">{hint}</span>}
      </span>
      <EyeSwitch />
    </button>
  );
}

function ActionRow({ label, tone, busy, onClick }) {
  return (
    <button
      className={`row ${tone ? `is-${tone}` : ""}`}
      disabled={busy}
      onClick={onClick}
    >
      <span className="row-label" aria-live="polite">
        {label}
      </span>
    </button>
  );
}

function Section({ title, children }) {
  return (
    <section className="settings-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

// All the eyecatches. Clicking one plays it.
function Album({ cards }) {
  const [focused, setFocused] = useState(null);
  const card = cards.find(({ id }) => id === focused);

  return (
    <>
      <div className="album" onMouseLeave={() => setFocused(null)}>
        {cards.map(({ id, name }) => (
          <button
            key={id}
            className="album-card"
            aria-label={`Play ${name}`}
            onMouseEnter={() => setFocused(id)}
            onFocus={() => setFocused(id)}
            onBlur={() => setFocused(null)}
            onClick={() => window.electronAPI.eyecatch.preview(id)}
          >
            <Card id={id} still />
          </button>
        ))}
      </div>
      <p className="hint album-caption">
        {card
          ? `${card.name}. When it can appear: ${card.when}.`
          : "The app opens with one of these. Click any card to play it."}
      </p>
    </>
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
  const [album, setAlbum] = useState([]);
  const [breakCard, setBreakCard] = useState(true);
  const [jingle, setJingle] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hidden, setHidden] = useState(true);
  const cache = useClearAction(window.electronAPI.cache.clear);
  const allData = useClearAction(window.electronAPI.cache.clearAll);

  useEffect(() => {
    const api = window.electronAPI;
    api.graphics.getState().then(setGraphics);
    api.app.getUpdateState().then(setUpdate);
    api.settings.get("resumeSession").then((v) => setResumeSession(v ?? false));
    api.settings.get("breakCard").then((v) => setBreakCard(v ?? true));
    api.settings.get("jingle").then((v) => setJingle(v ?? false));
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
      window.electronAPI.eyecatch.getAlbum().then(setAlbum);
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

  const saveToggle = (key, setValue) => (enabled) => {
    setValue(enabled);
    window.electronAPI.settings.set(key, enabled);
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

  if (!mounted || !graphics) return null;

  const { gpu, mode, activeMode, picture, resolvedPicture } = graphics;
  const unusedCard =
    activeMode !== "performance" &&
    mode !== "performance" &&
    gpu.discreteName &&
    gpu.discreteName !== gpu.name;

  return (
    <div
      className={`settings ${hidden ? "is-hidden" : ""}`}
      role="dialog"
      aria-label="Settings"
    >
      <div className="settings-header">
        {appearance.snowActive && <Snow minFlakes={22} opacity={0.9} />}
        <h1>Settings</h1>
        <svg viewBox="-215 -250 430 330" aria-hidden="true">
          <CatHead pupil={0.8} />
        </svg>
        <button
          className="settings-close"
          onClick={onClose}
          title="Close settings"
          aria-label="Close settings"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 5 L19 19 M19 5 L5 19"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <div className="settings-body">
        <Section title="Eyecatches">
          <Album cards={album} />
          <ToggleRow
            label="Cat on the page"
            hint="Sits in the corner while you browse. Click it to make it switch sides."
            on={appearance.pageCat !== false}
            onChange={(on) => setLook("pageCat", on)}
          />
          <ToggleRow
            label="Break card"
            hint="Shows an eyecatch when you leave a video paused."
            on={breakCard}
            onChange={saveToggle("breakCard", setBreakCard)}
          />
          <ToggleRow
            label="Opening jingle"
            hint="A short sound when the app opens."
            on={jingle}
            onChange={saveToggle("jingle", setJingle)}
          />
        </Section>

        <Section title="Picture">
          <div className="segments" role="radiogroup" aria-label="Picture enhancement">
            {PICTURE_MODES.map(({ id, title }) => (
              <button
                key={id}
                role="radio"
                aria-checked={picture === id}
                onClick={() => setPicture(id)}
              >
                {title}
              </button>
            ))}
          </div>
          <p className="hint">
            {picture === "auto" &&
              (resolvedPicture === "off"
                ? "Auto leaves this off on your PC. "
                : `Auto picked ${resolvedPicture} for your PC, and steps down if video drops frames. `)}
            {PICTURE_HINTS[resolvedPicture]}
          </p>
        </Section>

        <Section title="Graphics">
          <div role="radiogroup" aria-label="Graphics">
            {GRAPHICS_MODES.map(({ id, title, hint }) => (
              <button
                key={id}
                className="option"
                role="radio"
                aria-checked={mode === id}
                onClick={() => setMode(id)}
              >
                <span className="option-iris" />
                <span className="row-text">
                  <span className="row-label">{title}</span>
                  <span className="hint">{hint}</span>
                </span>
              </button>
            ))}
          </div>
          {mode !== activeMode && (
            <button
              className="button-primary is-wide"
              onClick={() => window.electronAPI.app.restart()}
            >
              Restart to apply
            </button>
          )}
          <p className="hint">
            {gpuLabel(graphics)}
            {unusedCard && `. Choose Best quality to use ${gpu.discreteName}.`}
          </p>
        </Section>

        <Section title="Winter">
          <ToggleRow
            label="Winter theme"
            hint="Turns on by itself from December to February."
            on={appearance.winter}
            onChange={(on) => setLook("winterTheme", on)}
          />
          {appearance.winter && (
            <ToggleRow
              label="Snowfall while browsing"
              on={appearance.snowfall}
              onChange={(on) => setLook("snowfall", on)}
            />
          )}
          {appearance.winter &&
            appearance.snowfall &&
            !appearance.snowActive && (
              <p className="hint">
                Snow is paused in this graphics mode to save power.
              </p>
            )}
        </Section>

        <Section title="Watching">
          <ToggleRow
            label="Resume last session"
            hint="Opens the page you were on."
            on={resumeSession}
            onChange={saveToggle("resumeSession", setResumeSession)}
          />
          {discordConfigured && (
            <ToggleRow
              label="Discord status"
              hint="Shows friends what you're watching."
              on={discordEnabled}
              onChange={toggleDiscord}
            />
          )}
        </Section>

        <Section title="Data">
          <ActionRow
            tone={cache.status === "done" ? "good" : null}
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
            tone={{ done: "good", confirm: "danger" }[allData.status]}
            busy={allData.status === "busy"}
            onClick={
              allData.status === "confirm" ? allData.start : allData.confirm
            }
            label={
              {
                busy: "Clearing...",
                done: "Signed out and cleared",
                failed: "Couldn't clear the data",
                confirm: "Click again to sign out and clear",
              }[allData.status] || "Sign out and clear all data"
            }
          />
        </Section>

        <Section title="About">
          <ActionRow
            tone={
              { "up-to-date": "good", downloaded: "ready", error: "danger" }[
                update.status
              ]
            }
            busy={["checking", "downloading"].includes(update.status)}
            onClick={handleUpdate}
            label={updateLabel(update)}
          />
          <ActionRow
            label="View the source on GitHub"
            onClick={() => window.electronAPI.shell.openExternal(REPO_URL)}
          />
          <p className="hint about">
            Version {version}, the Eyecatch special version. Made by Nikhil
            Yadav. A fan project, not affiliated with or endorsed by
            Crunchyroll.
          </p>
        </Section>
      </div>
    </div>
  );
}
