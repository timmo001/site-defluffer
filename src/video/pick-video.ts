/** A rectangle, in CSS pixels or in fractions of another one. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** A `<video>` as the page lays it out. */
export interface VideoCandidate {
  /** The element's box, from the layout viewport's top left. */
  readonly box: Rect;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly fit: string;
  readonly playing: boolean;
  /** The one taken last, now paused or buffering but not ended. */
  readonly waiting: boolean;
  /** A muted loop, as banners and some adverts are. */
  readonly decoration: boolean;
}

export interface VideoView {
  /** The part of the picture in view, in fractions of the viewport. */
  readonly crop: Rect;
  /** Where that part sits in the whole picture, in fractions of the picture. */
  readonly part: Rect;
}

// Thumbnails, hover previews and corner adverts are all smaller than this
const SMALLEST_SHARE = 0.1;

const IN_VIEW = 0.5;

/** The picture inside the element's box, without the bars around it. */
function pictureOf({ box, videoWidth, videoHeight, fit }: VideoCandidate) {
  if (fit !== "contain" && fit !== "scale-down") {
    return box;
  }

  const scale = Math.min(box.w / videoWidth, box.h / videoHeight);
  const w = videoWidth * scale;
  const h = videoHeight * scale;

  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

function overlap(a: Rect, b: Rect): Rect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);

  return {
    x,
    y,
    w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x),
    h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y)
  };
}

const within = (part: Rect, whole: Rect): Rect => ({
  x: (part.x - whole.x) / whole.w,
  y: (part.y - whole.y) / whole.h,
  w: part.w / whole.w,
  h: part.h / whole.h
});

export interface PickedVideo<T extends VideoCandidate> {
  readonly video: T;
  readonly view: VideoView;
}

function largestOf<T extends VideoCandidate>(
  videos: readonly T[],
  viewport: Rect
): PickedVideo<T> | null {
  let best: PickedVideo<T> | null = null;
  // A tall window's extra height isn't room a player could have used
  const room = viewport.w * Math.min(viewport.h, viewport.w * 0.75);
  let largest = room * SMALLEST_SHARE;

  for (const video of videos) {
    if (video.decoration || video.videoWidth <= 0) {
      continue;
    }

    const picture = pictureOf(video);
    const seen = overlap(picture, viewport);
    const area = seen.w * seen.h;

    if (area < largest || area < picture.w * picture.h * IN_VIEW) {
      continue;
    }

    largest = area;
    best = {
      video,
      view: { crop: within(seen, viewport), part: within(seen, picture) }
    };
  }

  return best;
}

/**
 * The largest playing video that is mostly in view, if one is big enough. With
 * none, the one waiting to play again.
 */
export function pickVideo<T extends VideoCandidate>(
  videos: readonly T[],
  viewport: Rect
): PickedVideo<T> | null {
  return (
    largestOf(
      videos.filter((video) => video.playing),
      viewport
    ) ??
    largestOf(
      videos.filter((video) => video.waiting),
      viewport
    )
  );
}
