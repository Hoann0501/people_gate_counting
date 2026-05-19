import React from "react";
import type { DrawingMode, DirectionType, Point } from "../types";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  drawingMode: DrawingMode;
  onModeChange: (mode: DrawingMode) => void;
  direction: DirectionType;
  onDirectionChange: (d: DirectionType) => void;
  useROI: boolean;
  onUseROIChange: (v: boolean) => void;
  onClearLine: () => void;
  onClearROI: () => void;
  onFinishROI: () => void;
  onSaveConfig: () => void;
  onLoadConfig: () => void;
  onResetAll: () => void;
  hasLine: boolean;
  hasROI: boolean;
  roiPointCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  drawingMode,
  onModeChange,
  direction,
  onDirectionChange,
  useROI,
  onUseROIChange,
  onClearLine,
  onClearROI,
  onFinishROI,
  onSaveConfig,
  onLoadConfig,
  onResetAll,
  hasLine,
  hasROI,
  roiPointCount,
}) => {
  const tabs = [
    { id: "setup", label: "Setup", icon: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" },
    { id: "monitor", label: "Monitor", icon: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" },
    { id: "logs", label: "Logs", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" },
    { id: "config", label: "Config", icon: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
  ];

  return (
    <aside className="w-56 flex-shrink-0 bg-dark-200 border-r border-gray-800 flex flex-col overflow-y-auto">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-sm font-bold text-primary-400 uppercase tracking-wider">
          People Counting
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">YOLO11 Realtime</p>
      </div>

      <nav className="flex-1 p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all mb-1
              ${activeTab === tab.id
                ? "bg-primary-600 text-white"
                : "text-gray-400 hover:bg-dark-300 hover:text-gray-200"
              }`}
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={tab.icon} />
            </svg>
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Drawing Controls - only on Setup tab */}
      {activeTab === "setup" && (
        <div className="p-3 border-t border-gray-800 space-y-3">
          <div>
            <div className="panel-title text-[10px]">Drawing Mode</div>
            <div className="flex gap-1">
              {(["select", "line", "roi"] as DrawingMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => onModeChange(m)}
                  className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-all
                    ${drawingMode === m ? "bg-primary-600 text-white" : "bg-dark-300 text-gray-400"}`}
                >
                  {m === "select" ? "Select" : m === "line" ? "Line" : "ROI"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="panel-title text-[10px]">Direction (IN side)</div>
            <div className="flex gap-1">
              <button
                onClick={() => onDirectionChange("negative_to_positive_is_in")}
                className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-all
                  ${direction === "negative_to_positive_is_in" ? "bg-blue-600 text-white" : "bg-dark-300 text-gray-400"}`}
              >
                Left→Right
              </button>
              <button
                onClick={() => onDirectionChange("positive_to_negative_is_in")}
                className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-all
                  ${direction === "positive_to_negative_is_in" ? "bg-blue-600 text-white" : "bg-dark-300 text-gray-400"}`}
              >
                Right→Left
              </button>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
              <input
                type="checkbox"
                checked={useROI}
                onChange={(e) => onUseROIChange(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-gray-600 bg-dark-300 text-primary-600"
              />
              Use ROI Filter
            </label>
          </div>

          <div className="flex gap-1">
            <button onClick={onClearLine} className="btn-secondary text-xs flex-1 py-1.5" disabled={!hasLine}>
              Clear Line
            </button>
            <button onClick={onClearROI} className="btn-secondary text-xs flex-1 py-1.5" disabled={!hasROI && roiPointCount === 0}>
              Clear ROI
            </button>
          </div>

          {drawingMode === "roi" && roiPointCount >= 3 && (
            <button onClick={onFinishROI} className="btn-primary text-xs w-full py-1.5">
              Finish ROI
            </button>
          )}

          <div className="border-t border-gray-800 pt-3 space-y-1">
            <button onClick={onSaveConfig} className="btn-secondary text-xs w-full py-1.5">
              Save Config
            </button>
            <button onClick={onLoadConfig} className="btn-secondary text-xs w-full py-1.5">
              Load Config
            </button>
          </div>

          <button onClick={onResetAll} className="btn-danger text-xs w-full py-1.5">
            Reset All
          </button>
        </div>
      )}
    </aside>
  );
};
