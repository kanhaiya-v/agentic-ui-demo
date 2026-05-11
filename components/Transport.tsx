"use client";

// Bottom transport bar: play/pause, step, reset, progress scrub, and run meta.

import { Icon } from "./icons";

interface TransportProps {
  playing: boolean;
  status: "idle" | "running" | "paused" | "done";
  progress: number;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
}

export function Transport({
  playing,
  status,
  progress,
  onPlayPause,
  onStep,
  onReset,
}: TransportProps) {
  const ctrlDisabled = status === "paused" || status === "done";
  return (
    <div className="transport">
      <button
        className="icon-btn"
        onClick={onPlayPause}
        disabled={ctrlDisabled}
        title="Play / pause"
      >
        {playing ? <Icon.pause /> : <Icon.play />}
      </button>
      <button
        className="icon-btn"
        onClick={onStep}
        disabled={ctrlDisabled}
        title="Step"
      >
        <Icon.step />
      </button>
      <button className="icon-btn" onClick={onReset} title="Restart">
        <Icon.reset />
      </button>
      <span className="mono" style={{ fontSize: 11 }}>
        {Math.round(progress * 100)
          .toString()
          .padStart(2, "0")}
        %
      </span>
      <div className="scrub">
        <div className="scrub-fill" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="spacer" />
      <span className="mono" style={{ fontSize: 11 }}>
        agent: contract-reviewer · model: opus-4.5 · seed: 8c3a
      </span>
    </div>
  );
}
