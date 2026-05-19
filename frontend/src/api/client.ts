import axios from "axios";
import type {
  VideoUploadResponse,
  VideoListItem,
  ProcessingStatus,
  DeviceInfo,
  StartRequest,
  FrameResponse,
  SavedConfig,
  ExportSummary,
} from "../types";

const client = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 60000,
});

export const api = {
  // Videos
  uploadVideo: async (file: File): Promise<VideoUploadResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await client.post<VideoUploadResponse>("/api/videos/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  getVideoMetadata: async (videoId: string) => {
    const res = await client.get(`/api/videos/${videoId}/metadata`);
    return res.data;
  },

  getVideoFrame: async (videoId: string, frameIndex = 0): Promise<FrameResponse> => {
    const res = await client.get<FrameResponse>(`/api/videos/${videoId}/frame/base64`, {
      params: { frame_index: frameIndex },
    });
    return res.data;
  },

  listVideos: async (): Promise<{ videos: VideoListItem[]; count: number }> => {
    const res = await client.get<{ videos: VideoListItem[]; count: number }>("/api/videos/");
    return res.data;
  },

  selectVideo: async (filename: string) => {
    const res = await client.get(`/api/videos/select`, {
      params: { filename },
    });
    return res.data;
  },

  // Processing
  startProcessing: async (req: StartRequest) => {
    const res = await client.post("/api/processing/start", req);
    return res.data;
  },

  pauseProcessing: async (sessionId: string) => {
    const res = await client.post(`/api/processing/pause?session_id=${sessionId}`);
    return res.data;
  },

  resumeProcessing: async (sessionId: string) => {
    const res = await client.post(`/api/processing/resume?session_id=${sessionId}`);
    return res.data;
  },

  stopProcessing: async (sessionId: string) => {
    const res = await client.post(`/api/processing/stop?session_id=${sessionId}`);
    return res.data;
  },

  resetProcessing: async (sessionId: string) => {
    const res = await client.post(`/api/processing/reset?session_id=${sessionId}`);
    return res.data;
  },

  getProcessingStatus: async (sessionId: string): Promise<ProcessingStatus> => {
    const res = await client.get<ProcessingStatus>(`/api/processing/status`, {
      params: { session_id: sessionId },
    });
    return res.data;
  },

  getDeviceInfo: async (): Promise<DeviceInfo> => {
    const res = await client.get<DeviceInfo>("/api/processing/device-info");
    return res.data;
  },

  // Configs
  saveConfig: async (config: Partial<SavedConfig> & { name: string }) => {
    const res = await client.post("/api/configs/save", config);
    return res.data;
  },

  loadConfig: async (configId: string): Promise<SavedConfig> => {
    const res = await client.get<SavedConfig>(`/api/configs/${configId}`);
    return res.data;
  },

  listConfigs: async () => {
    const res = await client.get("/api/configs/");
    return res.data;
  },

  deleteConfig: async (configId: string) => {
    const res = await client.delete(`/api/configs/${configId}`);
    return res.data;
  },

  // Exports
  getExportCSV: (sessionId: string): string => {
    return `${client.defaults.baseURL}/api/exports/logs/${sessionId}.csv`;
  },

  getExportSummary: async (sessionId: string): Promise<ExportSummary> => {
    const res = await client.get<ExportSummary>(`/api/exports/summary/${sessionId}.json`);
    return res.data;
  },

  getExportStatus: async (sessionId: string) => {
    const res = await client.get(`/api/exports/status/${sessionId}`);
    return res.data;
  },

  // Health
  healthCheck: async () => {
    const res = await client.get("/health");
    return res.data;
  },
};

export default api;
