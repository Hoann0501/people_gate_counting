import React from "react";
import type { ProcessingState, DeviceInfo } from "../types";

interface LayoutProps {
  children: React.ReactNode;
  status: ProcessingState;
  deviceInfo: DeviceInfo | null;
}

const statusLabels: Record<ProcessingState, string> = {
  idle: "Idle",
  ready: "Ready",
  running: "Running",
  paused: "Paused",
  completed: "Completed",
  error: "Error",
};

const statusColors: Record<ProcessingState, string> = {
  idle: "status-idle",
  ready: "status-ready",
  running: "status-running",
  paused: "status-paused",
  completed: "status-completed",
  error: "status-error",
};

export const Layout: React.FC<LayoutProps> = ({ children, status, deviceInfo }) => {
  return (
    <div className="flex flex-col h-screen bg-dark-500 text-gray-100">
      {/* Top bar */}
      <header className="h-12 flex items-center justify-between px-4 bg-dark-200 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <svg className="w-6 h-6 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <h2 className="font-bold text-primary-400">People Gate Counting</h2>
            <span className="text-xs text-gray-500">v1.0</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className={`status-badge ${statusColors[status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              status === "running" ? "bg-green-400 animate-pulse" :
              status === "error" ? "bg-red-400" :
              status === "paused" ? "bg-yellow-400" :
              "bg-gray-400"
            }`} />
            {statusLabels[status]}
          </span>

          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
            <span className={deviceInfo?.cuda_available ? "text-green-400" : "text-gray-500"}>
              {deviceInfo?.device_name || "Detecting..."}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {children}
      </div>
    </div>
  );
};
