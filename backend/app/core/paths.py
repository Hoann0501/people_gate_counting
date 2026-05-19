import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
OUTPUTS_DIR = DATA_DIR / "outputs"
CONFIGS_DIR = DATA_DIR / "configs"

for _dir in [UPLOADS_DIR, OUTPUTS_DIR, CONFIGS_DIR]:
    _dir.mkdir(parents=True, exist_ok=True)


def get_upload_path(filename: str) -> Path:
    return UPLOADS_DIR / filename


def get_output_path(filename: str) -> Path:
    return OUTPUTS_DIR / filename


def get_config_path(config_id: str) -> Path:
    return CONFIGS_DIR / f"{config_id}.json"
