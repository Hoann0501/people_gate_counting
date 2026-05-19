import React, { useState, useEffect, useCallback, useRef } from "react";
import { Layout } from "./components/Layout";
import { Sidebar } from "./components/Sidebar";
import { SetupPage } from "./pages/SetupPage";
import { MonitorPage } from "./pages/MonitorPage";
import { LogsPage } from "./pages/LogsPage";
import { ConfigPage } from "./pages/ConfigPage";
import { SettingsPanel } from "./components/SettingsPanel";
import { api } from "./api/client";
import type {
  VideoUploadResponse,
  Point,
  DirectionType,
  DrawingMode,
  ModelSettings,
  DisplayOptions,
  ProcessingState,
  CountingEvent,
  StreamMessage,
  DeviceInfo,
  StartRequest,
  SavedConfig,
} from "./types";

const defaultModelSettings: ModelSettings = {
  model: "yolo11m.pt",
  tracker: "botsort.yaml",
  device: "auto",
  conf: 0.3,
  iou: 0.5,
  imgsz: 640,
  max_det: 300,
  process_every_n_frames: 1,
  person_class_only: true,
};

const defaultDisplayOptions: DisplayOptions = {
  show_boxes: true,
  show_track_id: true,
  show_line: true,
  show_roi: true,
  show_stats: true,
  show_fps: true,
  show_counting_labels: true,
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"setup" | "monitor" | "logs" | "config">("setup");
  const [video, setVideo] = useState<VideoUploadResponse | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [state, setState] = useState<ProcessingState>("idle");
  const [linePoints, setLinePoints] = useState<Point[] | null>(null);
  const [roiPoints, setRoiPoints] = useState<Point[]>([]);
  const [drawingMode, setDrawingMode] = useState<DrawingMode>("select");
  const [direction, setDirection] = useState<DirectionType>("negative_to_positive_is_in");
  const [useROI, setUseROI] = useState(false);
  const [modelSettings, setModelSettings] = useState<ModelSettings>(defaultModelSettings);
  const [displayOptions, setDisplayOptions] = useState<DisplayOptions>(defaultDisplayOptions);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [saveOutputVideo, setSaveOutputVideo] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [frameData, setFrameData] = useState<string>("");
  const [originalFrame, setOriginalFrame] = useState<string>("");
  const [processedFrame, setProcessedFrame] = useState<string>("");
  const [stats, setStats] = useState({
    total_in: 0, total_out: 0, current: 0,
    fps: 0, avg_fps: 0, frame_index: 0, total_frames: 0,
  });
  const [events, setEvents] = useState<CountingEvent[]>([]);
  const [savedConfigs, setSavedConfigs] = useState<SavedConfig[]>([]);
  const [configLoadError, setConfigLoadError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const statsIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch device info
  useEffect(() => {
    api.getDeviceInfo()
      .then(setDeviceInfo)
      .catch(() => {});
  }, []);

  // Load frame when video changes
  const loadPreviewFrame = useCallback(async (videoId: string) => {
    try {
      const data = await api.getVideoFrame(videoId, 0);
      setFrameData(data.frame);
    } catch {
      // ignore
    }
  }, []);

  // Handle video upload
  const handleVideoUploaded = useCallback((v: VideoUploadResponse) => {
    setVideo(v);
    setSessionId(null);
    setState("idle");
    setStats({ total_in: 0, total_out: 0, current: 0, fps: 0, avg_fps: 0, frame_index: 0, total_frames: v.metadata.total_frames });
    setEvents([]);
    setOriginalFrame("");
    setProcessedFrame("");
    setLinePoints(null);
    setRoiPoints([]);
    loadPreviewFrame(v.video_id);
  }, [loadPreviewFrame]);

  // Drawing handlers
  const handleLineComplete = useCallback((pts: [Point, Point]) => {
    setLinePoints([pts[0], pts[1]]);
    setDrawingMode("select");
  }, []);

  const handleRoiPointAdd = useCallback((pt: Point) => {
    setRoiPoints((prev) => [...prev, pt]);
  }, []);

  const handleRoiFinish = useCallback(() => {
    if (roiPoints.length >= 3) {
      setDrawingMode("select");
    }
  }, [roiPoints.length]);

  const handleClearLine = useCallback(() => {
    setLinePoints(null);
  }, []);

  const handleClearROI = useCallback(() => {
    setRoiPoints([]);
  }, []);

  const handleResetAll = useCallback(() => {
    setLinePoints(null);
    setRoiPoints([]);
    setDirection("negative_to_positive_is_in");
    setUseROI(false);
    setDrawingMode("select");
  }, []);

  // Config save/load
  const handleSaveConfig = useCallback(async (name: string) => {
    try {
      await api.saveConfig({
        name,
        line_points: linePoints ? linePoints.map((p) => [p.x, p.y]) : null,
        roi_polygon: roiPoints.length >= 3 ? roiPoints.map((p) => [p.x, p.y]) : null,
        direction,
        use_roi: useROI,
        model: modelSettings.model,
        tracker: modelSettings.tracker,
        device: modelSettings.device,
        conf: modelSettings.conf,
        iou: modelSettings.iou,
      });
    } catch {
      // ignore
    }
  }, [linePoints, roiPoints, direction, useROI, modelSettings]);

  const handleLoadConfig = useCallback(async () => {
    try {
      const res = await api.listConfigs();
      if (res.configs && res.configs.length > 0) {
        const cfg = res.configs[0];
        setLinePoints(cfg.line_points ? cfg.line_points.map((p: number[]) => ({ x: p[0], y: p[1] })) : null);
        setRoiPoints(cfg.roi_polygon ? cfg.roi_polygon.map((p: number[]) => ({ x: p[0], y: p[1] })) : []);
        setDirection(cfg.direction as DirectionType);
        setUseROI(cfg.use_roi);
        if (cfg.model) setModelSettings((s) => ({ ...s, model: cfg.model }));
        if (cfg.tracker) setModelSettings((s) => ({ ...s, tracker: cfg.tracker }));
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLoadConfigItem = useCallback((cfg: SavedConfig) => {
    setLinePoints(cfg.line_points ? cfg.line_points.map((p) => ({ x: p[0], y: p[1] })) : null);
    setRoiPoints(cfg.roi_polygon ? cfg.roi_polygon.map((p) => ({ x: p[0], y: p[1] })) : []);
    setDirection(cfg.direction as DirectionType);
    setUseROI(cfg.use_roi);
    if (cfg.model) setModelSettings((s) => ({ ...s, model: cfg.model }));
    if (cfg.tracker) setModelSettings((s) => ({ ...s, tracker: cfg.tracker }));
    setActiveTab("setup");
  }, []);

  // Start processing
  const handleStart = useCallback(async () => {
    if (!video) return;

    try {
      const req: StartRequest = {
        video_id: video.video_id,
        model: modelSettings.model,
        tracker: modelSettings.tracker,
        device: modelSettings.device,
        conf: modelSettings.conf,
        iou: modelSettings.iou,
        imgsz: modelSettings.imgsz,
        max_det: modelSettings.max_det,
        process_every_n_frames: modelSettings.process_every_n_frames,
        person_class_only: modelSettings.person_class_only,
        save_output_video: saveOutputVideo,
        playback_speed: playbackSpeed,
        line_points: linePoints ? linePoints.map((p) => [p.x, p.y]) : null,
        roi_polygon: roiPoints.length >= 3 ? roiPoints.map((p) => [p.x, p.y]) : null,
        direction,
        use_roi: useROI,
        show_boxes: displayOptions.show_boxes,
        show_track_id: displayOptions.show_track_id,
        show_line: displayOptions.show_line,
        show_roi: displayOptions.show_roi,
        show_stats: displayOptions.show_stats,
        show_fps: displayOptions.show_fps,
        show_counting_labels: displayOptions.show_counting_labels,
      };

      const res = await api.startProcessing(req);
      setSessionId(res.session_id);
      setState("ready");

      // Connect WebSocket
      const ws = new WebSocket(`ws://localhost:8000/ws/stream/${res.session_id}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setState("running");
      };

      ws.onmessage = (event) => {
        try {
          const msg: StreamMessage = JSON.parse(event.data);
          setOriginalFrame(msg.original_frame);
          setProcessedFrame(msg.processed_frame);
          setStats(msg.stats);
          setState(msg.stats.state as ProcessingState);
          if (msg.events && msg.events.length > 0) {
            setEvents((prev) => [...prev, ...msg.events]);
          }
        } catch {
          // ignore parse errors
        }
      };

      ws.onerror = () => {};
      ws.onclose = () => {
        setState((s) => (s === "running" ? "completed" : s));
      };

      setActiveTab("monitor");
    } catch (err: any) {
      setState("error");
    }
  }, [video, modelSettings, displayOptions, linePoints, roiPoints, direction, useROI, playbackSpeed, saveOutputVideo]);

  const handlePause = useCallback(async () => {
    if (!sessionId) return;
    try {
      await api.pauseProcessing(sessionId);
      setState("paused");
    } catch {
      // ignore
    }
  }, [sessionId]);

  const handleResume = useCallback(async () => {
    if (!sessionId) return;
    try {
      await api.resumeProcessing(sessionId);
      setState("running");
    } catch {
      // ignore
    }
  }, [sessionId]);

  const handleStop = useCallback(async () => {
    if (!sessionId) return;
    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      await api.stopProcessing(sessionId);
      setState("idle");
    } catch {
      // ignore
    }
  }, [sessionId]);

  const handleReset = useCallback(async () => {
    if (!sessionId) return;
    try {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      await api.resetProcessing(sessionId);
      setStats({ total_in: 0, total_out: 0, current: 0, fps: 0, avg_fps: 0, frame_index: 0, total_frames: video?.metadata.total_frames || 0 });
      setEvents([]);
      setState("idle");
      setOriginalFrame("");
      setProcessedFrame("");
    } catch {
      // ignore
    }
  }, [sessionId, video]);

  // Export handlers
  const handleExportCSV = useCallback(() => {
    if (!sessionId) return;
    const url = api.getExportCSV(sessionId);
    window.open(url, "_blank");
  }, [sessionId]);

  const handleExportJSON = useCallback(async () => {
    if (!sessionId) return;
    try {
      const data = await api.getExportSummary(sessionId);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sessionId}_summary.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }, [sessionId]);

  const canStart = !!video && !!linePoints && linePoints.length === 2 && state !== "running";

  // Model/display update
  const handleUpdateModel = useCallback((key: keyof ModelSettings, value: string | number | boolean) => {
    setModelSettings((s) => ({ ...s, [key]: value }));
  }, []);

  const handleUpdateDisplay = useCallback((key: keyof DisplayOptions, value: boolean) => {
    setDisplayOptions((s) => ({ ...s, [key]: value }));
  }, []);

  // Current config for ConfigPage
  const currentConfig = {
    line_points: linePoints ? linePoints.map((p) => [p.x, p.y]) : null,
    roi_polygon: roiPoints.length >= 3 ? roiPoints.map((p) => [p.x, p.y]) : null,
    direction,
    use_roi: useROI,
    model: modelSettings.model,
    tracker: modelSettings.tracker,
    device: modelSettings.device,
    conf: modelSettings.conf,
    iou: modelSettings.iou,
  };

  const renderPage = () => {
    switch (activeTab) {
      case "setup":
        return (
          <SetupPage
            video={video}
            onVideoUploaded={handleVideoUploaded}
            linePoints={linePoints}
            roiPoints={roiPoints}
            drawingMode={drawingMode}
            direction={direction}
            useROI={useROI}
            modelSettings={modelSettings}
            displayOptions={displayOptions}
            frameData={frameData}
            onLineComplete={handleLineComplete}
            onRoiPointAdd={handleRoiPointAdd}
            onRoiFinish={handleRoiFinish}
            onClearLine={handleClearLine}
            onClearROI={handleClearROI}
            onDirectionChange={setDirection}
            onUseROIChange={setUseROI}
          />
        );
      case "monitor":
        return (
          <MonitorPage
            state={state}
            originalFrame={originalFrame}
            processedFrame={processedFrame}
            stats={stats}
            playbackSpeed={playbackSpeed}
            canStart={canStart}
            onStart={handleStart}
            onPause={handlePause}
            onResume={handleResume}
            onStop={handleStop}
            onReset={handleReset}
            onSpeedChange={setPlaybackSpeed}
          />
        );
      case "logs":
        return (
          <LogsPage
            events={events}
            sessionId={sessionId}
            status={null}
            onExportCSV={handleExportCSV}
            onExportJSON={handleExportJSON}
          />
        );
      case "config":
        return (
          <ConfigPage
            currentConfig={currentConfig}
            onLoadConfig={handleLoadConfigItem}
            onSaveConfig={handleSaveConfig}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Layout status={state} deviceInfo={deviceInfo}>
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        drawingMode={drawingMode}
        onModeChange={setDrawingMode}
        direction={direction}
        onDirectionChange={setDirection}
        useROI={useROI}
        onUseROIChange={setUseROI}
        onClearLine={handleClearLine}
        onClearROI={handleClearROI}
        onFinishROI={handleRoiFinish}
        onSaveConfig={() => {
          const name = prompt("Config name:");
          if (name) handleSaveConfig(name);
        }}
        onLoadConfig={handleLoadConfig}
        onResetAll={handleResetAll}
        hasLine={!!linePoints}
        hasROI={roiPoints.length >= 3}
        roiPointCount={roiPoints.length}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Settings panel - collapsible on right */}
        {(activeTab === "setup" || activeTab === "config") && (
          <div className="w-64 border-l border-gray-800 overflow-y-auto flex-shrink-0">
            <SettingsPanel
              modelSettings={modelSettings}
              displayOptions={displayOptions}
              deviceInfo={deviceInfo}
              onUpdateModel={handleUpdateModel}
              onUpdateDisplay={handleUpdateDisplay}
            />
            {activeTab === "setup" && (
              <div className="p-4">
                <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveOutputVideo}
                    onChange={(e) => setSaveOutputVideo(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-gray-600 bg-dark-300 text-primary-600"
                  />
                  Save output video
                </label>
              </div>
            )}
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 overflow-hidden">
          {renderPage()}
        </div>
      </div>
    </Layout>
  );
};

export default App;
