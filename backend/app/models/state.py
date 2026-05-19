import uuid
import threading
from typing import Optional, Dict, List, Any
from dataclasses import dataclass, field, asdict
from datetime import datetime

from ..models.schemas import (
    DirectionType, DisplayOptions, CountingConfig,
    SessionStats, CountingEvent, ProcessingConfig,
)


class ProcessingState:
    IDLE = "idle"
    READY = "ready"
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"
    ERROR = "error"


@dataclass
class TrackHistory:
    track_id: int
    centroids: List[tuple] = field(default_factory=list)
    last_side: Optional[float] = None
    counted: bool = False
    cooldown_frames: int = 0


@dataclass
class SessionState:
    session_id: str
    video_id: str = ""
    video_path: str = ""
    config: Optional[ProcessingConfig] = None
    state: str = ProcessingState.IDLE
    total_in: int = 0
    total_out: int = 0
    current: int = 0
    fps: float = 0.0
    avg_fps: float = 0.0
    frame_index: int = 0
    total_frames: int = 0
    start_time: Optional[float] = None
    end_time: Optional[float] = None
    events: List[Dict[str, Any]] = field(default_factory=list)
    track_histories: Dict[int, TrackHistory] = field(default_factory=dict)
    error: Optional[str] = None
    lock: threading.Lock = field(default_factory=threading.Lock)
    pause_event: threading.Event = field(default_factory=threading.Event)
    stop_event: threading.Event = field(default_factory=threading.Event)

    def reset(self):
        with self.lock:
            self.total_in = 0
            self.total_out = 0
            self.current = 0
            self.fps = 0.0
            self.avg_fps = 0.0
            self.frame_index = 0
            self.start_time = None
            self.end_time = None
            self.events = []
            self.track_histories = {}
            self.error = None

    def to_stats(self) -> SessionStats:
        return SessionStats(
            total_in=self.total_in,
            total_out=self.total_out,
            current=self.current,
            fps=self.fps,
            avg_fps=self.avg_fps,
            frame_index=self.frame_index,
            total_frames=self.total_frames,
            start_time=self.start_time,
            end_time=self.end_time,
        )


_sessions: Dict[str, SessionState] = {}
_sessions_lock = threading.Lock()


def create_session(video_id: str) -> SessionState:
    session_id = str(uuid.uuid4())
    with _sessions_lock:
        _sessions[session_id] = SessionState(session_id=session_id, video_id=video_id)
    return _sessions[session_id]


def get_session(session_id: str) -> Optional[SessionState]:
    with _sessions_lock:
        return _sessions.get(session_id)


def clear_session(session_id: str) -> bool:
    with _sessions_lock:
        if session_id in _sessions:
            del _sessions[session_id]
            return True
    return False


def get_all_sessions() -> Dict[str, SessionState]:
    with _sessions_lock:
        return dict(_sessions)
