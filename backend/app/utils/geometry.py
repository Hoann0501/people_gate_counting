import math
from typing import List, Tuple, Optional, Any


def point_side_of_line(
    line_start: Tuple[float, float],
    line_end: Tuple[float, float],
    point: Tuple[float, float]
) -> float:
    """Calculate signed distance from point to line. Positive = left side, Negative = right side."""
    x1, y1 = line_start
    x2, y2 = line_end
    px, py = point

    dx = x2 - x1
    dy = y2 - y1
    length_sq = dx * dx + dy * dy

    if length_sq == 0:
        return 0.0

    cross = dx * (py - y1) - dy * (px - x1)
    return cross / math.sqrt(length_sq)


def line_crossed(
    prev_side: Optional[float],
    curr_side: float,
    threshold: float = 0.0
) -> bool:
    """Check if the line was crossed (sign change)."""
    if prev_side is None:
        return False

    if threshold == 0.0:
        return prev_side * curr_side < 0
    else:
        return (prev_side < -threshold and curr_side >= threshold) or \
               (prev_side >= threshold and curr_side < -threshold)


def point_in_polygon(
    point: Tuple[float, float],
    polygon: List[List[float]]
) -> bool:
    """Ray casting algorithm to check if point is inside polygon."""
    if len(polygon) < 3:
        return True

    x, y = point
    n = len(polygon)
    inside = False

    j = n - 1
    for i in range(n):
        xi, yi = polygon[i]
        xj, yj = polygon[j]

        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-10) + xi):
            inside = not inside
        j = i

    return inside


def scale_points(
    points: List[List[float]],
    from_width: int,
    from_height: int,
    to_width: int,
    to_height: int
) -> List[List[float]]:
    """Scale points from one coordinate system to another."""
    if from_width == 0 or from_height == 0:
        return points

    scale_x = to_width / from_width
    scale_y = to_height / from_height

    return [
        [x * scale_x, y * scale_y]
        for x, y in points
    ]


def clip_to_frame(
    x: float,
    y: float,
    frame_width: int,
    frame_height: int
) -> Tuple[int, int]:
    """Clip coordinates to frame boundaries."""
    cx = max(0, min(int(x), frame_width - 1))
    cy = max(0, min(int(y), frame_height - 1))
    return cx, cy


def centroid_from_box(box: Tuple[float, float, float, float]) -> Tuple[float, float]:
    """Calculate centroid from bounding box [x1, y1, x2, y2]."""
    x1, y1, x2, y2 = box
    return ((x1 + x2) / 2, (y1 + y2) / 2)


def distance_point_to_point(
    p1: Tuple[float, float],
    p2: Tuple[float, float]
) -> float:
    """Euclidean distance between two points."""
    return math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2)


def scale_coords_to_display(
    coords: List[List[float]],
    frame_width: int,
    frame_height: int,
    display_width: int,
    display_height: int
) -> List[List[float]]:
    """Scale coordinates from frame to display size."""
    if frame_width == 0 or frame_height == 0:
        return coords
    return [
        [
            x * display_width / frame_width,
            y * display_height / frame_height
        ]
        for x, y in coords
    ]


def scale_coords_to_frame(
    coords: List[List[float]],
    display_width: int,
    display_height: int,
    frame_width: int,
    frame_height: int
) -> List[List[float]]:
    """Scale coordinates from display to frame size."""
    if display_width == 0 or display_height == 0:
        return coords
    return [
        [
            x * frame_width / display_width,
            y * frame_height / display_height
        ]
        for x, y in coords
    ]
