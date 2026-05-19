import logging
from typing import Dict, Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..services.video_service import video_service
from ..services.stream_service import stream_service
from ..services.yolo_service import yolo_service
from ..services.export_service import export_service
from ..models.schemas import ProcessingConfig, ProcessingStatus
from ..models.state import SessionState, ProcessingState, create_session, get_session

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/processing", tags=["processing"])


class StartRequest(BaseModel):
    video_id: str
    model: str = "yolo11m.pt"
    tracker: str = "botsort.yaml"
    device: str = "auto"
    conf: float = 0.3
    iou: float = 0.5
    imgsz: int = 640
    max_det: int = 300
    process_every_n_frames: int = 1
    person_class_only: bool = True
    save_output_video: bool = False
    line_points: Any = None
    roi_polygon: Any = None
    direction: str = "negative_to_positive_is_in"
    use_roi: bool = False
    playback_speed: float = 1.0
    show_boxes: bool = True
    show_track_id: bool = True
    show_line: bool = True
    show_roi: bool = True
    show_stats: bool = True
    show_fps: bool = True
    show_counting_labels: bool = True


@router.post("/start")
async def start_processing(req: StartRequest):
    """Start video processing."""
    video_path = video_service.get_video_path(req.video_id)
    if not video_path or not video_path.exists():
        raise HTTPException(status_code=404, detail="Video not found")

    session = create_session(req.video_id)
    session.video_path = str(video_path)

    meta = video_service.get_video_metadata(str(video_path))
    session.total_frames = meta["total_frames"]

    from ..models.schemas import CountingConfig, DisplayOptions, DirectionType as DT
    config = ProcessingConfig(
        video_id=req.video_id,
        model=req.model,
        tracker=req.tracker,
        device=req.device,
        conf=req.conf,
        iou=req.iou,
        imgsz=req.imgsz,
        max_det=req.max_det,
        process_every_n_frames=req.process_every_n_frames,
        person_class_only=req.person_class_only,
        save_output_video=req.save_output_video,
        playback_speed=req.playback_speed,
        counting=CountingConfig(
            line_points=req.line_points,
            roi_polygon=req.roi_polygon,
            direction=DT(req.direction),
            use_roi=req.use_roi,
        ),
        display=DisplayOptions(
            show_boxes=req.show_boxes,
            show_track_id=req.show_track_id,
            show_line=req.show_line,
            show_roi=req.show_roi,
            show_stats=req.show_stats,
            show_fps=req.show_fps,
            show_counting_labels=req.show_counting_labels,
        ),
    )

    session.state = ProcessingState.READY

    from ..services.stream_service import stream_service as ss
    await ss.start_processing(session, config)

    return {
        "session_id": session.session_id,
        "status": "started",
        "total_frames": session.total_frames,
    }


@router.post("/pause")
async def pause_processing(session_id: str):
    """Pause processing."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await stream_service.pause_processing(session_id)
    return {"status": "paused"}


@router.post("/resume")
async def resume_processing(session_id: str):
    """Resume processing."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await stream_service.resume_processing(session_id)
    return {"status": "resumed"}


@router.post("/stop")
async def stop_processing(session_id: str):
    """Stop processing."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await stream_service.stop_processing(session_id)
    return {"status": "stopped"}


@router.post("/reset")
async def reset_processing(session_id: str):
    """Reset counters."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await stream_service.reset_processing(session_id)
    return {"status": "reset"}


@router.get("/status")
async def get_status(session_id: str):
    """Get processing status."""
    session = get_session(session_id)
    if not session:
        return {
            "session_id": session_id,
            "state": "not_found",
            "total_in": 0,
            "total_out": 0,
            "current": 0,
            "fps": 0.0,
            "frame_index": 0,
            "total_frames": 0,
        }

    return {
        "session_id": session.session_id,
        "state": session.state,
        "total_in": session.total_in,
        "total_out": session.total_out,
        "current": session.current,
        "fps": round(session.fps, 1),
        "avg_fps": round(session.avg_fps, 1),
        "frame_index": session.frame_index,
        "total_frames": session.total_frames,
        "error": session.error,
    }


@router.get("/device-info")
async def get_device_info():
    """Get device information."""
    return yolo_service.get_device_info()
