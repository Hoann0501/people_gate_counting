import os
import uuid
import cv2
import logging
from pathlib import Path
from typing import Optional, Dict, Any

from ..core import settings
from ..utils.files import ensure_dir, get_file_extension, is_video_file, clean_filename

logger = logging.getLogger(__name__)


class VideoService:
    def __init__(self):
        ensure_dir(settings.UPLOAD_DIR)
        ensure_dir(settings.OUTPUT_DIR)
        ensure_dir(settings.CONFIG_DIR)

    def save_upload(self, file_content: bytes, original_filename: str) -> Dict[str, Any]:
        """Save uploaded video and return metadata."""
        if not is_video_file(original_filename):
            raise ValueError(f"Unsupported video format: {original_filename}")

        ext = get_file_extension(original_filename)
        safe_name = clean_filename(original_filename)
        unique_name = f"{uuid.uuid4().hex}_{safe_name}"
        save_path = settings.UPLOAD_DIR / unique_name

        with open(save_path, "wb") as f:
            f.write(file_content)

        metadata = self.get_video_metadata(str(save_path))
        video_id = unique_name.rsplit(".", 1)[0]

        return {
            "video_id": video_id,
            "filename": original_filename,
            "metadata": metadata,
            "file_path": str(save_path),
        }

    def get_video_metadata(self, video_path: str) -> Dict[str, Any]:
        """Extract video metadata using OpenCV."""
        cap = cv2.VideoCapture(video_path)
        try:
            if not cap.isOpened():
                raise ValueError(f"Cannot open video: {video_path}")

            width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fps = cap.get(cv2.CAP_PROP_FPS)
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            duration = total_frames / fps if fps > 0 else 0.0

            return {
                "width": width,
                "height": height,
                "fps": float(fps),
                "total_frames": total_frames,
                "duration": float(duration),
            }
        finally:
            cap.release()

    def get_frame(self, video_path: str, frame_index: int = 0) -> Optional[bytes]:
        """Get a specific frame as JPEG bytes."""
        cap = cv2.VideoCapture(video_path)
        try:
            if not cap.isOpened():
                return None

            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_index)
            ret, frame = cap.read()
            if not ret:
                return None

            _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
            return buffer.tobytes()
        finally:
            cap.release()

    def get_frame_for_preview(self, video_path: str) -> Optional[bytes]:
        """Get first frame for preview."""
        return self.get_frame(video_path, 0)

    def get_video_path(self, video_id: str) -> Optional[Path]:
        """Find video file by ID."""
        if not video_id:
            return None

        for f in settings.UPLOAD_DIR.iterdir():
            if f.is_file() and f.stem.startswith(video_id):
                return f
        return None

    def list_videos(self) -> list:
        """List all uploaded videos."""
        videos = []
        for f in settings.UPLOAD_DIR.iterdir():
            if f.is_file() and is_video_file(f.name):
                meta = self.get_video_metadata(str(f))
                video_id = f.stem.rsplit("_", 1)[0] if "_" in f.stem else f.stem
                videos.append({
                    "video_id": video_id,
                    "filename": f.name,
                    "size_mb": round(f.stat().st_size / (1024 * 1024), 2),
                    **meta
                })
        return sorted(videos, key=lambda x: x.get("filename", ""), reverse=True)


video_service = VideoService()
