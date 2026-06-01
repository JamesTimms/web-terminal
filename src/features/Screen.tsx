import { useEffect, useMemo, useRef, useState } from "react";
import { type CrtPowerState } from "~/hooks/usePowerCycle";

import { type Command } from "~/lib/terminal";
import { type TerminalOptions } from "~/components/ui/terminal";
import { Terminal, DesktopBackground } from "~/components/ui/terminal";
import { CrtScreen } from "~/components/ui/crt-screen";

// Percentage inset to keep debug guides clear of the CRT curvature, which
// darkens/clips roughly the outer ~20% of the screen toward the corners.
const SAFE_INSET_PCT = 7;

interface DebugOverlayProps {
  realResolution: { width: number; height: number };
  desiredResolution: { width: number; height: number };
  screenScale: { width: number; height: number };
}

const DebugOverlay = ({
  realResolution,
  desiredResolution,
  screenScale,
}: DebugOverlayProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // Measure the rendered box so the readout stays correct when the user resizes
  // the browser window. ResizeObserver covers layout changes the window listener
  // covers anything that doesn't resize this element.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      setSize({ width: element.offsetWidth, height: element.offsetHeight });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const w = Math.round(size.width);
  const h = Math.round(size.height);
  const halfW = Math.round(size.width / 2);
  const halfH = Math.round(size.height / 2);

  const safeInset = `${SAFE_INSET_PCT}%`;
  // Anchor points just inside the safe area so labels are never clipped.
  const safeEdge = `calc(${SAFE_INSET_PCT}% + 4px)`;

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-0 z-50 font-mono text-base leading-tight text-lime-400"
      style={{
        // Match the Terminal's scaling so the overlay aligns with the visible
        // content area rather than the larger underlying (unscaled) box.
        transform: `scale(${screenScale.width}, ${screenScale.height})`,
        transformOrigin: "top left",
      }}
    >
      {/* Center crosshair */}
      <div className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-lime-400/40" />
      <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-lime-400/40" />

      {/* Safe-area rectangle (curvature clip guide) */}
      <div
        className="absolute rounded border border-dashed border-amber-400/60"
        style={{
          top: safeInset,
          left: safeInset,
          right: safeInset,
          bottom: safeInset,
        }}
      />

      {/* Center marker + coordinate */}
      <div className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-lime-300" />
      <div className="absolute top-1/2 left-1/2 mt-1 ml-2 rounded bg-black/70 px-1 whitespace-nowrap text-lime-300">
        center {halfW}×{halfH}
      </div>

      {/* Width marker along the top of the safe area */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded bg-black/70 px-1 whitespace-nowrap"
        style={{ top: safeEdge }}
      >
        w {w}
      </div>

      {/* Height marker along the left of the safe area */}
      <div
        className="absolute top-1/2 -translate-y-1/2 rounded bg-black/70 px-1 whitespace-nowrap"
        style={{ left: safeEdge }}
      >
        h {h}
      </div>

      {/* Corner coordinates, anchored inside the safe corners so the true
          edge positions stay readable despite curvature clipping. */}
      <div
        className="absolute rounded bg-black/70 px-1 whitespace-nowrap text-cyan-300"
        style={{ top: safeEdge, left: safeEdge }}
      >
        (0,0)
      </div>
      <div
        className="absolute rounded bg-black/70 px-1 whitespace-nowrap text-cyan-300"
        style={{ top: safeEdge, right: safeEdge }}
      >
        ({w},0)
      </div>
      <div
        className="absolute rounded bg-black/70 px-1 whitespace-nowrap text-cyan-300"
        style={{ bottom: safeEdge, left: safeEdge }}
      >
        (0,{h})
      </div>
      <div
        className="absolute rounded bg-black/70 px-1 whitespace-nowrap text-cyan-300"
        style={{ bottom: safeEdge, right: safeEdge }}
      >
        ({w},{h})
      </div>

      {/* Info panel, pushed well inside the top-left safe corner */}
      <div
        className="absolute rounded bg-black/70 p-1.5"
        style={{
          top: `calc(${SAFE_INSET_PCT}% + 22px)`,
          left: safeEdge,
        }}
      >
        <div className="text-lime-300">DEBUG</div>
        <div>
          render {w}×{h}
        </div>
        <div>
          real {Math.round(realResolution.width)}×
          {Math.round(realResolution.height)}
        </div>
        <div>
          desired {Math.round(desiredResolution.width)}×
          {Math.round(desiredResolution.height)}
        </div>
        <div>
          scale {screenScale.width.toFixed(2)}×{screenScale.height.toFixed(2)}
        </div>
      </div>
    </div>
  );
};

interface ScreenProps {
  terminalOptions: TerminalOptions;
  commands: Command[];
  className?: string;
  powerState: CrtPowerState;
  realResolution: {
    width: number;
    height: number;
  };
  desiredResolution: {
    width: number;
    height: number;
  };
  debug?: boolean;
}

export const Screen = ({
  terminalOptions,
  commands,
  className,
  powerState,
  realResolution,
  desiredResolution,
  debug = false,
}: ScreenProps) => {
  const screenScale = useMemo(() => {
    return {
      width: realResolution.width / desiredResolution.width,
      height: realResolution.height / desiredResolution.height,
    };
  }, [realResolution, desiredResolution]);

  return (
    <CrtScreen
      powerState={powerState}
      className={className}
      debug={debug}
      screenSize={{
        // Adjust for the screen scale
        width: realResolution.width * (1 / screenScale.width),
        height: realResolution.height * (1 / screenScale.height),
      }}
    >
      {debug && (
        <DebugOverlay
          realResolution={realResolution}
          desiredResolution={desiredResolution}
          screenScale={screenScale}
        />
      )}
      <DesktopBackground className="h-full w-full bg-slate-800">
        <Terminal
          className="rounded-lg border border-slate-600"
          options={terminalOptions}
          commands={commands}
          bootCommands={[
            "sleep 1000 -s",
            "boot",
            "sleep 250 -s",
            "clear -s",
            "sleep 250 -s",
            "welcome",
          ]}
          screenScale={screenScale}
        />
      </DesktopBackground>
    </CrtScreen>
  );
};
