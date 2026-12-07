const cache: Record<string, HTMLAudioElement> = {};

/**
 * Plays a sound effect. `rate` > 1 raises the pitch (used to climb with the combo).
 */
export function play(name: string, volume = 0.5, rate = 1) {
  if (!cache[name]) {
    const a = new Audio(`/sfx/${name}.mp3`);
    a.preservesPitch = false;
    cache[name] = a;
  }

  const audio = cache[name];
  audio.volume = volume;
  audio.playbackRate = rate;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}
