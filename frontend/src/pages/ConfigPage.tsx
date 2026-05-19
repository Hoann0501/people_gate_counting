import React, { useState, useEffect } from "react";
import type { SavedConfig, DirectionType } from "../types";

interface ConfigPageProps {
  currentConfig: {
    line_points: number[][] | null;
    roi_polygon: number[][] | null;
    direction: DirectionType;
    use_roi: boolean;
    model: string;
    tracker: string;
    device: string;
    conf: number;
    iou: number;
  };
  onLoadConfig: (config: SavedConfig) => void;
  onSaveConfig: (name: string) => void;
}

export const ConfigPage: React.FC<ConfigPageProps> = ({
  currentConfig,
  onLoadConfig,
  onSaveConfig,
}) => {
  const [configs, setConfigs] = useState<SavedConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [saveName, setSaveName] = useState("");

  const loadConfigs = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/configs/");
      const data = await res.json();
      setConfigs(data.configs || []);
    } catch {
      setConfigs([]);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const handleSave = () => {
    if (!saveName.trim()) return;
    onSaveConfig(saveName.trim());
    setSaveName("");
    setTimeout(loadConfigs, 500);
  };

  const handleLoad = (config: SavedConfig) => {
    onLoadConfig(config);
  };

  const handleDelete = async (configId: string) => {
    try {
      await fetch(`http://localhost:8000/api/configs/${configId}`, { method: "DELETE" });
      setTimeout(loadConfigs, 300);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-800 flex-shrink-0">
        <h2 className="text-lg font-semibold">Configuration</h2>
        <p className="text-xs text-gray-500">Save and load counting configurations</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Save new config */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-sm">Save Current Config</h3>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              className="input-field flex-1"
              placeholder="Config name..."
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
            <button className="btn-primary" onClick={handleSave} disabled={!saveName.trim()}>
              Save
            </button>
          </div>
        </div>

        {/* Current config JSON */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-sm">Current Config (JSON)</h3>
          </div>
          <pre className="text-xs text-gray-400 bg-dark-400 rounded-lg p-3 overflow-auto max-h-60 font-mono">
            {JSON.stringify(currentConfig, null, 2)}
          </pre>
        </div>

        {/* Saved configs */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-sm">Saved Configurations</h3>
            <button className="btn-secondary text-xs" onClick={loadConfigs}>
              Refresh
            </button>
          </div>

          {configs.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-gray-600 text-sm">
              No saved configurations
            </div>
          ) : (
            <div className="space-y-2">
              {configs.map((cfg) => (
                <div
                  key={cfg.config_id}
                  className="flex items-center justify-between p-3 bg-dark-300 rounded-lg hover:bg-dark-100 transition-colors"
                >
                  <div>
                    <div className="font-medium text-sm">{cfg.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      ID: {cfg.config_id} | Direction: {cfg.direction}
                    </div>
                    {cfg.line_points && (
                      <div className="text-xs text-gray-600">
                        Line: {cfg.line_points.length} pts
                        {cfg.roi_polygon && ` | ROI: ${cfg.roi_polygon.length} pts`}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="btn-secondary text-xs py-1"
                      onClick={() => handleLoad(cfg)}
                    >
                      Load
                    </button>
                    <button
                      className="px-3 py-1 text-xs bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 transition-colors"
                      onClick={() => handleDelete(cfg.config_id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
