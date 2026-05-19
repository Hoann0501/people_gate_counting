import React from "react";

interface StatsCardsProps {
  totalIn: number;
  totalOut: number;
  current: number;
  fps: number;
  avgFps: number;
  state: string;
}

export const StatsCards: React.FC<StatsCardsProps> = ({
  totalIn,
  totalOut,
  current,
  fps,
  avgFps,
  state,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <div className="stat-card">
        <div className="stat-value text-green-400">{totalIn}</div>
        <div className="stat-label text-green-400">IN</div>
      </div>
      <div className="stat-card">
        <div className="stat-value text-red-400">{totalOut}</div>
        <div className="stat-label text-red-400">OUT</div>
      </div>
      <div className="stat-card">
        <div className={`stat-value ${current >= 0 ? "text-yellow-400" : "text-red-400"}`}>
          {current}
        </div>
        <div className="stat-label text-yellow-400">CURRENT</div>
      </div>
      <div className="stat-card">
        <div className="stat-value text-primary-400">{fps.toFixed(1)}</div>
        <div className="stat-label text-primary-400">FPS</div>
      </div>
    </div>
  );
};

export const MiniStatsBar: React.FC<StatsCardsProps> = (props) => {
  return (
    <div className="flex items-center gap-4 text-xs font-mono">
      <span className="text-green-400">IN: {props.totalIn}</span>
      <span className="text-red-400">OUT: {props.totalOut}</span>
      <span className="text-yellow-400">NOW: {props.current}</span>
      <span className="text-primary-400">FPS: {props.fps.toFixed(1)}</span>
      <span className="text-gray-500">AVG: {props.avgFps.toFixed(1)}</span>
    </div>
  );
};
