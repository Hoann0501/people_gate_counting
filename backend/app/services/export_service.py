import csv
import json
import logging
from pathlib import Path
from typing import Optional, List, Dict, Any

from ..models.state import SessionState
from ..models.schemas import ExportSummary, CountingEvent
from ..core import settings

logger = logging.getLogger(__name__)


class ExportService:
    def __init__(self):
        pass

    def export_csv(self, session: SessionState) -> str:
        """Export counting events to CSV file."""
        csv_path = settings.OUTPUT_DIR / f"{session.session_id}_log.csv"

        if not session.events:
            with open(csv_path, "w", newline="", encoding="utf-8") as f:
                writer = csv.writer(f)
                writer.writerow(["timestamp", "frame_index", "track_id", "direction", "centroid_x", "centroid_y", "confidence"])
            return str(csv_path)

        with open(csv_path, "w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(["timestamp", "frame_index", "track_id", "direction", "centroid_x", "centroid_y", "confidence"])
            for evt in session.events:
                writer.writerow([
                    evt.get("timestamp", 0),
                    evt.get("frame_index", 0),
                    evt.get("track_id", 0),
                    evt.get("direction", ""),
                    evt.get("centroid_x", 0),
                    evt.get("centroid_y", 0),
                    evt.get("confidence", 0),
                ])

        return str(csv_path)

    def export_json(self, session: SessionState) -> str:
        """Export summary to JSON file."""
        summary = self.get_summary(session)
        json_path = settings.OUTPUT_DIR / f"{session.session_id}_summary.json"

        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2, ensure_ascii=False)

        return str(json_path)

    def get_summary(self, session: SessionState) -> Dict[str, Any]:
        """Get session summary as dict."""
        return {
            "session_id": session.session_id,
            "video_name": Path(session.video_path).name if session.video_path else "",
            "model": session.config.model if session.config else "",
            "tracker": session.config.tracker if session.config else "",
            "device": session.config.device if session.config else "",
            "total_in": session.total_in,
            "total_out": session.total_out,
            "current_people": session.current,
            "avg_fps": round(session.avg_fps, 2),
            "start_time": session.start_time,
            "end_time": session.end_time,
            "total_frames": session.total_frames,
            "events_count": len(session.events),
            "events": session.events,
        }

    def get_csv_string(self, session: SessionState) -> str:
        """Get CSV content as string for direct download."""
        if not session.events:
            return "timestamp,frame_index,track_id,direction,centroid_x,centroid_y,confidence\n"

        lines = ["timestamp,frame_index,track_id,direction,centroid_x,centroid_y,confidence"]
        for evt in session.events:
            lines.append(",".join([
                str(evt.get("timestamp", 0)),
                str(evt.get("frame_index", 0)),
                str(evt.get("track_id", 0)),
                str(evt.get("direction", "")),
                str(evt.get("centroid_x", 0)),
                str(evt.get("centroid_y", 0)),
                str(evt.get("confidence", 0)),
            ]))

        return "\n".join(lines)

    def get_output_video_path(self, session_id: str) -> Optional[Path]:
        """Get path to processed video."""
        path = settings.OUTPUT_DIR / f"{session_id}.mp4"
        if path.exists():
            return path
        return None


export_service = ExportService()
