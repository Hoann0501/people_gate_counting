import React, { useRef, useEffect, useCallback, useState } from "react";
import type { Point, DrawingMode } from "../types";

interface DrawingCanvasProps {
  imageUrl: string;
  width: number;
  height: number;
  mode: DrawingMode;
  linePoints: Point[] | null;
  roiPoints: Point[];
  onLineComplete: (points: [Point, Point]) => void;
  onRoiPointAdd: (point: Point) => void;
  onRoiFinish: () => void;
  onClearLine: () => void;
  onClearRoi: () => void;
}

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  imageUrl,
  width,
  height,
  mode,
  linePoints,
  roiPoints,
  onLineComplete,
  onRoiPointAdd,
  onRoiFinish,
  onClearLine,
  onClearRoi,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState({ sx: 1, sy: 1 });
  const [localLine, setLocalLine] = useState<Point[]>([]);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Sync canvas size with container
  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const maxW = rect.width;
      const maxH = rect.height;
      const ratio = width / height;
      let cw = maxW;
      let ch = maxW / ratio;
      if (ch > maxH) {
        ch = maxH;
        cw = maxH * ratio;
      }
      setCanvasSize({ width: Math.floor(cw), height: Math.floor(ch) });
      setScale({ sx: width / cw, sy: height / ch });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [width, height]);

  // Load image
  useEffect(() => {
    if (!imageUrl) return;
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      drawCanvas();
    };
    img.src = `data:image/jpeg;base64,${imageUrl}`;
  }, [imageUrl]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const img = imageRef.current;
    if (!canvas || !ctx || !img) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Draw ROI polygon
    if (roiPoints.length > 0) {
      ctx.strokeStyle = "#00ffff";
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      roiPoints.forEach((pt, i) => {
        const cx = pt.x / scale.sx;
        const cy = pt.y / scale.sy;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      if (roiPoints.length >= 3) ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = "rgba(0,255,255,0.1)";
      ctx.fill();

      roiPoints.forEach((pt) => {
        const cx = pt.x / scale.sx;
        const cy = pt.y / scale.sy;
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#00ffff";
        ctx.fill();
      });
    }

    // Draw local line in progress
    if (localLine.length > 0) {
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      const p0 = localLine[0];
      ctx.moveTo(p0.x / scale.sx, p0.y / scale.sy);
      if (localLine.length === 2) {
        ctx.lineTo(localLine[1].x / scale.sx, localLine[1].y / scale.sy);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(localLine[0].x / scale.sx, localLine[0].y / scale.sy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#00ff00";
      ctx.fill();
      if (localLine.length === 2) {
        ctx.beginPath();
        ctx.arc(localLine[1].x / scale.sx, localLine[1].y / scale.sy, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#00ff00";
        ctx.fill();
      }
    }

    // Draw saved line
    if (linePoints && linePoints.length === 2) {
      ctx.strokeStyle = "#00ff00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(linePoints[0].x / scale.sx, linePoints[0].y / scale.sy);
      ctx.lineTo(linePoints[1].x / scale.sx, linePoints[1].y / scale.sy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(linePoints[0].x / scale.sx, linePoints[0].y / scale.sy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#00ff00";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(linePoints[1].x / scale.sx, linePoints[1].y / scale.sy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#00ff00";
      ctx.fill();
    }
  }, [linePoints, localLine, roiPoints, scale]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const getCanvasPoint = useCallback((e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = (e.clientX - rect.left) * scaleX;
    const canvasY = (e.clientY - rect.top) * scaleY;
    return {
      x: Math.round(canvasX * scale.sx),
      y: Math.round(canvasY * scale.sy),
    };
  }, [scale]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);

    if (mode === "line") {
      if (localLine.length < 2) {
        setLocalLine((prev) => [...prev, pt]);
        if (localLine.length === 1) {
          onLineComplete([localLine[0], pt]);
          setLocalLine([]);
        }
      }
    } else if (mode === "roi") {
      onRoiPointAdd(pt);
    }
  }, [mode, localLine, getCanvasPoint, onLineComplete, onRoiPointAdd]);

  const handleDoubleClick = useCallback(() => {
    if (mode === "roi" && roiPoints.length >= 3) {
      onRoiFinish();
    }
  }, [mode, roiPoints, onRoiFinish]);

  const getCursor = () => {
    if (mode === "line") return "crosshair";
    if (mode === "roi") return "crosshair";
    return "default";
  };

  return (
    <div ref={containerRef} className="relative w-full flex items-center justify-center bg-dark-400 rounded-lg overflow-hidden">
      {imageUrl ? (
        <>
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            className="cursor-crosshair"
            style={{ cursor: getCursor(), maxWidth: "100%", maxHeight: "100%" }}
            onClick={handleClick}
            onDoubleClick={handleDoubleClick}
          />
          <div className="absolute bottom-2 right-2 text-xs text-gray-500 font-mono">
            {canvasSize.width} x {canvasSize.height}
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center h-64 text-gray-600">
          Upload a video to preview
        </div>
      )}
    </div>
  );
};
