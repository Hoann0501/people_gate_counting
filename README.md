# People Gate Counting System - YOLO11 Realtime

A professional people counting system using YOLO11 and BoT-SORT/ByteTrack for real-time person detection, tracking, and counting through configurable counting lines and ROI regions.

![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-green.svg)
![React](https://img.shields.io/badge/React-18-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![YOLO](https://img.shields.io/badge/YOLO-11-red.svg)

## Features

- **Video Upload**: Support mp4, avi, mov, mkv formats
- **Counting Line**: Draw counting line with 2 clicks
- **ROI Polygon**: Draw region of interest with multiple clicks
- **Real-time Processing**: Side-by-side original and processed video
- **YOLO11 Models**: yolo11s/m/l/x with BoT-SORT / ByteTrack
- **Direction Detection**: Configurable IN/OUT direction
- **Export**: CSV logs, JSON summary, processed video
- **Dark Mode UI**: Modern, professional interface

## Prerequisites

- Python 3.10+
- Node.js 18+
- NVIDIA GPU (optional, for CUDA acceleration)

## Quick Start

### 1. Setup Backend

```batch
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Install PyTorch with CUDA (for NVIDIA GPU)

```batch
pip uninstall torch torchvision torchaudio -y
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu118
```

Or use the script: `scripts/install_pytorch_cuda.bat`

### 3. Verify GPU Setup

```batch
python -c "import torch; print(torch.cuda.is_available()); print(torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU only')"
```

### 4. Run Backend

```batch
cd backend
.venv\Scripts\activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend API docs available at: http://localhost:8000/docs

### 5. Run Frontend

```batch
cd frontend
npm install
npm run dev
```

Open browser at: http://localhost:5173

### 6. Quick Start Scripts

Double-click these batch files in the `scripts/` folder:

- `run_backend.bat` - Start backend only
- `run_frontend.bat` - Start frontend only
- `run_all.bat` - Start both backend and frontend
- `install_pytorch_cuda.bat` - Install PyTorch with CUDA for GPU
- `create_test_video.bat` - Create a test video

### 7. GPU Setup (NVIDIA)

If you have NVIDIA GPU, run the script to enable GPU acceleration:

```
scripts/install_pytorch_cuda.bat
```

Then restart the backend server. GPU will be used automatically for YOLO processing.

## Usage Guide

### Step 1: Upload Video
- Click "Upload Video" in the sidebar
- Select an mp4, avi, mov, or mkv file
- Video metadata will be displayed

### Step 2: Setup Counting Area
- Go to the "Setup" tab
- Frame preview will load automatically
- Draw counting line: click 2 points
- Draw ROI polygon: click multiple points, then "Finish ROI"
- Select IN direction based on your setup
- Save configuration

### Step 3: Configure Model
- Choose YOLO model size (default: yolo11m.pt)
- Choose tracker: BoT-SORT or ByteTrack
- Set device: auto (GPU if available), CPU, or cuda:0
- Adjust confidence and IOU thresholds

### Step 4: Start Processing
- Go to the "Monitor" tab
- Click "Start" to begin processing
- Watch original and processed video side-by-side
- Statistics (IN/OUT/CURRENT/FPS) update in real-time

### Step 5: Export Results
- Go to the "Logs" tab to view event history
- Export as CSV or JSON
- Optionally save processed video

## Project Structure

```
people_gate_counting/
├── backend/
│   ├── main.py                 # FastAPI entry point
│   ├── requirements.txt
│   ├── app/
│   │   ├── api/                # API routes
│   │   ├── core/               # Settings and paths
│   │   ├── services/          # Business logic
│   │   ├── models/            # Pydantic schemas
│   │   └── utils/             # Utilities
│   ├── data/
│   │   ├── uploads/           # Uploaded videos
│   │   ├── outputs/           # Processed videos
│   │   └── configs/           # Saved configurations
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── api/               # API client
│   │   ├── components/        # React components
│   │   ├── pages/             # Page components
│   │   ├── types/             # TypeScript types
│   │   └── styles/            # CSS styles
│   └── public/
├── scripts/                    # Quick start scripts
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/videos/upload | Upload video file |
| GET | /api/videos/{video_id}/metadata | Get video metadata |
| GET | /api/videos/{video_id}/frame | Get frame at index |
| POST | /api/configs/save | Save counting config |
| GET | /api/configs/{config_id} | Load config |
| POST | /api/processing/start | Start processing |
| POST | /api/processing/pause | Pause processing |
| POST | /api/processing/resume | Resume processing |
| POST | /api/processing/stop | Stop processing |
| POST | /api/processing/reset | Reset counter |
| GET | /api/processing/status | Get processing status |
| WS | /ws/stream/{session_id} | WebSocket stream |
| GET | /api/exports/logs/{session_id}.csv | Export CSV |
| GET | /api/exports/summary/{session_id}.json | Export JSON |

## Technology Stack

### Backend
- **FastAPI**: Modern async web framework
- **Ultralytics YOLO11**: State-of-the-art object detection
- **OpenCV**: Video processing
- **PyTorch**: Deep learning backend
- **BoT-SORT / ByteTrack**: Multi-object tracking

### Frontend
- **React 18**: UI library
- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool
- **TailwindCSS**: Utility-first CSS
- **WebSocket**: Real-time streaming

## Model & Tracker Options

| Model | Speed | Accuracy | Recommended |
|-------|-------|----------|-------------|
| yolo11s.pt | Fastest | Good | Real-time |
| yolo11m.pt | Fast | Better | Balanced |
| yolo11l.pt | Medium | Very Good | High accuracy |
| yolo11x.pt | Slow | Best | Best accuracy |

| Tracker | Speed | Accuracy | Best For |
|---------|-------|----------|----------|
| botsort.yaml | Fast | High | General use |
| bytetrack.yaml | Medium | Very High | Dense scenes |

## Configuration Options

| Setting | Default | Description |
|---------|---------|-------------|
| model | yolo11m.pt | YOLO model size |
| tracker | botsort.yaml | Tracking algorithm |
| device | auto | cpu/cuda:0/auto |
| conf | 0.3 | Confidence threshold |
| iou | 0.5 | IOU threshold |
| imgsz | 640 | Input image size |
| max_det | 300 | Max detections per frame |
| process_every_n_frames | 1 | Frame skip rate |
| person_class_only | true | Only count persons |

## Troubleshooting

### "CUDA out of memory"
- Reduce `imgsz` to 416 or 320
- Increase `process_every_n_frames` to 2 or 3
- Reduce `max_det` to 100

### "Model not found"
- Models are auto-downloaded by Ultralytics on first use
- Check internet connection
- Models saved to `~/.cache/`

### "WebSocket connection failed"
- Ensure backend is running on port 8000
- Check CORS settings in backend

### Low FPS
- Use yolo11s.pt for faster processing
- Enable `process_every_n_frames` > 1
- Use CPU mode for smaller videos

## License

MIT License
