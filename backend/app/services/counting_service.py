import logging
from typing import Optional, List, Dict, Any, Tuple
from dataclasses import asdict

from ..models.schemas import DirectionType
from ..models.state import TrackHistory, SessionState
from ..utils.geometry import point_side_of_line, point_in_polygon, centroid_from_box

logger = logging.getLogger(__name__)


class CountingService:
    def __init__(self):
        pass

    def process_tracks(
        self,
        session: SessionState,
        detections: List[Dict[str, Any]],
        line_points: Optional[List[List[float]]],
        roi_polygon: Optional[List[List[float]]],
        use_roi: bool,
        direction: DirectionType,
        cooldown_frames: int = 30,
    ) -> Tuple[List[Dict[str, Any]], int, int]:
        """
        Process tracking results and count crossings.
        Returns: (events, total_in, total_out)
        """
        if not line_points or len(line_points) < 2:
            return [], 0, 0

        new_events = []
        total_in = session.total_in
        total_out = session.total_out

        line_start = (float(line_points[0][0]), float(line_points[0][1]))
        line_end = (float(line_points[1][0]), float(line_points[1][1]))

        current_track_ids = set()

        for det in detections:
            track_id = det.get("track_id", -1)
            if track_id < 0:
                continue

            current_track_ids.add(track_id)

            bbox = det.get("bbox", [0, 0, 0, 0])
            centroid = det.get("centroid", centroid_from_box(bbox))
            conf = det.get("confidence", 1.0)

            if use_roi and roi_polygon:
                if not point_in_polygon(centroid, roi_polygon):
                    continue

            if track_id not in session.track_histories:
                session.track_histories[track_id] = TrackHistory(track_id=track_id)

            history = session.track_histories[track_id]
            history.centroids.append(centroid)
            if len(history.centroids) > 30:
                history.centroids.pop(0)

            current_side = point_side_of_line(line_start, line_end, centroid)

            if history.last_side is not None and not history.counted:
                crossed = self._check_crossing(history.last_side, current_side, direction)

                if crossed:
                    if direction == DirectionType.NEGATIVE_TO_POSITIVE_IS_IN:
                        if history.last_side < 0 and current_side >= 0:
                            total_in += 1
                            direction_label = "IN"
                        else:
                            total_out += 1
                            direction_label = "OUT"
                    else:
                        if history.last_side > 0 and current_side <= 0:
                            total_in += 1
                            direction_label = "IN"
                        else:
                            total_out += 1
                            direction_label = "OUT"

                    history.counted = True
                    history.cooldown_frames = cooldown_frames

                    event = {
                        "timestamp": session.start_time or 0.0,
                        "frame_index": session.frame_index,
                        "track_id": track_id,
                        "direction": direction_label,
                        "centroid_x": centroid[0],
                        "centroid_y": centroid[1],
                        "confidence": conf,
                    }
                    new_events.append(event)
                    session.events.append(event)

            history.last_side = current_side

        for tid in list(session.track_histories.keys()):
            if tid not in current_track_ids:
                if session.track_histories[tid].cooldown_frames > 0:
                    session.track_histories[tid].cooldown_frames -= 1
                if session.track_histories[tid].cooldown_frames == 0:
                    session.track_histories[tid].counted = False

        session.total_in = total_in
        session.total_out = total_out
        session.current = total_in - total_out

        return new_events, total_in, total_out

    def _check_crossing(
        self,
        prev_side: float,
        curr_side: float,
        direction: DirectionType,
        threshold: float = 0.0,
    ) -> bool:
        """Check if there's a valid crossing based on direction setting."""
        if direction == DirectionType.NEGATIVE_TO_POSITIVE_IS_IN:
            return (prev_side < -threshold and curr_side >= threshold) or \
                   (threshold > 0 and prev_side < 0 and curr_side >= 0)
        else:
            return (prev_side > threshold and curr_side <= -threshold) or \
                   (threshold > 0 and prev_side > 0 and curr_side <= 0)

    def reset_session(self, session: SessionState):
        """Reset all counting data for a session."""
        session.reset()


counting_service = CountingService()
