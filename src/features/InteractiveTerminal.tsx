import { useMemo, useCallback, useState, useRef, useEffect } from "react";
import {
  skills,
  education,
  achievements,
  certifications,
  workExperience,
} from "~/data/james";
import {
  default_commands,
  buildSkillCommand,
  ResponsiveOptions,
  buildDebugCommand,
  buildSourceCommand,
  createShutdownCommand,
  buildEducationCommand,
  buildAchievementsCommand,
  buildCertificationsCommand,
  buildWorkExperienceCommand,
} from "~/lib/commands";
import { Screen } from "~/features/Screen";
import { useIsDesktop } from "~/hooks/useScreenSize";
import useFocusMonitor from "~/hooks/useFocusMonitor";
import { usePowerCycle } from "~/hooks/usePowerCycle";
import { Monitor as ZoomMonitor, PopupMonitor, Desk } from "~/features/Monitor";
import { BackgroundDebugOverlay } from "~/features/BackgroundDebugOverlay";

const monitorDebugEnabled =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("m") === "debug";

export const InteractiveTerminal = () => {
  const isDesktop = useIsDesktop();
  const [debug, setDebug] = useState(monitorDebugEnabled);
  const debugRef = useRef(debug);
  debugRef.current = debug;

  const [, setResizeTick] = useState(0);
  useEffect(() => {
    // width/height below are derived from window dimensions during render, so we
    // force a re-render on resize to keep them (and the debug overlay) in sync.
    const onResize = () => setResizeTick((tick) => tick + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const imageSize = useMemo(() => {
    let width = 2400;
    let height = 1350;
    if (!isDesktop) {
      width = 746;
      height = 1024;
    }
    return { width, height };
  }, [isDesktop]);

  const {
    currentZoom,
    originPercentage,
    monitorBoundingBox,
    terminalBoundingBox,
    offsetFrom,
    focusMonitor,
    unfocusMonitor,
  } = useFocusMonitor({
    imageSize,
  });

  const { powerState, onPowerOn, onPowerOff, isOn, isTurningOn } =
    usePowerCycle();

  const onMonitorOn = useCallback(() => {
    onPowerOn();
    if (!isDesktop) return;
    focusMonitor();
  }, [onPowerOn, focusMonitor, isDesktop]);

  const onMonitorOff = useCallback(() => {
    onPowerOff();
    if (!isDesktop) return;
    unfocusMonitor();
  }, [onPowerOff, unfocusMonitor, isDesktop]);

  const terminalDimensions = useMemo(
    () => ({
      cols: isDesktop ? 100 : 60,
      rows: 38,
    }),
    [isDesktop],
  );

  const responsiveOptions = useMemo<ResponsiveOptions>(
    () => ({
      isMobile: !isDesktop,
    }),
    [isDesktop],
  );

  const commands = useMemo(
    () => [
      ...default_commands(responsiveOptions),
      buildSkillCommand(skills, responsiveOptions),
      buildWorkExperienceCommand(workExperience, responsiveOptions),
      buildEducationCommand(education, responsiveOptions),
      buildCertificationsCommand(certifications, responsiveOptions),
      buildAchievementsCommand(achievements, responsiveOptions),
      buildSourceCommand(),
      createShutdownCommand(onMonitorOff),
      buildDebugCommand(() => debugRef.current, setDebug),
    ],
    [responsiveOptions, onMonitorOff],
  );

  const terminalOptions = useMemo(
    () => ({
      theme: {
        background: "#1a1b26",
        foreground: "#a9b1d6",
        cursor: "#c0caf5",
      },
      fontSize: isDesktop ? 14 : 12,
      cursorBlink: true,
      fontFamily: '"VT323", "Press Start 2P", monospace',
      lineHeight: 1.2,
      letterSpacing: isDesktop ? 1.5 : 1,
      cols: terminalDimensions.cols,
      rows: terminalDimensions.rows,
    }),
    [isDesktop, terminalDimensions.cols, terminalDimensions.rows],
  );

  const margin = 16; // Based on PopupMonitor padding
  let width = window.innerWidth - margin * 2;
  let height = (window.innerHeight * 3) / 5 - margin * 2;
  if (isDesktop || isTurningOn) {
    width = terminalBoundingBox.width;
    height = terminalBoundingBox.height;
  }

  let Monitor = isOn ? PopupMonitor : ZoomMonitor;

  if (isDesktop || isTurningOn) {
    Monitor = ZoomMonitor;
  }

  return (
    <>
      <Desk
        currentZoom={currentZoom}
        originPercentage={originPercentage}
        imageSize={imageSize}
        offsetFrom={offsetFrom}
      >
        <Monitor
          monitorBoundingBox={monitorBoundingBox}
          terminalBoundingBox={terminalBoundingBox}
          isPowered={isOn || isTurningOn}
          onPowerClick={isOn ? onMonitorOff : onMonitorOn}
        >
          <Screen
            powerState={powerState}
            terminalOptions={terminalOptions}
            commands={commands}
            debug={debug}
            realResolution={{
              width,
              height,
            }}
            desiredResolution={{
              width: isDesktop || isTurningOn ? 960 : width,
              height: isDesktop || isTurningOn ? 720 : height,
            }}
          />
        </Monitor>
      </Desk>
      {monitorDebugEnabled && (
        <BackgroundDebugOverlay
          currentZoom={currentZoom}
          originPercentage={originPercentage}
          offsetFrom={offsetFrom}
          imageSize={imageSize}
          monitorBoundingBox={monitorBoundingBox}
          terminalBoundingBox={terminalBoundingBox}
        />
      )}
    </>
  );
};
