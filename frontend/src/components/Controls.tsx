import React from "react";
import type { ProcessingState } from "../types";

interface ControlsProps {
  state: ProcessingState;
  playbackSpeed: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  canStart: boolean;
}

export const Controls: React.FC<ControlsProps> = ({
  state,
  playbackSpeed,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onSpeedChange,
  canStart,
}) => {
  const speedOptions = [0.5, 1.0, 2.0, 4.0];

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-2">
        {/* Main controls */}
        {state === "idle" || state === "ready" ? (
          <button className="btn-success flex items-center gap-2" onClick={onStart} disabled={!canStart}>
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            Start
          </button>
        ) : null}

        {state === "running" ? (
          <>
            <button className="btn-secondary flex items-center gap-2" onClick={onPause}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
              Pause
            </button>
            <button className="btn-danger flex items-center gap-2" onClick={onStop}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h12v12H6z" />
              </svg>
              Stop
            </button>
          </>
        ) : null}

        {state === "paused" ? (
          <>
            <button className="btn-success flex items-center gap-2" onClick={onResume}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Resume
            </button>
            <button className="btn-danger flex items-center gap-2" onClick={onStop}>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h12v12H6z" />
              </svg>
              Stop
            </button>
          </>
        ) : null}

        {(state === "completed" || state === "idle") ? (
          <button className="btn-secondary flex items-center gap-2" onClick={onReset}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset
          </button>
        ) : null}

        {/* Speed controls */}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-gray-500">Speed:</span>
          {speedOptions.map((s) => (
            <button
              key={s}
              className={`toolbar-btn text-xs ${playbackSpeed === s ? "toolbar-btn-active" : "toolbar-btn-inactive"}`}
              onClick={() => onSpeedChange(s)}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
