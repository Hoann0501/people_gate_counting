import React from "react";
import type { ModelSettings, DisplayOptions, DirectionType, DeviceInfo, DrawingMode } from "../types";

interface SettingsPanelProps {
  modelSettings: ModelSettings;
  displayOptions: DisplayOptions;
  deviceInfo: DeviceInfo | null;
  onUpdateModel: (key: keyof ModelSettings, value: string | number | boolean) => void;
  onUpdateDisplay: (key: keyof DisplayOptions, value: boolean) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  modelSettings,
  displayOptions,
  deviceInfo,
  onUpdateModel,
  onUpdateDisplay,
}) => {
  return (
    <>
      {/* Device Status */}
      <div className="panel-section">
        <div className="panel-title">Device Status</div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-gray-400">GPU Available</span>
            <span className={deviceInfo?.cuda_available ? "text-green-400" : "text-gray-500"}>
              {deviceInfo?.cuda_available ? "Yes" : "No (CPU)"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Device</span>
            <span className="text-gray-300 font-mono text-xs">
              {deviceInfo?.device_name || "Checking..."}
            </span>
          </div>
          {deviceInfo?.model_loaded && (
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Model</span>
              <span className="text-gray-300 font-mono text-xs">{deviceInfo.model_name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Model Settings */}
      <div className="panel-section">
        <div className="panel-title">Model Settings</div>
        <div className="space-y-3">
          <div>
            <label className="label-text">Model</label>
            <select
              className="select-field"
              value={modelSettings.model}
              onChange={(e) => onUpdateModel("model", e.target.value)}
            >
              <option value="yolo11s.pt">YOLO11s (Fastest)</option>
              <option value="yolo11m.pt">YOLO11m (Balanced)</option>
              <option value="yolo11l.pt">YOLO11l (High Accuracy)</option>
              <option value="yolo11x.pt">YOLO11x (Best)</option>
            </select>
          </div>

          <div>
            <label className="label-text">Tracker</label>
            <select
              className="select-field"
              value={modelSettings.tracker}
              onChange={(e) => onUpdateModel("tracker", e.target.value)}
            >
              <option value="botsort.yaml">BoT-SORT (Fast)</option>
              <option value="bytetrack.yaml">ByteTrack (Accurate)</option>
            </select>
          </div>

          <div>
            <label className="label-text">Device</label>
            <select
              className="select-field"
              value={modelSettings.device}
              onChange={(e) => onUpdateModel("device", e.target.value)}
            >
              <option value="auto">Auto (GPU if available)</option>
              <option value="cpu">CPU only</option>
              <option value="cuda:0">CUDA:0 (GPU)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Conf Threshold</label>
              <input
                type="number"
                className="input-field"
                min={0}
                max={1}
                step={0.05}
                value={modelSettings.conf}
                onChange={(e) => onUpdateModel("conf", parseFloat(e.target.value))}
              />
            </div>
            <div>
              <label className="label-text">IOU Threshold</label>
              <input
                type="number"
                className="input-field"
                min={0}
                max={1}
                step={0.05}
                value={modelSettings.iou}
                onChange={(e) => onUpdateModel("iou", parseFloat(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Image Size</label>
              <select
                className="select-field"
                value={modelSettings.imgsz}
                onChange={(e) => onUpdateModel("imgsz", parseInt(e.target.value))}
              >
                <option value={320}>320</option>
                <option value={416}>416</option>
                <option value={640}>640</option>
                <option value={1280}>1280</option>
              </select>
            </div>
            <div>
              <label className="label-text">Max Detections</label>
              <input
                type="number"
                className="input-field"
                min={1}
                max={500}
                value={modelSettings.max_det}
                onChange={(e) => onUpdateModel("max_det", parseInt(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Process Every N Frames</label>
            <input
              type="number"
              className="input-field"
              min={1}
              max={10}
              value={modelSettings.process_every_n_frames}
              onChange={(e) => onUpdateModel("process_every_n_frames", parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Display Settings */}
      <div className="panel-section">
        <div className="panel-title">Display Options</div>
        <div className="space-y-2">
          {([
            ["show_boxes", "Bounding Boxes"],
            ["show_track_id", "Track ID"],
            ["show_line", "Counting Line"],
            ["show_roi", "ROI Polygon"],
            ["show_stats", "Statistics Panel"],
            ["show_fps", "FPS Counter"],
            ["show_counting_labels", "Counting Labels"],
          ] as [keyof DisplayOptions, string][]).map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={displayOptions[key]}
                onChange={(e) => onUpdateDisplay(key, e.target.checked)}
                className="w-4 h-4 rounded border-gray-600 bg-dark-300 text-primary-600
                           focus:ring-primary-500 focus:ring-offset-0 cursor-pointer"
              />
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                {label}
              </span>
            </label>
          ))}
        </div>
      </div>
    </>
  );
};
