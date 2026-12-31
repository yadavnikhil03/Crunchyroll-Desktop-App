import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Card from "../art/Cards";
import Wordmark, { Kana } from "../art/Wordmark";
import { closeIris, openIris, RING_NAMES } from "./iris";
import { playJingle } from "./jingle";
import "../styles/fonts.css";
import "../art/art.css";
import "./stage.css";

const FADE_MS = 200;
const MOVE_THRESHOLD = 8;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function timeLeft({ position, duration }) {
  if (!duration) return null;
  const minutes = Math.ceil((duration - position) / 60);
  if (minutes < 1) return null;
  return minutes === 1 ? "1 minute left" : `${minutes} minutes left`;
}

function BreakWords({ info }) {
  const name = info.series || info.title;
  const size = name.length > 48 ? "small" : name.length > 22 ? "medium" : "large";
  return (
    <>
      <h1 className={`break-title is-${size}`}>{name}</h1>
      {info.label && <p className="break-episode">{info.label}</p>}
      {info.series && info.title && <p className="break-line">{info.title}</p>}
      {timeLeft(info) && <p className="break-line">{timeLeft(info)}</p>}
    </>
  );
}

function Stage({ scene }) {
  const cardRef = useRef(null);
  const ringsRef = useRef(null);
  const [status, setStatus] = useState(scene.status || null);

  useEffect(() => {
    const card = cardRef.current;
    const rings = ringsRef.current;
    const covers = scene.kind !== "launch";
    let entered = Promise.resolve();

    if (covers && scene.animate) entered = closeIris(card, rings);
    if (scene.jingle) playJingle();

    window.stageAPI.onStatus(setStatus);
    window.stageAPI.onLeave(async () => {
      await entered;
      if (scene.animate) {
        await openIris(card, rings);
      } else {
        card.classList.add("is-leaving");
        await wait(FADE_MS);
      }
      window.stageAPI.done();
    });

    // A view that appears under a resting mouse gets a mousemove at once, so
    // only count real movement.
    let origin = null;
    const onMove = ({ screenX, screenY }) => {
      origin ??= { screenX, screenY };
      const moved = Math.hypot(screenX - origin.screenX, screenY - origin.screenY);
      if (scene.kind === "break" && moved > MOVE_THRESHOLD) {
        window.stageAPI.dismiss();
      }
    };
    window.addEventListener("mousemove", onMove);
    for (const type of ["pointerdown", "keydown", "wheel"]) {
      window.addEventListener(type, () => window.stageAPI.dismiss());
    }
  }, [scene]);

  return (
    <>
      <div ref={cardRef} className="stage-card">
        <Card id={scene.card} still={!scene.animate}>
          {scene.kind === "break" ? (
            <BreakWords info={scene.nowPlaying} />
          ) : (
            <>
              <Wordmark />
              <Kana />
              <p className="card-edition">
                Crunchyroll Desktop App, special version
              </p>
            </>
          )}
        </Card>
        {status && (
          <p className="stage-status" role="status">
            {status}
          </p>
        )}
      </div>
      <svg ref={ringsRef} className="stage-rings" aria-hidden="true">
        {RING_NAMES.map((name) => (
          <path key={name} className={`ring-${name}`} fillRule="evenodd" />
        ))}
      </svg>
    </>
  );
}

window.stageAPI.getScene().then((scene) => {
  if (!scene) return;
  createRoot(document.getElementById("root")).render(<Stage scene={scene} />);
});
