import os
from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "People Gate Counting System"
    APP_VERSION: str = "1.0.0"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True

    UPLOAD_DIR: Path = Path(__file__).resolve().parent.parent.parent / "data" / "uploads"
    OUTPUT_DIR: Path = Path(__file__).resolve().parent.parent.parent / "data" / "outputs"
    CONFIG_DIR: Path = Path(__file__).resolve().parent.parent.parent / "data" / "configs"

    MAX_UPLOAD_SIZE: int = 500 * 1024 * 1024
    ALLOWED_VIDEO_EXTENSIONS: list = ["mp4", "avi", "mov", "mkv"]

    CORS_ORIGINS: list = ["http://localhost:5173", "http://127.0.0.1:5173"]

    DEFAULT_MODEL: str = "yolo11m.pt"
    DEFAULT_TRACKER: str = "botsort.yaml"
    DEFAULT_DEVICE: str = "auto"
    DEFAULT_CONF: float = 0.3
    DEFAULT_IOU: float = 0.5
    DEFAULT_IMGSZ: int = 640
    DEFAULT_MAX_DET: int = 300
    DEFAULT_PERSON_CLASS: int = 0
    DEFAULT_PROCESS_EVERY_N_FRAMES: int = 1
    DEFAULT_COOLDOWN_FRAMES: int = 30

    JPEG_QUALITY: int = 85
    STREAM_FPS: int = 30

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()

for _dir in [settings.UPLOAD_DIR, settings.OUTPUT_DIR, settings.CONFIG_DIR]:
    _dir.mkdir(parents=True, exist_ok=True)
