import { memo, useEffect, useRef, useState } from "react";
import Snow from "./Snow";
import { CatHead } from "../art/Cat";

const CAT = { x: 34, y: 34 };
const REACH = { x: 15, y: 12 };

function Icon({ d, size = 18, width = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  back: "M15 5 L8 12 L15 19",
  forward: "M9 5 L16 12 L9 19",
  settings:
    "M4 7 H11 M17 7 H20 M4 17 H7 M13 17 H20 M14 4 A3 3 0 1 0 14 10 A3 3 0 1 0 14 4 M10 14 A3 3 0 1 0 10 20 A3 3 0 1 0 10 14",
  minimize: "M5 12 H19",
  maximize: "M6 6 H18 V18 H6 Z",
  restore: "M5 9 H15 V19 H5 Z M9 9 V5 H19 V15 H15",
  close: "M6 6 L18 18 M18 6 L6 18",
};

// Catch looks at the pointer while you browse, watches the video while it
// plays, and dozes when it is paused. Clicking takes you home.
function CatButton({ nowPlaying, troubled }) {
  const ref = useRef(null);
  const [happy, setHappy] = useState(false);
  const playing = !!nowPlaying && !nowPlaying.paused;
  const dozing = !!nowPlaying?.paused || troubled;

  useEffect(() => {
    const look = (x, y) => {
      ref.current?.style.setProperty("--look-x", x.toFixed(1));
      ref.current?.style.setProperty("--look-y", y.toFixed(1));
    };
    if (playing) {
      look(11, REACH.y);
      return undefined;
    }
    return window.electronAPI.window.onPointer(({ x, y }) => {
      const dx = x - CAT.x;
      const dy = y - CAT.y;
      const distance = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, distance / 90);
      look((dx / distance) * REACH.x * pull, (dy / distance) * REACH.y * pull);
    });
  }, [playing]);

  useEffect(() => {
    if (!happy) return undefined;
    const timer = setTimeout(() => setHappy(false), 700);
    return () => clearTimeout(timer);
  }, [happy]);

  return (
    <button
      ref={ref}
      className="cat-button"
      title="Crunchyroll home"
      aria-label="Crunchyroll home"
      onClick={() => {
        setHappy(true);
        window.electronAPI.view.navigate("home");
      }}
    >
      <svg viewBox="-215 -250 430 365" aria-hidden="true">
        <CatHead
          happy={happy}
          lid={happy ? 1 : dozing ? 0.5 : 0}
          pupil={playing ? 1 : 0.7}
          blush={false}
        />
      </svg>
    </button>
  );
}

function BarButton({ icon, label, className = "", ...props }) {
  return (
    <button
      className={`bar-button ${className}`}
      title={label}
      aria-label={label}
      {...props}
    >
      <Icon d={ICONS[icon]} />
    </button>
  );
}

function WindowButton({ icon, label, onClick, className = "" }) {
  return (
    <button
      className={`window-button ${className}`}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon d={ICONS[icon]} size={16} width={1.7} />
    </button>
  );
}

function TitleBar({
  windowState,
  snow,
  nowPlaying,
  troubled,
  settingsOpen,
  onSettingsToggle,
}) {
  const [nav, setNav] = useState({ canGoBack: false, canGoForward: false });
  const [update, setUpdate] = useState({ status: "idle" });
  const { navigate } = window.electronAPI.view;
  const isMaximized = windowState === "maximized";

  useEffect(() => {
    window.electronAPI.app.getUpdateState().then(setUpdate);
    const unsubs = [
      window.electronAPI.view.onNavState(setNav),
      window.electronAPI.app.onUpdateState(setUpdate),
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  return (
    <header className="title-bar">
      {snow && <Snow minFlakes={26} opacity={0.6} />}

      <div className="bar-group">
        <CatButton nowPlaying={nowPlaying} troubled={troubled} />
        <BarButton
          icon="back"
          label="Back"
          disabled={!nav.canGoBack}
          onClick={() => navigate("back")}
        />
        <BarButton
          icon="forward"
          label="Forward"
          disabled={!nav.canGoForward}
          onClick={() => navigate("forward")}
        />
      </div>

      {nowPlaying ? (
        <p className="now-playing">
          <strong>{nowPlaying.series || nowPlaying.title}</strong>
          {nowPlaying.short && <span>{nowPlaying.short}</span>}
          {nowPlaying.series && nowPlaying.title && (
            <span className="now-playing-title">{nowPlaying.title}</span>
          )}
        </p>
      ) : (
        <p className="bar-name">
          Crunchyroll <span>For Desktop</span>
        </p>
      )}

      <div className="bar-group is-end">
        {update.status === "downloaded" && (
          <button
            className="update-button"
            onClick={() => window.electronAPI.app.installUpdate()}
          >
            Restart to update
          </button>
        )}
        <BarButton
          icon="settings"
          label="Settings"
          aria-expanded={settingsOpen}
          onClick={onSettingsToggle}
        />
        <div className="window-buttons">
          <WindowButton
            icon="minimize"
            label="Minimize"
            onClick={() => window.electronAPI.window.minimize()}
          />
          <WindowButton
            icon={isMaximized ? "restore" : "maximize"}
            label={isMaximized ? "Restore" : "Maximize"}
            onClick={() => window.electronAPI.window.maximize()}
          />
          <WindowButton
            icon="close"
            label="Close"
            className="is-close"
            onClick={() => window.electronAPI.window.close()}
          />
        </div>
      </div>
    </header>
  );
}

export default memo(TitleBar);
