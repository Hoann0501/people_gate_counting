import React, { useEffect, useState } from "react";
import { DrawingCanvas } from "../components/DrawingCanvas";
import { VideoUploader } from "../components/VideoUploader";
import type {
  VideoUploadResponse,
  Point,
  DirectionType,
  DrawingMode,
  ModelSettings,
  DisplayOptions,
} from "../types";

interface SetupPageProps {
  video: VideoUploadResponse | null;
  onVideoUploaded: (v: VideoUploadResponse) => void;
  linePoints: Point[] | null;
  roiPoints: Point[];
  drawingMode: DrawingMode;
  direction: DirectionType;
  useROI: boolean;
  modelSettings: ModelSettings;
  displayOptions: DisplayOptions;
  frameData: string;
  onLineComplete: (pts: [Point, Point]) => void;
  onRoiPointAdd: (pt: Point) => void;
  onRoiFinish: () => void;
  onClearLine: () => void;
  onClearROI: () => void;
  onDirectionChange: (d: DirectionType) => void;
  onUseROIChange: (v: boolean) => void;
}

export const SetupPage: React.FC<SetupPageProps> = ({
  video,
  onVideoUploaded,
  linePoints,
  roiPoints,
  drawingMode,
  direction,
  useROI,
  frameData,
  onLineComplete,
  onRoiPointAdd,
  onRoiFinish,
  onClearLine,
  onClearROI,
  onDirectionChange,
  onUseROIChange,
}) => {
  const hints: Record<DrawingMode, string> = {
    select: "Click 'Line' or 'ROI' mode to draw a counting area.",
    line: "Click 2 points to draw the counting line.",
    roi: "Click points to draw ROI polygon. Double-click or click 'Finish ROI' to close.",
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Page Header */}
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-lg font-semibold">Setup Counting Area</h2>
        <p className="text-xs text-gray-500">{hints[drawingMode]}</p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Upload + Info */}
        <div className="w-72 border-r border-gray-800 overflow-y-auto p-4 space-y-4 flex-shrink-0">
          <VideoUploader onVideoUploaded={onVideoUploaded} currentVideo={video} />

          {video && (
            <div className="panel-section">
              <div className="panel-title">Video Info</div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">File</span>
                  <span className="text-gray-300 font-medium truncate ml-2 max-w-[150px]">{video.filename}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Resolution</span>
                  <span className="text-gray-300 font-mono">{video.metadata.width} x {video.metadata.height}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">FPS</span>
                  <span className="text-gray-300 font-mono">{video.metadata.fps.toFixed(1)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Frames</span>
                  <span className="text-gray-300 font-mono">{video.metadata.total_frames.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Duration</span>
                  <span className="text-gray-300 font-mono">{video.metadata.duration.toFixed(1)}s</span>
                </div>
              </div>
            </div>
          )}

          {/* Coordinates display */}
          <div className="panel-section">
            <div className="panel-title">Coordinates</div>
            {linePoints && linePoints.length === 2 ? (
              <div className="coords-display space-y-1">
                <div>Line Point 1: {Math.round(linePoints[0].x)}, {Math.round(linePoints[0].y)}</div>
                <div>Line Point 2: {Math.round(linePoints[1].x)}, {Math.round(linePoints[1].y)}</div>
              </div>
            ) : (
              <div className="coords-display">No line drawn</div>
            )}
            <div className="mt-2 coords-display">
              {roiPoints.length > 0 ? (
                <div>
                  <div>ROI Points ({roiPoints.length}):</div>
                  {roiPoints.slice(0, 5).map((pt, i) => (
                    <div key={i}>{i + 1}: ({Math.round(pt.x)}, {Math.round(pt.y)})</div>
                  ))}
                  {roiPoints.length > 5 && <div>...+{roiPoints.length - 5} more</div>}
                </div>
              ) : (
                "No ROI drawn"
              )}
            </div>
          </div>
        </div>

        {/* Right: Canvas */}
        <div className="flex-1 p-4 overflow-hidden flex flex-col">
          <DrawingCanvas
            imageUrl={frameData}
            width={video?.metadata.width || 1280}
            height={video?.metadata.height || 720}
            mode={drawingMode}
            linePoints={linePoints}
            roiPoints={roiPoints}
            onLineComplete={onLineComplete}
            onRoiPointAdd={onRoiPointAdd}
            onRoiFinish={onRoiFinish}
            onClearLine={onClearLine}
            onClearROI={onClearROI}
          />

          {/* Drawing instructions */}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <span className="w-6 h-3 bg-green-500 rounded-sm" />
              <span>Counting Line</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 border-2 border-cyan-400 rounded-sm" />
              <span>ROI Polygon</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-purple-500 rounded-full" />
              <span>Track Points</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
