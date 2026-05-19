import React from "react";

interface VideoPanelProps {
  title: string;
  frameData: string;
  label: string;
  type: "original" | "processed";
  frameIndex?: number;
  totalFrames?: number;
}

export const VideoPanel: React.FC<VideoPanelProps> = ({
  title,
  frameData,
  label,
  type,
  frameIndex = 0,
  totalFrames = 0,
}) => {
  return (
    <div className="card flex flex-col h-full">
      <div className="card-header">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${type === "processed" ? "bg-green-500 animate-pulse" : "bg-blue-500"}`} />
          <span className="font-medium text-sm">{title}</span>
        </div>
        {totalFrames > 0 && (
          <span className="text-xs text-gray-500 font-mono">
            Frame {frameIndex}/{totalFrames}
          </span>
        )}
      </div>

      <div className="flex-1 relative bg-dark-400 rounded-lg overflow-hidden flex items-center justify-center min-h-0">
        {frameData ? (
          <img
            src={`data:image/jpeg;base64,${frameData}`}
            alt={label}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-600">
            <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <span className="text-sm">{label}</span>
          </div>
        )}
      </div>
    </div>
  );
};
