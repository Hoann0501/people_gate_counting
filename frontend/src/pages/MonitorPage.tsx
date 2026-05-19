import React from "react";
import { VideoPanel } from "../components/VideoPanel";
import { StatsCards } from "../components/StatsCards";
import { Controls } from "../components/Controls";
import type { ProcessingState, CountingEvent } from "../types";

interface MonitorPageProps {
  state: ProcessingState;
  originalFrame: string;
  processedFrame: string;
  stats: {
    total_in: number;
    total_out: number;
    current: number;
    fps: number;
    avg_fps: number;
    frame_index: number;
    total_frames: number;
  };
  playbackSpeed: number;
  canStart: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onSpeedChange: (s: number) => void;
}

export const MonitorPage: React.FC<MonitorPageProps> = ({
  state,
  originalFrame,
  processedFrame,
  stats,
  playbackSpeed,
  canStart,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onSpeedChange,
}) => {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-lg font-semibold">Realtime Monitor</h2>
        <p className="text-xs text-gray-500">
          {state === "running" ? "Processing in progress..." :
           state === "paused" ? "Processing paused" :
           state === "completed" ? "Processing completed" :
           "Start processing to see results"}
        </p>
      </div>

      {/* Stats */}
      <div className="px-4 py-2 border-b border-gray-800 flex-shrink-0">
        <StatsCards
          totalIn={stats.total_in}
          totalOut={stats.total_out}
          current={stats.current}
          fps={stats.fps}
          avgFps={stats.avg_fps}
          state={state}
        />
      </div>

      {/* Video panels */}
      <div className="flex-1 grid grid-cols-2 gap-3 p-3 overflow-hidden min-h-0">
        <VideoPanel
          title="Original Video"
          frameData={originalFrame}
          label="Original"
          type="original"
          frameIndex={stats.frame_index}
          totalFrames={stats.total_frames}
        />
        <VideoPanel
          title="Processed Video"
          frameData={processedFrame}
          label="Processed"
          type="processed"
          frameIndex={stats.frame_index}
          totalFrames={stats.total_frames}
        />
      </div>

      {/* Controls */}
      <div className="px-4 py-3 border-t border-gray-800 flex-shrink-0">
        <Controls
          state={state}
          playbackSpeed={playbackSpeed}
          canStart={canStart}
          onStart={onStart}
          onPause={onPause}
          onResume={onResume}
          onStop={onStop}
          onReset={onReset}
          onSpeedChange={onSpeedChange}
        />
      </div>
    </div>
  );
};
