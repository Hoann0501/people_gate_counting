export type DirectionType =
  | "negative_to_positive_is_in"
  | "positive_to_negative_is_in";

export type ProcessingState =
  | "idle"
  | "ready"
  | "running"
  | "paused"
  | "completed"
  | "error";

export type DrawingMode = "select" | "line" | "roi";

export interface Point {
  x: number;
  y: number;
}

export interface LinePoints {
  points: [Point, Point];
}

export interface CountingConfig {
  line_points: number[][] | null;
  roi_polygon: number[][] | null;
  direction: DirectionType;
  use_roi: boolean;
}

export interface DisplayOptions {
  show_boxes: boolean;
  show_track_id: boolean;
  show_line: boolean;
  show_roi: boolean;
  show_stats: boolean;
  show_fps: boolean;
  show_counting_labels: boolean;
}

export interface VideoMetadata {
  video_id: string;
  filename: string;
  width: number;
  height: number;
  fps: number;
  total_frames: number;
  duration: number;
  file_path?: string;
}

export interface VideoListItem {
  video_id: string;
  filename: string;
  width: number;
  height: number;
  fps: number;
  total_frames: number;
  duration: number;
  size_mb: number;
}

export interface VideoUploadResponse {
  video_id: string;
  filename: string;
  metadata: VideoMetadata;
}

export interface ProcessingStatus {
  session_id: string;
  state: ProcessingState;
  total_in: number;
  total_out: number;
  current: number;
  fps: number;
  avg_fps: number;
  frame_index: number;
  total_frames: number;
  error?: string;
}

export interface CountingEvent {
  timestamp: number;
  frame_index: number;
  track_id: number;
  direction: "IN" | "OUT";
  centroid_x: number;
  centroid_y: number;
  confidence: number;
}

export interface DeviceInfo {
  cuda_available: boolean;
  device_name: string;
  model_loaded: boolean;
  model_name?: string;
  current_device?: string;
}

export interface ModelSettings {
  model: string;
  tracker: string;
  device: string;
  conf: number;
  iou: number;
  imgsz: number;
  max_det: number;
  process_every_n_frames: number;
  person_class_only: boolean;
}

export interface StartRequest extends ModelSettings {
  video_id: string;
  save_output_video: boolean;
  line_points: number[][] | null;
  roi_polygon: number[][] | null;
  direction: DirectionType;
  use_roi: boolean;
  playback_speed: number;
  show_boxes: boolean;
  show_track_id: boolean;
  show_line: boolean;
  show_roi: boolean;
  show_stats: boolean;
  show_fps: boolean;
  show_counting_labels: boolean;
}

export interface FrameResponse {
  frame: string;
  width: number;
  height: number;
  frame_index: number;
}

export interface StreamMessage {
  type: string;
  session_id: string;
  original_frame: string;
  processed_frame: string;
  stats: {
    state: ProcessingState;
    total_in: number;
    total_out: number;
    current: number;
    fps: number;
    avg_fps: number;
    frame_index: number;
    total_frames: number;
  };
  events: CountingEvent[];
}

export interface SavedConfig {
  config_id: string;
  name: string;
  line_points: number[][] | null;
  roi_polygon: number[][] | null;
  direction: DirectionType;
  use_roi: boolean;
  model?: string;
  tracker?: string;
  device?: string;
  conf?: number;
  iou?: number;
}

export interface ExportSummary {
  session_id: string;
  video_name: string;
  model: string;
  tracker: string;
  device: string;
  total_in: number;
  total_out: number;
  current_people: number;
  avg_fps: number;
  start_time: number | null;
  end_time: number | null;
  total_frames: number;
  events_count: number;
  events: CountingEvent[];
}

export interface AppState {
  activeTab: "setup" | "monitor" | "logs" | "config";
  video: VideoUploadResponse | null;
  sessionId: string | null;
  processingState: ProcessingState;
  stats: {
    total_in: number;
    total_out: number;
    current: number;
    fps: number;
    avg_fps: number;
    frame_index: number;
    total_frames: number;
  };
  events: CountingEvent[];
  drawingMode: DrawingMode;
  linePoints: Point[] | null;
  roiPoints: Point[];
  direction: DirectionType;
  useROI: boolean;
  modelSettings: ModelSettings;
  displayOptions: DisplayOptions;
  playbackSpeed: number;
  saveOutputVideo: boolean;
  deviceInfo: DeviceInfo | null;
  originalFrame: string;
  processedFrame: string;
}
