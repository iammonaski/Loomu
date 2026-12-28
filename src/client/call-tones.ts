interface ToneStep {
  frequency: number;
  offset: number;
  duration: number;
}

function playToneSequence(tones: readonly ToneStep[]): void {
  if (typeof window === "undefined") return;
  const AudioContextClass =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return;

  try {
    const context = new AudioContextClass();
    const start = context.currentTime + 0.01;
    for (const tone of tones) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(tone.frequency, start + tone.offset);
      gain.gain.setValueAtTime(0.0001, start + tone.offset);
      gain.gain.exponentialRampToValueAtTime(0.18, start + tone.offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + tone.offset + tone.duration
      );
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start + tone.offset);
      oscillator.stop(start + tone.offset + tone.duration + 0.02);
    }
    void context.resume().catch(() => undefined);
    window.setTimeout(() => {
      void context.close().catch(() => undefined);
    }, 800);
  } catch (error) {
    console.error("[calls] failed to play call tone", error);
  }
}

/** Play a short ascending two-tone chime when a call starts or is joined. */
export function playCallStartTone(): void {
  playToneSequence([
    { frequency: 587, offset: 0, duration: 0.14 },
    { frequency: 740, offset: 0.16, duration: 0.22 },
  ]);
}

/** Play a short descending two-tone hang-up sound for a call ending. */
export function playCallEndTone(): void {
  playToneSequence([
    { frequency: 740, offset: 0, duration: 0.16 },
    { frequency: 587, offset: 0.22, duration: 0.24 },
  ]);
}
