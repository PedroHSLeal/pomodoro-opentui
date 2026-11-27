import { file } from "bun";

import { Audio } from "@opentui/core";

// @ts-ignore
import click from "../audios/click.wav" with { type: "file" };
// @ts-ignore
import start from "../audios/start-countdown.wav" with { type: "file" };
// @ts-ignore
import finishAll from "../audios/finish-everything.wav" with { type: "file" };

export type Sounds = "click" | "start" | "finishAll";

const SOUNDS: {
  [key in Sounds]: { source: Uint8Array<ArrayBuffer>; id: number | null };
} = {
  click: { source: await file(click).bytes(), id: null },
  start: { source: await file(start).bytes(), id: null },
  finishAll: { source: await file(finishAll).bytes(), id: null },
};

/** null when there is no audio device (sound is optional). */
const audio = (() => {
  try {
    const engine = Audio.create({ autoStart: false });
    engine.start();
    return engine;
  } catch {
    return null;
  }
})();

export function loadAllSounds() {
  if (!audio) return;
  for (const key in SOUNDS) {
    try {
      SOUNDS[key as Sounds].id = audio.loadSound(SOUNDS[key as Sounds].source);
    } catch {
      // Leave this sound silent.
    }
  }
}

/** Sound is cosmetic: a missing device or unloaded sound must not break the UI. */
export function play(source: Sounds) {
  const id = SOUNDS[source].id;
  if (id === null || !audio?.isStarted()) return;

  try {
    audio.play(id);
  } catch {
    // ignore
  }
}
