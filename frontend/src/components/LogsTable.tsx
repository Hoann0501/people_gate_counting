import React from "react";
import type { CountingEvent } from "../types";

interface LogsTableProps {
  events: CountingEvent[];
  onExportCSV: () => void;
  onExportJSON: () => void;
}

export const LogsTable: React.FC<LogsTableProps> = ({
  events,
  onExportCSV,
  onExportJSON,
}) => {
  const formatTime = (ts: number) => {
    if (!ts) return "--:--";
    const d = new Date(ts * 1000);
    return d.toLocaleTimeString();
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="font-semibold">Counting Events</h3>
          <span className="text-xs text-gray-500">{events.length} events recorded</span>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-xs" onClick={onExportCSV}>
            Export CSV
          </button>
          <button className="btn-secondary text-xs" onClick={onExportJSON}>
            Export JSON
          </button>
        </div>
      </div>

      <div className="overflow-auto max-h-96">
        {events.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-gray-600">
            No events yet. Start processing to see counting logs.
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-dark-400 sticky top-0">
              <tr className="text-gray-400 uppercase tracking-wider">
                <th className="px-3 py-2 text-left">#</th>
                <th className="px-3 py-2 text-left">Time</th>
                <th className="px-3 py-2 text-left">Frame</th>
                <th className="px-3 py-2 text-left">Track ID</th>
                <th className="px-3 py-2 text-left">Direction</th>
                <th className="px-3 py-2 text-left">Position (x, y)</th>
                <th className="px-3 py-2 text-left">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {events.map((evt, i) => (
                <tr key={i} className="log-row hover:bg-dark-300">
                  <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-2 text-gray-400 font-mono">{formatTime(evt.timestamp)}</td>
                  <td className="px-3 py-2 text-gray-400 font-mono">{evt.frame_index}</td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-0.5 bg-purple-900/50 text-purple-300 rounded font-mono">
                      #{evt.track_id}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded font-medium ${
                      evt.direction === "IN"
                        ? "bg-green-900/50 text-green-400"
                        : "bg-red-900/50 text-red-400"
                    }`}>
                      {evt.direction}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-400 font-mono">
                    {Math.round(evt.centroid_x)}, {Math.round(evt.centroid_y)}
                  </td>
                  <td className="px-3 py-2 text-gray-400 font-mono">{evt.confidence.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
