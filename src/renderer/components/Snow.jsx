import { useEffect, useRef } from "react";
import { startSnow } from "../../shared/snow";

export default function Snow(options) {
  const ref = useRef(null);
  const { minFlakes, maxFlakes, opacity } = options;

  useEffect(
    () => startSnow(ref.current, { minFlakes, maxFlakes, opacity }),
    [minFlakes, maxFlakes, opacity],
  );

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: -1, // behind the parent's content; the parent isolates it
      }}
    />
  );
}
