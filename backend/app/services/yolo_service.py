import logging
import time
from typing import Optional, List, Dict, Any, Tuple

import cv2
import torch
import numpy as np

logger = logging.getLogger(__name__)


class YOLOService:
    def __init__(self):
        self._model = None
        self._model_name = None
        self._device = None
        self._tracker_config = None

    def load_model(
        self,
        model_name: str = "yolo11m.pt",
        tracker: str = "botsort.yaml",
        device: str = "auto",
        conf: float = 0.3,
        iou: float = 0.5,
        imgsz: int = 640,
        max_det: int = 300,
    ) -> bool:
        """Load or reload YOLO model."""
        try:
            if device == "auto":
                dev = "cuda:0" if torch.cuda.is_available() else "cpu"
            else:
                dev = device

            if self._model is None or self._model_name != model_name:
                from ultralytics import YOLO
                logger.info(f"Loading YOLO model: {model_name} on {dev}")
                self._model = YOLO(model_name)
                self._model_name = model_name

            self._device = dev
            self._tracker_config = tracker
            self._conf = conf
            self._iou = iou
            self._imgsz = imgsz
            self._max_det = max_det

            if torch.cuda.is_available() and dev != "cpu":
                self._model.to(dev)

            logger.info(f"YOLO model loaded: {model_name}, device: {dev}, tracker: {tracker}")
            return True

        except Exception as e:
            logger.error(f"Failed to load YOLO model: {e}")
            return False

    def unload_model(self):
        """Unload model to free memory."""
        self._model = None
        self._model_name = None
        self._device = None
        self._tracker_config = None
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    def detect_and_track(
        self,
        frame: np.ndarray,
        person_class_only: bool = True,
        process_every_n: int = 1,
    ) -> List[Dict[str, Any]]:
        """Run detection and tracking on a frame."""
        if self._model is None:
            logger.warning("Model not loaded, skipping detection")
            return []

        try:
            results = self._model.track(
                frame,
                persist=True,
                tracker=self._tracker_config,
                conf=self._conf,
                iou=self._iou,
                imgsz=self._imgsz,
                max_det=self._max_det,
                classes=[0] if person_class_only else None,
                verbose=False,
            )

            detections = []
            if results and len(results) > 0:
                result = results[0]
                if result.boxes is not None and len(result.boxes) > 0:
                    boxes = result.boxes.xyxy.cpu().numpy()
                    confs = result.boxes.conf.cpu().numpy()
                    clss = result.boxes.cls.cpu().numpy()
                    track_ids = result.boxes.id

                    if track_ids is not None:
                        track_ids = track_ids.cpu().numpy().astype(int)
                    else:
                        track_ids = np.arange(len(boxes))

                    for i, (box, conf, cls, tid) in enumerate(zip(boxes, confs, clss, track_ids)):
                        x1, y1, x2, y2 = box
                        detections.append({
                            "track_id": int(tid),
                            "bbox": [float(x1), float(y1), float(x2), float(y2)],
                            "confidence": float(conf),
                            "class_id": int(cls),
                            "centroid": [(float(x1) + float(x2)) / 2, (float(y1) + float(y2)) / 2],
                        })

            return detections

        except Exception as e:
            logger.error(f"Detection error: {e}")
            return []

    def get_device_info(self) -> Dict[str, Any]:
        """Get device information."""
        cuda_avail = torch.cuda.is_available()
        device_name = torch.cuda.get_device_name(0) if cuda_avail else "CPU"
        return {
            "cuda_available": cuda_avail,
            "device_name": device_name,
            "model_loaded": self._model is not None,
            "model_name": self._model_name,
            "current_device": self._device,
        }


yolo_service = YOLOService()
