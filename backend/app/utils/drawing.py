import base64
import cv2
import numpy as np
from typing import List, Tuple, Optional, Dict, Any

from .geometry import centroid_from_box


def encode_frame_to_base64(frame: np.ndarray, quality: int = 85) -> str:
    """Encode a frame to base64 JPEG string."""
    if frame is None:
        return ""
    try:
        _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
        return base64.b64encode(buffer).decode('utf-8')
    except Exception:
        return ""


def draw_counting_overlay(
    frame: np.ndarray,
    detections: List[Dict[str, Any]],
    line_points: Optional[List[List[float]]] = None,
    roi_polygon: Optional[List[List[float]]] = None,
    stats: Optional[Dict[str, Any]] = None,
    show_boxes: bool = True,
    show_track_id: bool = True,
    show_line: bool = True,
    show_roi: bool = True,
    show_stats: bool = True,
    show_fps: bool = True,
    show_counting_labels: bool = True,
    recent_events: Optional[List[Dict[str, Any]]] = None,
) -> np.ndarray:
    """Draw counting overlay on frame."""
    if frame is None:
        return frame

    overlay = frame.copy()

    h, w = frame.shape[:2]

    if show_roi and roi_polygon and len(roi_polygon) >= 3:
        pts = np.array(roi_polygon, dtype=np.int32)
        cv2.polylines(overlay, [pts], isClosed=True, color=(0, 255, 255), thickness=2)
        cv2.fillPoly(overlay, [pts], color=(0, 255, 255))
        alpha = 0.1
        cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0, frame)

    if show_line and line_points and len(line_points) >= 2:
        pt1 = (int(line_points[0][0]), int(line_points[0][1]))
        pt2 = (int(line_points[1][0]), int(line_points[1][1]))
        cv2.line(overlay, pt1, pt2, color=(0, 255, 0), thickness=3)
        cv2.circle(overlay, pt1, radius=6, color=(0, 255, 0), thickness=-1)
        cv2.circle(overlay, pt2, radius=6, color=(0, 255, 0), thickness=-1)

    for det in detections:
        track_id = det.get("track_id", -1)
        bbox = det.get("bbox", [0, 0, 0, 0])
        conf = det.get("confidence", 1.0)
        centroid = det.get("centroid", centroid_from_box(bbox))

        x1, y1, x2, y2 = [int(v) for v in bbox]
        x1 = max(0, min(x1, w - 1))
        y1 = max(0, min(y1, h - 1))
        x2 = max(0, min(x2, w - 1))
        y2 = max(0, min(y2, h - 1))

        if show_boxes:
            cv2.rectangle(overlay, (x1, y1), (x2, y2), color=(0, 255, 0), thickness=2)
            label = f"{conf:.2f}"
            label_size, _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(overlay, (x1, y1 - label_size[1] - 4), (x1 + label_size[0], y1), (0, 255, 0), -1)
            cv2.putText(overlay, label, (x1, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)

        if show_track_id and track_id >= 0:
            cx, cy = int(centroid[0]), int(centroid[1])
            radius = max(3, int(15 * conf))
            cv2.circle(overlay, (cx, cy), radius, (255, 0, 255), -1)
            cv2.putText(overlay, f"#{track_id}", (cx + radius + 2, cy - 5),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 255), 1)

    if show_stats and stats:
        panel_h = 140
        panel = np.zeros((panel_h, w, 3), dtype=np.uint8)
        panel.fill(20)

        cv2.putText(panel, f"IN:  {stats.get('total_in', 0)}", (10, 35),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)
        cv2.putText(panel, f"OUT: {stats.get('total_out', 0)}", (10, 75),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
        cv2.putText(panel, f"CURRENT: {stats.get('current', 0)}", (10, 115),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 0), 2)

        offset_x = 280
        if show_fps:
            cv2.putText(panel, f"FPS: {stats.get('fps', 0):.1f}", (offset_x, 55),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
        cv2.putText(panel, f"Frame: {stats.get('frame_index', 0)}/{stats.get('total_frames', 0)}",
                   (offset_x, 90), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 2)

        if show_counting_labels and recent_events:
            event_x = w - 200
            for i, evt in enumerate(recent_events[-5:]):
                dir_text = f"{evt.get('direction','?')} +1"
                color = (0, 255, 0) if evt.get('direction') == 'IN' else (0, 0, 255)
                cv2.putText(panel, dir_text, (event_x, 30 + i * 22),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)

        overlay = np.vstack([panel, overlay])

    return overlay


def draw_simple_overlay(
    frame: np.ndarray,
    line_points: Optional[List[List[float]]] = None,
    roi_polygon: Optional[List[List[float]]] = None,
    current_points: Optional[List[List[float]]] = None,
    mode: str = "select"
) -> np.ndarray:
    """Draw setup overlay on frame preview."""
    if frame is None:
        return frame

    overlay = frame.copy()
    h, w = frame.shape[:2]

    if mode == "roi" and current_points and len(current_points) > 0:
        for pt in current_points:
            cv2.circle(overlay, (int(pt[0]), int(pt[1])), 6, (255, 255, 0), -1)

        if len(current_points) >= 2:
            for i in range(len(current_points) - 1):
                cv2.line(overlay,
                        (int(current_points[i][0]), int(current_points[i][1])),
                        (int(current_points[i+1][0]), int(current_points[i+1][1])),
                        (255, 255, 0), 2)

    if roi_polygon and len(roi_polygon) >= 3:
        pts = np.array(roi_polygon, dtype=np.int32)
        cv2.polylines(overlay, [pts], isClosed=True, color=(0, 255, 255), thickness=2)

    if mode == "line" and current_points and len(current_points) == 1:
        cv2.circle(overlay, (int(current_points[0][0]), int(current_points[0][1])),
                   8, (0, 255, 0), -1)

    if line_points and len(line_points) >= 2:
        pt1 = (int(line_points[0][0]), int(line_points[0][1]))
        pt2 = (int(line_points[1][0]), int(line_points[1][1]))
        cv2.line(overlay, pt1, pt2, color=(0, 255, 0), thickness=3)
        cv2.circle(overlay, pt1, 8, (0, 255, 0), -1)
        cv2.circle(overlay, pt2, 8, (0, 255, 0), -1)

    return overlay
