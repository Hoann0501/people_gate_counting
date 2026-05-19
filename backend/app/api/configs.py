import json
import logging
import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..core import settings
from ..models.schemas import CountingConfig, DirectionType

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/configs", tags=["configs"])


class SaveConfigRequest(BaseModel):
    name: str
    line_points: Optional[List[List[float]]] = None
    roi_polygon: Optional[List[List[float]]] = None
    direction: str = "negative_to_positive_is_in"
    use_roi: bool = False
    model: str = "yolo11m.pt"
    tracker: str = "botsort.yaml"
    device: str = "auto"
    conf: float = 0.3
    iou: float = 0.5


@router.post("/save")
async def save_config(req: SaveConfigRequest):
    """Save a counting configuration."""
    config_id = str(uuid.uuid4())[:8]
    config_path = settings.CONFIG_DIR / f"{config_id}.json"

    config_data = {
        "config_id": config_id,
        "name": req.name,
        "line_points": req.line_points,
        "roi_polygon": req.roi_polygon,
        "direction": req.direction,
        "use_roi": req.use_roi,
        "model": req.model,
        "tracker": req.tracker,
        "device": req.device,
        "conf": req.conf,
        "iou": req.iou,
    }

    try:
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump(config_data, f, indent=2)

        return {"config_id": config_id, "name": req.name, "status": "saved"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{config_id}")
async def get_config(config_id: str):
    """Load a counting configuration."""
    config_path = settings.CONFIG_DIR / f"{config_id}.json"

    if not config_path.exists():
        raise HTTPException(status_code=404, detail="Config not found")

    try:
        with open(config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def list_configs():
    """List all saved configurations."""
    configs = []
    for f in settings.CONFIG_DIR.iterdir():
        if f.is_file() and f.suffix == ".json":
            try:
                with open(f, "r", encoding="utf-8") as fp:
                    data = json.load(fp)
                    configs.append({
                        "config_id": data.get("config_id", f.stem),
                        "name": data.get("name", "Unnamed"),
                        "line_points": data.get("line_points"),
                        "roi_polygon": data.get("roi_polygon"),
                        "direction": data.get("direction"),
                        "use_roi": data.get("use_roi", False),
                    })
            except Exception:
                continue

    return {"configs": configs, "count": len(configs)}


@router.delete("/{config_id}")
async def delete_config(config_id: str):
    """Delete a configuration."""
    config_path = settings.CONFIG_DIR / f"{config_id}.json"

    if not config_path.exists():
        raise HTTPException(status_code=404, detail="Config not found")

    try:
        config_path.unlink()
        return {"status": "deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
