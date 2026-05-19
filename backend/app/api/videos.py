import logging
import uuid
import base64
from typing import List, Optional

from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import Response

from ..services.video_service import video_service
from ..models.schemas import VideoMetadata, VideoUploadResponse
from ..core import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/videos", tags=["videos"])


@router.post("/upload", response_model=VideoUploadResponse)
async def upload_video(file: UploadFile = File(...)):
    """Upload a video file."""
    try:
        content = await file.read()
        result = video_service.save_upload(content, file.filename)

        metadata = VideoMetadata(
            video_id=result["video_id"],
            filename=result["filename"],
            width=result["metadata"]["width"],
            height=result["metadata"]["height"],
            fps=result["metadata"]["fps"],
            total_frames=result["metadata"]["total_frames"],
            duration=result["metadata"]["duration"],
            file_path=result["file_path"],
        )

        return VideoUploadResponse(
            video_id=result["video_id"],
            filename=result["filename"],
            metadata=metadata,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@router.get("/{video_id}/metadata")
async def get_video_metadata(video_id: str):
    """Get video metadata."""
    video_path = video_service.get_video_path(video_id)
    if not video_path or not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")

    try:
        meta = video_service.get_video_metadata(str(video_path))
        return {
            "video_id": video_id,
            "filename": video_path.name,
            "file_path": str(video_path),
            **meta,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{video_id}/frame")
async def get_video_frame(
    video_id: str,
    frame_index: int = Query(0, ge=0),
):
    """Get a specific frame as JPEG image."""
    video_path = video_service.get_video_path(video_id)
    if not video_path or not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")

    frame_bytes = video_service.get_frame(str(video_path), frame_index)
    if frame_bytes is None:
        raise HTTPException(status_code=404, detail="Frame not found")

    return Response(content=frame_bytes, media_type="image/jpeg")


@router.get("/{video_id}/frame/base64")
async def get_video_frame_base64(
    video_id: str,
    frame_index: int = Query(0, ge=0),
):
    """Get frame as base64 string for canvas overlay."""
    video_path = video_service.get_video_path(video_id)
    if not video_path or not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")

    frame_bytes = video_service.get_frame(str(video_path), frame_index)
    if frame_bytes is None:
        raise HTTPException(status_code=404, detail="Frame not found")

    b64 = base64.b64encode(frame_bytes).decode("utf-8")
    meta = video_service.get_video_metadata(str(video_path))

    return {
        "frame": b64,
        "width": meta["width"],
        "height": meta["height"],
        "frame_index": frame_index,
    }


@router.post("/select")
async def select_video(filename: str):
    """Select and load a video from uploads folder."""
    video_path = settings.UPLOAD_DIR / filename
    if not video_path.exists() or not video_path.is_file():
        raise HTTPException(status_code=404, detail="Video not found")

    try:
        meta = video_service.get_video_metadata(str(video_path))
        video_id = video_path.stem.rsplit("_", 1)[0] if "_" in video_path.stem else video_path.stem

        return {
            "video_id": video_id,
            "filename": filename,
            "file_path": str(video_path),
            **meta,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def list_videos():
    """List all uploaded videos."""
    try:
        videos = video_service.list_videos()
        return {"videos": videos, "count": len(videos)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
