import logging
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response, FileResponse, JSONResponse

from ..services.export_service import export_service
from ..models.state import get_session
from ..core import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/exports", tags=["exports"])


@router.get("/logs/{session_id}.csv")
async def export_logs_csv(session_id: str):
    """Export counting logs as CSV."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    csv_content = export_service.get_csv_string(session)

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={session_id}_log.csv"
        },
    )


@router.get("/summary/{session_id}.json")
async def export_summary_json(session_id: str):
    """Export summary as JSON."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    summary = export_service.get_summary(session)
    return JSONResponse(content=summary)


@router.get("/video/{session_id}.mp4")
async def export_video(session_id: str):
    """Export processed video."""
    video_path = export_service.get_output_video_path(session_id)
    if not video_path or not video_path.exists():
        raise HTTPException(status_code=404, detail="Processed video not found")

    return FileResponse(
        path=str(video_path),
        media_type="video/mp4",
        filename=f"{session_id}.mp4",
    )


@router.get("/status/{session_id}")
async def get_export_status(session_id: str):
    """Check if processed video is available."""
    session = get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    video_path = export_service.get_output_video_path(session_id)
    return {
        "session_id": session_id,
        "video_available": video_path is not None,
        "total_events": len(session.events),
        "total_in": session.total_in,
        "total_out": session.total_out,
        "state": session.state,
    }
