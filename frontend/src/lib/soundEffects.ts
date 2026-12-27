"use client";

export type SoundType =
  | "tab"
  | "camera"
  | "mode"
  | "sample"
  | "scanStart"
  | "scanSuccess"
  | "issue"
  | "pay"
  | "action"
  | "error";

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  delaySec = 0
) {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playSound(sound: SoundType) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (sound) {
    case "tab":
      // Same consistent 2-tone UI blip when switching between top navigation tabs
      playTone(ctx, 520, 680, 0.06, "sine", 0.07);
      break;

    case "camera":
      // Same consistent CCTV relay tick when switching between the 10 corridor cameras
      playTone(ctx, 1080, 820, 0.038, "triangle", 0.07);
      break;

    case "mode":
      // Same consistent toggle click when switching Photo / Video / Cam
      playTone(ctx, 440, 587, 0.05, "triangle", 0.07);
      break;

    case "sample":
      // Clean data-load chime when loading sample frames or sample video
      playTone(ctx, 620, 620, 0.055, "sine", 0.06, 0);
      playTone(ctx, 880, 880, 0.08, "sine", 0.07, 0.055);
      break;

    case "scanStart":
      // Radar / ANPR scanner sweep
      playTone(ctx, 320, 980, 0.19, "sine", 0.085, 0);
      playTone(ctx, 640, 1280, 0.12, "triangle", 0.04, 0.06);
      break;

    case "scanSuccess":
      // Detection lock-on chime
      playTone(ctx, 587, 587, 0.07, "sine", 0.08, 0);
      playTone(ctx, 880, 988, 0.11, "sine", 0.085, 0.075);
      break;

    case "issue":
      // Official E-Challan dispatch confirmation chord
      playTone(ctx, 440, 440, 0.11, "triangle", 0.07, 0);
      playTone(ctx, 554, 554, 0.11, "triangle", 0.06, 0.04);
      playTone(ctx, 659, 659, 0.16, "sine", 0.08, 0.08);
      break;

    case "pay":
      // Payment / approval success arpeggio
      playTone(ctx, 523, 523, 0.07, "sine", 0.075, 0);
      playTone(ctx, 659, 659, 0.07, "sine", 0.075, 0.06);
      playTone(ctx, 784, 784, 0.12, "sine", 0.085, 0.12);
      break;

    case "action":
      // Subtle crisp button click (Search, QR PDF, Keyframe, Dispute)
      playTone(ctx, 740, 620, 0.032, "sine", 0.055);
      break;

    case "error":
      // Soft low alert tone
      playTone(ctx, 240, 170, 0.12, "sawtooth", 0.05, 0);
      playTone(ctx, 190, 140, 0.14, "sawtooth", 0.045, 0.11);
      break;
  }
}
