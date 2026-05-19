import React from "react";
import { LogsTable } from "../components/LogsTable";
import type { CountingEvent, ProcessingStatus } from "../types";

interface LogsPageProps {
  events: CountingEvent[];
  sessionId: string | null;
  status: ProcessingStatus | null;
  onExportCSV: () => void;
  onExportJSON: () => void;
}

export const LogsPage: React.FC<LogsPageProps> = ({
  events,
  sessionId,
  status,
  onExportCSV,
  onExportJSON,
}) => {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-lg font-semibold">Event Logs</h2>
        <p className="text-xs text-gray-500">
          {events.length} counting events recorded
          {sessionId && ` | Session: ${sessionId.slice(0, 8)}...`}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <LogsTable events={events} onExportCSV={onExportCSV} onExportJSON={onExportJSON} />

        {status && (
          <div className="mt-4 card">
            <div className="card-header">
              <h3 className="font-semibold text-sm">Session Summary</h3>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-gray-500">State</div>
                <div className="font-medium capitalize">{status.state}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Frames Processed</div>
                <div className="font-mono">{status.frame_index} / {status.total_frames}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Average FPS</div>
                <div className="font-mono">{status.avg_fps.toFixed(1)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Net Count</div>
                <div className={`font-mono font-bold ${status.current >= 0 ? "text-green-400" : "text-red-400"}`}>
                  {status.current >= 0 ? "+" : ""}{status.current}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
