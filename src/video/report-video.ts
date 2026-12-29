import type { BooleanSettingDefinition as SettingDefinition } from "../settings.js";
import {
  pickVideo,
  type VideoCandidate,
  type VideoView
} from "./pick-video.js";

export const VIDEO_PORT = "video-report";

export interface VideoReport {
  /** Resent when the viewport changes size, even if the fractions don't. */
  readonly viewport: readonly [number, number];
  readonly video: VideoView | null;
}

const INTERVAL_MS = 200;

// Long enough to ride out buffering and the swap to and from an advert
const HOLD_MS = 2000;

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- JSON.stringify hands the replacer every value in the report.
const rounded = (_key: string, value: unknown) =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Only the numbers are rounded.
  typeof value === "number" ? Math.round(value * 10000) / 10000 : value;

interface PageVideo extends VideoCandidate {
  readonly element: HTMLVideoElement;
}

function candidate(
  video: HTMLVideoElement,
  taken: HTMLVideoElement | null
): PageVideo[] {
  if (
    !video.checkVisibility({
      opacityProperty: true,
      visibilityProperty: true
    }) ||
    video === document.pictureInPictureElement
  ) {
    return [];
  }

  const { left, top, width, height } = video.getBoundingClientRect();

  return [
    {
      element: video,
      box: { x: left, y: top, w: width, h: height },
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      fit: getComputedStyle(video).objectFit,
      playing: !video.paused && !video.ended && video.readyState >= 2,
      waiting: video === taken && !video.ended,
      decoration: video.loop && video.muted
    }
  ];
}

// Viva+ plays through Mux's player, which keeps its video in shadow roots
const PLAYERS = "mux-player, mux-video";

function videosIn(root: ParentNode): HTMLVideoElement[] {
  return [
    ...root.querySelectorAll("video"),
    ...[...root.querySelectorAll(PLAYERS)].flatMap((player) =>
      player.shadowRoot ? videosIn(player.shadowRoot) : []
    )
  ];
}

function measure(taken: HTMLVideoElement | null) {
  const view = window.visualViewport;
  const scale = view?.scale ?? 1;

  // The visual viewport's own size leaves out the scrollbar, which is captured
  return pickVideo(
    videosIn(document).flatMap((video) => candidate(video, taken)),
    {
      x: view?.offsetLeft ?? 0,
      y: view?.offsetTop ?? 0,
      w: window.innerWidth / scale,
      h: window.innerHeight / scale
    }
  );
}

/** The video last picked in this page, if any. */
interface Taken {
  video: HTMLVideoElement | null;
}

/** Reports the video while `port` is open, and does nothing otherwise. */
function watch(
  port: chrome.runtime.Port,
  setting: SettingDefinition,
  taken: Taken
) {
  let enabled = false;
  let held: VideoView | null = null;
  let seenAt = 0;
  let sent = "";
  let queued = false;

  const report = () => {
    queued = false;

    const found = enabled ? measure(taken.video) : null;

    if (found) {
      taken.video = found.video.element;
      held = found.view;
      seenAt = Date.now();
    } else if (!enabled || Date.now() - seenAt > HOLD_MS) {
      held = null;
    }

    const message: VideoReport = {
      viewport: [window.innerWidth, window.innerHeight],
      video: held
    };

    const next = JSON.stringify(message, rounded);

    if (next !== sent) {
      port.postMessage(message);
    }

    sent = next;
  };

  const soon = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(report);
    }
  };

  const readSetting = () => {
    chrome.storage.local.get({ [setting.key]: setting.default }, (result) => {
      enabled = result[setting.key] !== false;
      report();
    });
  };

  const timer = setInterval(report, INTERVAL_MS);
  const listening = new AbortController();
  const options = { capture: true, passive: true, signal: listening.signal };

  addEventListener("scroll", soon, options);
  addEventListener("resize", soon, options);
  chrome.storage.onChanged.addListener(readSetting);

  port.onDisconnect.addListener(() => {
    clearInterval(timer);
    listening.abort();
    chrome.storage.onChanged.removeListener(readSetting);
  });

  readSetting();
}

/** Waits for the extension's background to ask where the video is. */
export function registerVideoReport(setting: SettingDefinition) {
  // Kept between ports, so a paused video is still known when asked again
  const taken: Taken = { video: null };

  chrome.runtime.onConnect.addListener((port) => {
    if (port.name === VIDEO_PORT) {
      watch(port, setting, taken);
    }
  });
}
