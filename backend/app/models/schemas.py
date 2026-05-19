import enum
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class DirectionType(str, enum.Enum):
    NEGATIVE_TO_POSITIVE_IS_IN = "negative_to_positive_is_in"
    POSITIVE_TO_NEGATIVE_IS_IN = "positive_to_negative_is_in"


class DisplayOptions(BaseModel):
    show_boxes: bool = True
    show_track_id: bool = True
    show_line: bool = True
    show_roi: bool = True
    show_stats: bool = True
    show_fps: bool = True
    show_counting_labels: bool = True


class CountingConfig(BaseModel):
    line_points: Optional[List[List[float]]] = Field(default=None, description="[[x1,y1],[x2,y2]]")
    roi_polygon: Optional[List[List[float]]] = Field(default=None, description="[[x,y],...]")
    direction: DirectionType = DirectionType.NEGATIVE_TO_POSITIVE_IS_IN
    use_roi: bool = False


class VideoMetadata(BaseModel):
    video_id: str
    filename: str
    width: int
    height: int
    fps: float
    total_frames: int
    duration: float
    file_path: str


class VideoUploadResponse(BaseModel):
    video_id: str
    filename: str
    metadata: VideoMetadata


class ModelInfo(BaseModel):
    name: str = "yolo11m.pt"
    size: str = "medium"


class TrackerInfo(BaseModel):
    name: str = "botsort.yaml"
    type: str = "botsort"


class ProcessingConfig(BaseModel):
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
    counting: CountingConfig = Field(default_factory=CountingConfig)
    display: DisplayOptions = Field(default_factory=DisplayOptions)
    playback_speed: float = 1.0


class CountingEvent(BaseModel):
    timestamp: float
    frame_index: int
    track_id: int
    direction: str
    centroid_x: float
    centroid_y: float
    confidence: float


class SessionStats(BaseModel):
    total_in: int = 0
    total_out: int = 0
    current: int = 0
    fps: float = 0.0
    avg_fps: float = 0.0
    frame_index: int = 0
    total_frames: int = 0
    start_time: Optional[float] = None
    end_time: Optional[float] = None


class ProcessingStatus(BaseModel):
    session_id: Optional[str] = None
    state: str = "idle"
    total_in: int = 0
    total_out: int = 0
    current: int = 0
    fps: float = 0.0
    avg_fps: float = 0.0
    frame_index: int = 0
    total_frames: int = 0
    video_name: str = ""
    model: str = ""
    tracker: str = ""
    device: str = ""
    error: Optional[str] = None


class ExportSummary(BaseModel):
    session_id: str
    video_name: str
    model: str
    tracker: str
    device: str
    total_in: int
    total_out: int
    current_people: int
    avg_fps: float
    start_time: Optional[float]
    end_time: Optional[float]
    events: List[CountingEvent]
