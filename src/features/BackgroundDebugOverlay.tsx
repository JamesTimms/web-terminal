import { useEffect, useState } from "react";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface BackgroundDebugOverlayProps {
  currentZoom: number;
  originPercentage: { x: number; y: number };
  offsetFrom: { left: number; top: number };
  imageSize: { width: number; height: number };
  monitorBoundingBox: Box;
  terminalBoundingBox: Box;
}

export const BackgroundDebugOverlay = ({
  currentZoom,
  originPercentage,
  offsetFrom,
  imageSize,
  monitorBoundingBox,
  terminalBoundingBox,
}: BackgroundDebugOverlayProps) => {
  // Viewport-anchored overlay (rendered outside the zoomed <Desk>) used to debug
  // monitor centering and other positional issues. Enabled via the ?m=debug query.

  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    const onResize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const vw = Math.round(viewport.width);
  const vh = Math.round(viewport.height);

  // The <Desk> is fixed/inset-0 (so its local space matches the viewport) and
  // scaled by currentZoom about originPercentage. Replicate that transform so
  // the box outlines below land exactly where the real monitor renders.
  const originX = (originPercentage.x / 100) * viewport.width;
  const originY = (originPercentage.y / 100) * viewport.height;
  const toScreen = (box: Box) => ({
    left: originX + (box.left - originX) * currentZoom,
    top: originY + (box.top - originY) * currentZoom,
    width: box.width * currentZoom,
    height: box.height * currentZoom,
  });

  const monitorScreen = toScreen(monitorBoundingBox);
  const monitorCenterX = monitorScreen.left + monitorScreen.width / 2;
  const monitorCenterY = monitorScreen.top + monitorScreen.height / 2;
  const deltaX = Math.round(monitorCenterX - viewport.width / 2);
  const deltaY = Math.round(monitorCenterY - viewport.height / 2);

  const boxes: { label: string; box: Box; color: string }[] = [
    { label: "monitor", box: monitorBoundingBox, color: "#22d3ee" },
    { label: "terminal", box: terminalBoundingBox, color: "#a3e635" },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] font-mono text-base leading-tight text-fuchsia-300">
      {/* Rule-of-thirds guides */}
      {[1 / 3, 2 / 3].map((fraction) => (
        <div
          key={`v-${fraction}`}
          className="absolute inset-y-0 w-px bg-fuchsia-400/20"
          style={{ left: `${fraction * 100}%` }}
        />
      ))}
      {[1 / 3, 2 / 3].map((fraction) => (
        <div
          key={`h-${fraction}`}
          className="absolute inset-x-0 h-px bg-fuchsia-400/20"
          style={{ top: `${fraction * 100}%` }}
        />
      ))}

      {/* Viewport center crosshair */}
      <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-fuchsia-500/70" />
      <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-fuchsia-500/70" />
      <div className="absolute top-1/2 left-1/2 ml-2 -translate-y-full rounded bg-black/80 px-1 whitespace-nowrap">
        viewport center {Math.round(vw / 2)}×{Math.round(vh / 2)}
      </div>

      {/* On-screen monitor / terminal box outlines */}
      {boxes.map(({ label, box, color }) => {
        const screen = toScreen(box);
        return (
          <div
            key={label}
            className="absolute border"
            style={{
              left: screen.left,
              top: screen.top,
              width: screen.width,
              height: screen.height,
              borderColor: color,
            }}
          >
            <div
              className="absolute top-0 left-0 rounded-br bg-black/80 px-1 whitespace-nowrap"
              style={{ color }}
            >
              {label}
            </div>
            {/* Box center marker */}
            <div
              className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border"
              style={{ borderColor: color }}
            />
          </div>
        );
      })}

      {/* Diagnostics panel */}
      <div className="absolute top-4 right-4 rounded bg-black/80 p-2">
        <div className="text-fuchsia-200">MONITOR DEBUG (?m=debug)</div>
        <div>
          viewport {vw}×{vh}
        </div>
        <div>zoom {currentZoom.toFixed(3)}</div>
        <div>
          origin {originPercentage.x.toFixed(1)}%,{" "}
          {originPercentage.y.toFixed(1)}%
        </div>
        <div>
          offset L {Math.round(offsetFrom.left)}, T {Math.round(offsetFrom.top)}
        </div>
        <div>
          image {imageSize.width}×{imageSize.height}
        </div>
        <div>
          monitor box {Math.round(monitorBoundingBox.left)},
          {Math.round(monitorBoundingBox.top)} {monitorBoundingBox.width}×
          {monitorBoundingBox.height}
        </div>
        <div>
          terminal box {Math.round(terminalBoundingBox.left)},
          {Math.round(terminalBoundingBox.top)} {terminalBoundingBox.width}×
          {terminalBoundingBox.height}
        </div>
        <div
          className={
            deltaX === 0 && deltaY === 0 ? "text-lime-300" : "text-amber-300"
          }
        >
          monitor Δ from center {deltaX > 0 ? "+" : ""}
          {deltaX}, {deltaY > 0 ? "+" : ""}
          {deltaY}
        </div>
      </div>
    </div>
  );
};

export default BackgroundDebugOverlay;
