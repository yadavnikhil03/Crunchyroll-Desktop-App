import { useState, useEffect, useRef, useCallback } from "react";
import TitleBar from "./components/TitleBar";
import SettingsPanel from "./components/SettingsPanel";
import Snow from "./components/Snow";
import { PAGE_SCRAPE_JS, contextFromUrl, activityFromPage } from "./presence";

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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [startUrl, setStartUrl] = useState(null);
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

  const scrapePresence = useCallback(async () => {
    const url = trackedUrlRef.current;
    try {
      const raw = await window.electronAPI.view.scrape(PAGE_SCRAPE_JS);
      // The page may have changed while the script ran.
      if (!raw || url !== trackedUrlRef.current) return;
      const activity = activityFromPage(JSON.parse(raw));
      if (activity) window.electronAPI.discord.update(activity);
    } catch {}
  }, []);

  const trackPage = useCallback(
    (url) => {
      if (url === trackedUrlRef.current) return;
      trackedUrlRef.current = url;

      clearTimeout(scrapeTimerRef.current);
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;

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
    [scrapePresence],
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
        setLoading(false);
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
        setLoading(false);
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
    // the initial splash (or sizing it to 0x0) breaks Widevine on watch pages.
    window.electronAPI.view.setIsLoading(!!loadError);
  }, [loadError]);

  const retry = useCallback(() => {
    failedRef.current = false;
    setLoadError(null);
    setLoading(true);
    window.electronAPI.view.reload();
  }, []);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const isFullscreen = windowState === "fullscreen";

  return (
    <div className="flex flex-col h-screen w-screen bg-cr-dark">
      {!isFullscreen && (
        <TitleBar
          windowState={windowState}
          snow={appearance.snowActive}
          onSettingsToggle={() => setSettingsOpen((open) => !open)}
        />
      )}

      <div className="relative flex-1 overflow-hidden">
        {loading && !loadError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center cr-backdrop">
            {appearance.snowActive && <Snow maxFlakes={70} />}
            <div className="relative flex flex-col items-center gap-8">
              <div className="relative flex items-center justify-center w-16 h-16">
                <div className="absolute w-full h-full border-[3px] border-white/5 rounded-full" />
                <div className="absolute w-full h-full border-[3px] border-cr-orange border-t-transparent border-l-transparent rounded-full animate-spin" style={{ animationDuration: '1.2s' }} />
                <div className="absolute w-10 h-10 bg-cr-orange rounded-full opacity-10 animate-pulse" style={{ filter: 'blur(8px)' }} />
              </div>
              <span className="text-[#a0a0a0] text-xs font-semibold tracking-[var(--cr-track-eyebrow)] uppercase">
                Loading Crunchyroll
              </span>
            </div>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center cr-backdrop">
            {appearance.snowActive && <Snow maxFlakes={70} />}
            <div className="relative flex flex-col items-center gap-5 px-10 py-10 text-center cr-glass rounded-[var(--radius-modal)] shadow-[var(--shadow-raised)]">
              <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mb-1">
                <svg className="w-7 h-7 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-gray-100 text-lg font-semibold tracking-[var(--cr-track-tight)] text-balance">
                  {loadError.title}
                </h3>
                <p className="text-[#888] text-sm max-w-[260px] leading-relaxed text-pretty">
                  {loadError.message}
                </p>
              </div>
              <button
                onClick={retry}
                className="mt-4 px-8 py-2.5 rounded-full bg-cr-orange hover:bg-[#ff8c3a] text-white text-sm font-semibold tracking-wide transition-[color,background-color,box-shadow,transform] duration-300 hover:shadow-[var(--shadow-accent)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-none"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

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
