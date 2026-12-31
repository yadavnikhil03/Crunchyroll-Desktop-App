import { useState, useEffect, useRef, useCallback } from "react";
import TitleBar from "./components/TitleBar";
import SettingsPanel from "./components/SettingsPanel";
import ErrorScreen from "./components/ErrorScreen";
import {
  PAGE_SCRAPE_JS,
  contextFromUrl,
  activityFromPage,
  nowPlayingFromPage,
} from "./presence";

const SCRAPE_DELAY = 2000;
const WATCH_POLL_INTERVAL = 10000;
const URL_SAVE_DELAY = 1500;

const SCROLLBAR_CSS = `
  ::-webkit-scrollbar { width: 14px; height: 14px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.18); border-radius: 10px; border: 4px solid transparent; background-clip: padding-box; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.34); border: 4px solid transparent; background-clip: padding-box; }
  ::-webkit-scrollbar-corner { background: transparent; }
`;

const OFFLINE_ERRORS =
  /ERR_(INTERNET_DISCONNECTED|NAME_NOT_RESOLVED|NETWORK_CHANGED|ADDRESS_UNREACHABLE)/;

// The colour of the first eyecatch, so the window opens on it.
const FIRST_COLOR = new URLSearchParams(window.location.search).get("color");

function describeError(code) {
  if (OFFLINE_ERRORS.test(code)) {
    return {
      title: "You're offline",
      message: "Check your internet connection, then try again.",
    };
  }
  return {
    title: "Crunchyroll didn't load",
    message: code ? `The site returned ${code}.` : "Try again in a moment.",
  };
}

export default function App() {
  const [windowState, setWindowState] = useState("normal");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [startUrl, setStartUrl] = useState(null);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [appearance, setAppearance] = useState({
    winter: false,
    snowfall: false,
    snowActive: false,
  });

  const scrapeTimerRef = useRef(null);
  const pollTimerRef = useRef(null);
  const urlTimerRef = useRef(null);
  const trackedUrlRef = useRef(null);
  const failedRef = useRef(false);

  const showNowPlaying = useCallback((info) => {
    setNowPlaying(info);
    window.electronAPI.view.setNowPlaying(info);
  }, []);

  const scrapePresence = useCallback(async () => {
    const url = trackedUrlRef.current;
    try {
      const raw = await window.electronAPI.view.scrape(PAGE_SCRAPE_JS);
      // The page may have changed while the script ran.
      if (!raw || url !== trackedUrlRef.current) return;
      const data = JSON.parse(raw);
      const activity = activityFromPage(data);
      if (activity) window.electronAPI.discord.update(activity);
      showNowPlaying(nowPlayingFromPage(data));
    } catch {}
  }, [showNowPlaying]);

  const trackPage = useCallback(
    (url) => {
      if (url === trackedUrlRef.current) return;
      trackedUrlRef.current = url;

      clearTimeout(scrapeTimerRef.current);
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
      showNowPlaying(null);

      const { activity, track } = contextFromUrl(url);
      window.electronAPI.discord.update(activity);
      if (!track) return;

      scrapeTimerRef.current = setTimeout(() => {
        scrapePresence();
        if (track === "watch") {
          pollTimerRef.current = setInterval(
            scrapePresence,
            WATCH_POLL_INTERVAL,
          );
        }
      }, SCRAPE_DELAY);
    },
    [scrapePresence, showNowPlaying],
  );

  const rememberUrl = useCallback((url) => {
    clearTimeout(urlTimerRef.current);
    urlTimerRef.current = setTimeout(() => {
      window.electronAPI.app.setLastUrl(url);
    }, URL_SAVE_DELAY);
  }, []);

  useEffect(() => {
    const unsubscribe = window.electronAPI.window.onStateChange(setWindowState);

    window.electronAPI.window.isMaximized().then((maximized) => {
      setWindowState(maximized ? "maximized" : "normal");
    });

    window.electronAPI.app.getStartUrl().then(setStartUrl);
    window.electronAPI.appearance.get().then(setAppearance);
    const unsubscribeAppearance =
      window.electronAPI.appearance.onChange(setAppearance);

    return () => {
      unsubscribe();
      unsubscribeAppearance();
      clearTimeout(scrapeTimerRef.current);
      clearTimeout(urlTimerRef.current);
      clearInterval(pollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.winter = appearance.winter ? "on" : "off";
  }, [appearance.winter]);

  useEffect(() => {
    const on = window.electronAPI.view.on;

    const unsubs = [
      on("dom-ready", () => {
        // A failed load still produces a dom-ready for its blank error page.
        if (failedRef.current) return;
        setLoadError(null);
        window.electronAPI.view.insertCSS(SCROLLBAR_CSS).catch(() => {});
      }),
      on("did-navigate", ({ url }) => {
        failedRef.current = false;
        setLoadError(null);
        trackPage(url);
        rememberUrl(url);
      }),
      on("did-navigate-in-page", ({ url, isMainFrame }) => {
        if (!isMainFrame) return;
        trackPage(url);
        rememberUrl(url);
      }),
      on("media-started-playing", scrapePresence),
      on("media-paused", scrapePresence),
      on("did-fail-load", ({ errorCode, errorDescription, isMainFrame }) => {
        if (!isMainFrame || errorCode === -3) return;
        failedRef.current = true;
        setLoadError(describeError(errorDescription));
      }),
      on("render-process-gone", () =>
        setLoadError({
          title: "The page crashed",
          message: "Something went wrong on this page. Reload it to continue.",
        }),
      ),
    ];

    return () => unsubs.forEach((unsub) => unsub());
  }, [trackPage, rememberUrl, scrapePresence]);

  useEffect(() => {
    if (startUrl) {
      window.electronAPI.view.loadUrl(startUrl);
    }
  }, [startUrl]);

  useEffect(() => {
    if (settingsOpen) {
      window.electronAPI.view.setSettingsOpen(true);
    } else {
      const timer = setTimeout(() => {
        window.electronAPI.view.setSettingsOpen(false);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [settingsOpen]);

  useEffect(() => {
    // Only hide the Crunchyroll view for fatal load errors. Hiding it during
    // the opening eyecatch (or sizing it to 0x0) breaks Widevine on watch pages.
    window.electronAPI.view.setIsLoading(!!loadError);
  }, [loadError]);

  const retry = useCallback(() => {
    failedRef.current = false;
    setLoadError(null);
    window.electronAPI.view.reload();
  }, []);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const toggleSettings = useCallback(() => setSettingsOpen((open) => !open), []);

  return (
    <div className="shell">
      {windowState !== "fullscreen" && (
        <TitleBar
          windowState={windowState}
          snow={appearance.snowActive}
          nowPlaying={nowPlaying}
          troubled={!!loadError}
          settingsOpen={settingsOpen}
          onSettingsToggle={toggleSettings}
        />
      )}

      <div className="stage-area" style={{ backgroundColor: FIRST_COLOR }}>
        {loadError && <ErrorScreen {...loadError} onRetry={retry} />}

        <SettingsPanel
          open={settingsOpen}
          onClose={closeSettings}
          appearance={appearance}
          onAppearanceChange={setAppearance}
        />
      </div>
    </div>
  );
}
