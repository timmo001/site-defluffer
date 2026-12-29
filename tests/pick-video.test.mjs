import assert from "node:assert/strict";
import test from "node:test";
import { pickVideo } from "../src/video/pick-video.ts";

const viewport = { x: 0, y: 0, w: 1400, h: 800 };

/**
 * @param {import("../src/video/pick-video.ts").Rect} box
 * @param {Partial<import("../src/video/pick-video.ts").VideoCandidate>} [more]
 */
const video = (box, more) => ({
  box,
  videoWidth: 1920,
  videoHeight: 1080,
  fit: "contain",
  playing: true,
  waiting: false,
  decoration: false,
  ...more
});

const player = video({ x: 0, y: 0, w: 1040, h: 585 });

const whole = { x: 0, y: 0, w: 1, h: 1 };

await test("takes the player, not a preview, advert or stopped video", () => {
  const picked = pickVideo(
    [
      video({ x: 1100, y: 500, w: 290, h: 163 }),
      video({ x: 0, y: 0, w: 1400, h: 788 }, { decoration: true }),
      video({ x: 0, y: 0, w: 1400, h: 788 }, { playing: false }),
      player
    ],
    viewport
  );

  assert.deepEqual(picked?.view, {
    crop: { x: 0, y: 0, w: 1040 / 1400, h: 585 / 800 },
    part: whole
  });
});

await test("keeps a paused video only while no other one plays", () => {
  const paused = video(
    { x: 0, y: 0, w: 1040, h: 585 },
    { playing: false, waiting: true }
  );

  const smaller = video({ x: 0, y: 0, w: 640, h: 360 });

  assert.equal(pickVideo([paused], viewport)?.video, paused);
  assert.equal(pickVideo([paused, smaller], viewport)?.video, smaller);
});

await test("takes nothing when only a small preview plays", () => {
  assert.equal(
    pickVideo([video({ x: 20, y: 20, w: 360, h: 203 })], viewport),
    null
  );
});

await test("takes the player in a tall window on an upright monitor", () => {
  const upright = { x: 0, y: 0, w: 1056, h: 1809 };

  assert.notEqual(
    pickVideo([video({ x: 20, y: 76, w: 626, h: 352 })], upright),
    null
  );
});

await test("leaves out the bars around the picture", () => {
  const picked = pickVideo([video({ x: 0, y: 0, w: 1280, h: 800 })], viewport);

  assert.deepEqual(picked?.view, {
    crop: { x: 0, y: 40 / 800, w: 1280 / 1400, h: 720 / 800 },
    part: whole
  });
});

await test("gives the part in view of a video scrolled partly off", () => {
  const scrolled = video({ x: 0, y: -117, w: 1040, h: 585 });

  assert.deepEqual(pickVideo([scrolled], viewport)?.view, {
    crop: { x: 0, y: 0, w: 1040 / 1400, h: 468 / 800 },
    part: { x: 0, y: 117 / 585, w: 1, h: 468 / 585 }
  });
  assert.equal(
    pickVideo([video({ x: 0, y: -400, w: 1040, h: 585 })], viewport),
    null
  );
});
