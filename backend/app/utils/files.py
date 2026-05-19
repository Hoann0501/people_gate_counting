import os
import re
from pathlib import Path
from typing import List


ALLOWED_EXTENSIONS = {"mp4", "avi", "mov", "mkv"}


def ensure_dir(path: Path) -> Path:
    """Ensure directory exists."""
    path.mkdir(parents=True, exist_ok=True)
    return path


def get_file_extension(filename: str) -> str:
    """Get lowercase file extension without dot."""
    return Path(filename).suffix.lower().lstrip(".")


def is_video_file(filename: str) -> bool:
    """Check if file is a supported video format."""
    ext = get_file_extension(filename)
    return ext in ALLOWED_EXTENSIONS


def clean_filename(filename: str) -> str:
    """Clean filename to prevent path traversal and special characters."""
    clean = re.sub(r'[^\w\s\-\.]', '_', filename)
    clean = re.sub(r'[\s]+', '_', clean)
    return clean[:200]


def get_video_files(directory: Path) -> List[Path]:
    """Get all video files in directory."""
    files = []
    for ext in ALLOWED_EXTENSIONS:
        files.extend(directory.glob(f"*.{ext}"))
        files.extend(directory.glob(f"*.{ext.upper()}"))
    return sorted(files)


def get_filesize_mb(filepath: Path) -> float:
    """Get file size in MB."""
    if filepath.exists():
        return filepath.stat().st_size / (1024 * 1024)
    return 0.0
