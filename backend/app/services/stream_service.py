import asyncio
import json
import logging
import time
import cv2
import numpy as np
from typing import Optional, Dict, Any
from pathlib import Path

from ..models.schemas import ProcessingConfig, DirectionType, DisplayOptions, CountingConfig
from ..models.state import SessionState, ProcessingState, get_session
from ..services.video_service import video_service
from ..services.yolo_service import yolo_service
from ..services.counting_service import counting_service
from ..utils.drawing import draw_counting_overlay, encode_frame_to_base64
from ..core import settings

logger = logging.getLogger(__name__)


class StreamService:
    def __init__(self):
        self._active_tasks: Dict[str, asyncio.Task] = {}
        self._writer: Optional[Any] = None

    async def start_processing(
        self,
        session: SessionState,
        config: ProcessingConfig,
    ):
        """Start video processing in background task."""
        if session.session_id in self._active_tasks:
            logger.warning(f"Session {session.session_id} already running")
            return

        session.config = config
        session.state = ProcessingState.RUNNING
        session.pause_event.set()
        session.stop_event.clear()

        task = asyncio.create_task(self._process_loop(session, config))
        self._active_tasks[session.session_id] = task
        task.add_done_callback(lambda t: self._active_tasks.pop(session.session_id, None))

    async def pause_processing(self, session_id: str):
        """Pause processing."""
        session = get_session(session_id)
        if session:
            session.pause_event.clear()
            session.state = ProcessingState.PAUSED

    async def resume_processing(self, session_id: str):
        """Resume processing."""
        session = get_session(session_id)
        if session:
            session.pause_event.set()
            session.state = ProcessingState.RUNNING

    async def stop_processing(self, session_id: str):
        """Stop processing."""
        session = get_session(session_id)
        if session:
            session.stop_event.set()
            session.pause_event.set()
            session.state = ProcessingState.IDLE

    async def reset_processing(self, session_id: str):
        """Reset counters."""
        session = get_session(session_id)
        if session:
            session.reset()
            session.state = ProcessingState.READY

    async def _process_loop(self, session: SessionState, config: ProcessingConfig):
        """Main processing loop."""
        video_path = session.video_path
        cap = cv2.VideoCapture(video_path)

        try:
            if not cap.isOpened():
                session.error = "Cannot open video"
                session.state = ProcessingState.ERROR
                return

            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            fps = cap.get(cv2.CAP_PROP_FPS)
            session.total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            cap.release()

            if not yolo_service.load_model(
                model_name=config.model,
                tracker=config.tracker,
                device=config.device,
                conf=config.conf,
                iou=config.iou,
                imgsz=config.imgsz,
                max_det=config.max_det,
            ):
                session.error = "Failed to load model"
                session.state = ProcessingState.ERROR
                return

            cap = cv2.VideoCapture(video_path)
            playback_speed = config.playback_speed if config.playback_speed else 1.0
            frame_delay = (1.0 / (fps * playback_speed)) if fps > 0 else 0.033

            frame_count = 0
            fps_sum = 0.0
            fps_count = 0
            recent_events = []
            start_time = time.time()
            session.start_time = start_time

            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            writer = None
            if config.save_output_video:
                out_path = settings.OUTPUT_DIR / f"{session.session_id}.mp4"
                writer = cv2.VideoWriter(
                    str(out_path), fourcc, fps, (int(cap.get(3)), int(cap.get(4)))
                )

            while True:
                if session.stop_event.is_set():
                    session.end_time = time.time()
                    session.state = ProcessingState.IDLE
                    break

                session.pause_event.wait()
                if session.stop_event.is_set():
                    session.end_time = time.time()
                    session.state = ProcessingState.IDLE
                    break

                loop_start = time.time()

                cap.set(cv2.CAP_PROP_POS_FRAMES, frame_count)
                ret, frame = cap.read()

                if not ret:
                    session.end_time = time.time()
                    session.state = ProcessingState.COMPLETED
                    break

                if frame_count % max(1, config.process_every_n_frames) == 0:
                    detections = yolo_service.detect_and_track(
                        frame,
                        person_class_only=config.person_class_only,
                    )

                    line_pts = config.counting.line_points
                    roi_pts = config.counting.roi_polygon
                    use_roi = config.counting.use_roi
                    direction = config.counting.direction

                    new_events, _, _ = counting_service.process_tracks(
                        session,
                        detections,
                        line_pts,
                        roi_pts,
                        use_roi,
                        direction,
                        cooldown_frames=settings.DEFAULT_COOLDOWN_FRAMES,
                    )

                    if new_events:
                        recent_events.extend(new_events)
                        recent_events = recent_events[-20:]

                    processed = draw_counting_overlay(
                        frame.copy(),
                        detections,
                        line_pts,
                        roi_pts,
                        stats={
                            "total_in": session.total_in,
                            "total_out": session.total_out,
                            "current": session.current,
                            "fps": session.fps,
                            "frame_index": frame_count,
                            "total_frames": session.total_frames,
                        },
                        show_boxes=config.display.show_boxes,
                        show_track_id=config.display.show_track_id,
                        show_line=config.display.show_line,
                        show_roi=config.display.show_roi,
                        show_stats=config.display.show_stats,
                        show_fps=config.display.show_fps,
                        show_counting_labels=config.display.show_counting_labels,
                        recent_events=recent_events,
                    )
                else:
                    detections = []
                    processed = frame.copy()

                if writer is not None:
                    writer.write(processed)

                elapsed = time.time() - loop_start
                current_fps = 1.0 / max(elapsed, 0.001)
                session.fps = current_fps
                fps_sum += current_fps
                fps_count += 1
                session.avg_fps = fps_sum / max(fps_count, 1)
                session.frame_index = frame_count

                original_b64 = encode_frame_to_base64(frame, settings.JPEG_QUALITY)
                processed_b64 = encode_frame_to_base64(processed, settings.JPEG_QUALITY)

                message = {
                    "type": "frame",
                    "session_id": session.session_id,
                    "original_frame": original_b64,
                    "processed_frame": processed_b64,
                    "stats": {
                        "state": session.state,
                        "total_in": session.total_in,
                        "total_out": session.total_out,
                        "current": session.current,
                        "fps": session.fps,
                        "avg_fps": session.avg_fps,
                        "frame_index": frame_count,
                        "total_frames": session.total_frames,
                    },
                    "events": new_events,
                }

                await self._broadcast(session.session_id, message)

                sleep_time = max(0, frame_delay - elapsed)
                await asyncio.sleep(sleep_time)
                frame_count += 1

        except Exception as e:
            logger.error(f"Processing error: {e}")
            session.error = str(e)
            session.state = ProcessingState.ERROR
        finally:
            cap.release()
            if writer is not None:
                writer.release()

    async def _broadcast(self, session_id: str, message: Dict[str, Any]):
        """Override in WebSocket handler."""
        pass

    def get_active_sessions(self) -> list:
        return list(self._active_tasks.keys())


stream_service = StreamService()
