import React, { useState, useRef, useEffect, useCallback } from "react";
import { api } from "../api/client";
import type { VideoUploadResponse, VideoListItem } from "../types";

interface VideoUploaderProps {
  onVideoUploaded: (video: VideoUploadResponse) => void;
  currentVideo?: VideoUploadResponse | null;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  onVideoUploaded,
  currentVideo,
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoList, setVideoList] = useState<VideoListItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedFilename, setSelectedFilename] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load video list from uploads folder
  const loadVideoList = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await api.listVideos();
      setVideoList(data.videos || []);
    } catch {
      setVideoList([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadVideoList();
  }, [loadVideoList]);

  // Handle select video from list
  const handleSelectVideo = useCallback(async (filename: string) => {
    if (selectedFilename === filename && currentVideo?.filename === filename) {
      return;
    }

    setSelectedFilename(filename);
    setError(null);

    try {
      const data = await api.selectVideo(filename);
      onVideoUploaded({
        video_id: data.video_id,
        filename: data.filename,
        metadata: {
          video_id: data.video_id,
          filename: data.filename,
          width: data.width,
          height: data.height,
          fps: data.fps,
          total_frames: data.total_frames,
          duration: data.duration,
          file_path: data.file_path,
        },
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load video");
    }
  }, [selectedFilename, currentVideo, onVideoUploaded]);

  // Handle file upload
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    const validExts = ["mp4", "avi", "mov", "mkv"];

    if (!validExts.includes(ext || "")) {
      setError("Unsupported format. Use mp4, avi, mov, or mkv.");
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const result = await api.uploadVideo(file);
      setSelectedFilename(result.filename);
      onVideoUploaded(result);
      loadVideoList();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [onVideoUploaded, loadVideoList]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && fileInputRef.current) {
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInputRef.current.files = dt.files;
      fileInputRef.current.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, []);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="panel-section">
      <div className="panel-title">Select Video</div>

      {/* Upload area */}
      <div
        className="border-2 border-dashed border-gray-600 rounded-xl p-4 text-center
                   hover:border-primary-500 transition-colors cursor-pointer mb-3"
        onClick={() => fileInputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp4,.avi,.mov,.mkv,video/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-gray-400">Uploading...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="text-sm text-gray-300">Upload new video</span>
          </div>
        )}
      </div>

      {/* Video list from uploads folder */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500 uppercase tracking-wider">From uploads folder</span>
          <button
            onClick={loadVideoList}
            className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
          >
            Refresh
          </button>
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-4">
            <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : videoList.length === 0 ? (
          <div className="text-center py-4 text-xs text-gray-600">
            No videos in uploads folder.
            <br />
            Drop or browse to upload.
          </div>
        ) : (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {videoList.map((video) => {
              const isSelected = currentVideo?.filename === video.filename;
              return (
                <button
                  key={video.filename}
                  onClick={() => handleSelectVideo(video.filename)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-all text-xs
                    ${isSelected
                      ? "bg-primary-600/30 border border-primary-500 text-primary-300"
                      : "bg-dark-300 hover:bg-dark-100 border border-transparent text-gray-300"
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <svg className={`w-4 h-4 flex-shrink-0 ${isSelected ? "text-primary-400" : "text-gray-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate">{video.filename}</span>
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 bg-primary-400 rounded-full flex-shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500 pl-6">
                    <span>{video.width}x{video.height}</span>
                    <span>{video.fps.toFixed(1)} fps</span>
                    <span>{formatDuration(video.duration)}</span>
                    <span>{video.size_mb} MB</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Current video indicator */}
      {currentVideo && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs text-green-400 font-medium">Selected: {currentVideo.filename}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 px-3 py-2 bg-red-900/30 border border-red-700 rounded-lg text-red-400 text-xs">
          {error}
        </div>
      )}
    </div>
  );
};
