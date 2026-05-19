#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
download_people_counting_test_videos.py

Tải video/dataset public để test project People Gate Counting System.

Mặc định script sẽ lưu vào:
- backend/data/uploads nếu bạn chạy trong project FastAPI + React
- data/uploads nếu tồn tại
- data/demo_videos nếu không tìm thấy cấu trúc trên

Nguồn tải:
1) Intel IoT DevKit sample-videos: các video mp4 nhỏ, tải trực tiếp, hợp để test nhanh.
2) Mall Dataset: dataset crowd counting dạng ảnh JPEG + ground truth, script có thể convert ảnh thành mp4 preview nếu có OpenCV.
3) Oxford Town Centre: script tải file .torrent từ Academic Torrents; video thật cần torrent client.

Cách chạy nhanh:
    python scripts/download_people_counting_test_videos.py --quick

Tải nhiều hơn:
    python scripts/download_people_counting_test_videos.py --all

Chỉ tải Intel videos:
    python scripts/download_people_counting_test_videos.py --intel

Tải Mall Dataset và convert frames sang video:
    python scripts/download_people_counting_test_videos.py --mall --convert-mall

Chỉ định thư mục lưu:
    python scripts/download_people_counting_test_videos.py --all --target-dir backend/data/uploads
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import time
import urllib.error
import urllib.request
import zipfile
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Iterable, Optional


INTEL_BASE = "https://github.com/intel-iot-devkit/sample-videos/raw/master"

# Video nhỏ, tải trực tiếp, hợp test UI và pipeline trước.
INTEL_QUICK = [
    {
        "name": "people-detection.mp4",
        "url": f"{INTEL_BASE}/people-detection.mp4",
        "note": "Nhiều người trong cảnh, hợp test detect person.",
    },
    {
        "name": "one-by-one-person-detection.mp4",
        "url": f"{INTEL_BASE}/one-by-one-person-detection.mp4",
        "note": "Người đi từng người, hợp test tracking/counting cơ bản.",
    },
    {
        "name": "person-bicycle-car-detection.mp4",
        "url": f"{INTEL_BASE}/person-bicycle-car-detection.mp4",
        "note": "Có người + xe, hợp test lọc class person.",
    },
    {
        "name": "store-aisle-detection.mp4",
        "url": f"{INTEL_BASE}/store-aisle-detection.mp4",
        "note": "Cảnh cửa hàng, người đi trong lối đi.",
    },
]

# Thêm vài video để test tình huống khác.
INTEL_EXTRA = [
    {
        "name": "classroom.mp4",
        "url": f"{INTEL_BASE}/classroom.mp4",
        "note": "Trong phòng/lớp học, test detect người ở nhiều vị trí.",
    },
    {
        "name": "face-demographics-walking.mp4",
        "url": f"{INTEL_BASE}/face-demographics-walking.mp4",
        "note": "Người đi gần camera.",
    },
    {
        "name": "face-demographics-walking-and-pause.mp4",
        "url": f"{INTEL_BASE}/face-demographics-walking-and-pause.mp4",
        "note": "Người đi và dừng, hợp test chống đếm trùng/jitter.",
    },
    {
        "name": "worker-zone-detection.mp4",
        "url": f"{INTEL_BASE}/worker-zone-detection.mp4",
        "note": "Cảnh công nhân/khu vực, test ROI/zone.",
    },
]

MALL_DATASET = {
    "name": "mall_dataset.zip",
    "url": "https://personal.ie.cuhk.edu.hk/~ccloy/files/datasets/mall_dataset.zip",
    "note": "Mall Dataset crowd counting: 2000 frames 640x480, research-only/non-commercial. Dạng ảnh JPEG + ground truth.",
}

OXFORD_TOWN_CENTRE_TORRENT = {
    "name": "OxfordTownCentre.torrent",
    "url": "https://academictorrents.com/download/35e83806d9362a57be736f370c821960eb2f2a01.torrent",
    "note": "Oxford Town Centre dataset torrent. Video CCTV pedestrians. Cần torrent client để tải mp4/avi.",
}


@dataclass
class DownloadRecord:
    name: str
    url: str
    path: str
    status: str
    size_bytes: int = 0
    note: str = ""
    error: str = ""


def pick_default_target_dir() -> Path:
    cwd = Path.cwd()
    candidates = [
        cwd / "backend" / "data" / "uploads",
        cwd / "data" / "uploads",
        cwd / "data" / "demo_videos",
    ]
    for p in candidates:
        if p.exists() or p.parent.exists():
            p.mkdir(parents=True, exist_ok=True)
            return p

    p = cwd / "data" / "uploads"
    p.mkdir(parents=True, exist_ok=True)
    return p


def human_size(n: int) -> str:
    units = ["B", "KB", "MB", "GB"]
    size = float(n)
    for unit in units:
        if size < 1024:
            return f"{size:.1f}{unit}"
        size /= 1024
    return f"{size:.1f}TB"


def download_file(url: str, dest: Path, timeout: int = 60, retries: int = 3, overwrite: bool = False) -> DownloadRecord:
    dest.parent.mkdir(parents=True, exist_ok=True)

    if dest.exists() and dest.stat().st_size > 0 and not overwrite:
        return DownloadRecord(
            name=dest.name,
            url=url,
            path=str(dest),
            status="skipped_exists",
            size_bytes=dest.stat().st_size,
        )

    tmp = dest.with_suffix(dest.suffix + ".part")

    last_error = ""
    for attempt in range(1, retries + 1):
        try:
            print(f"\n[DOWNLOAD] {dest.name}")
            print(f"URL: {url}")
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 PeopleCountingDownloader/1.0",
                    "Accept": "*/*",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout) as response:
                total = response.headers.get("Content-Length")
                total_int = int(total) if total and total.isdigit() else 0

                downloaded = 0
                start = time.time()
                with open(tmp, "wb") as f:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        f.write(chunk)
                        downloaded += len(chunk)
                        elapsed = max(time.time() - start, 0.001)
                        speed = downloaded / elapsed
                        if total_int:
                            pct = downloaded / total_int * 100
                            print(
                                f"\r  {pct:6.2f}% | {human_size(downloaded)}/{human_size(total_int)} | {human_size(int(speed))}/s",
                                end="",
                                flush=True,
                            )
                        else:
                            print(
                                f"\r  {human_size(downloaded)} | {human_size(int(speed))}/s",
                                end="",
                                flush=True,
                            )

            print()
            tmp.replace(dest)
            size = dest.stat().st_size
            print(f"[OK] Saved: {dest} ({human_size(size)})")
            return DownloadRecord(
                name=dest.name,
                url=url,
                path=str(dest),
                status="downloaded",
                size_bytes=size,
            )
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last_error = str(e)
            print(f"\n[WARN] Attempt {attempt}/{retries} failed: {last_error}")
            time.sleep(2 * attempt)

    if tmp.exists():
        try:
            tmp.unlink()
        except OSError:
            pass

    return DownloadRecord(
        name=dest.name,
        url=url,
        path=str(dest),
        status="failed",
        error=last_error,
    )


def extract_zip(zip_path: Path, extract_to: Path, overwrite: bool = False) -> Optional[Path]:
    if not zip_path.exists():
        print(f"[SKIP] Zip not found: {zip_path}")
        return None

    extract_to.mkdir(parents=True, exist_ok=True)
    marker = extract_to / ".extracted"

    if marker.exists() and not overwrite:
        print(f"[SKIP] Already extracted: {extract_to}")
        return extract_to

    print(f"\n[EXTRACT] {zip_path} -> {extract_to}")
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(extract_to)

    marker.write_text(time.strftime("%Y-%m-%d %H:%M:%S"), encoding="utf-8")
    print("[OK] Extracted")
    return extract_to


def find_images(root: Path) -> list[Path]:
    exts = {".jpg", ".jpeg", ".png", ".bmp"}
    images = [p for p in root.rglob("*") if p.suffix.lower() in exts]
    # Sort kiểu tự nhiên đơn giản: path string + length giúp seq_9 trước seq_10 nếu tên có zero padding vẫn ổn.
    images.sort(key=lambda p: str(p).lower())
    return images


def convert_images_to_mp4(images_root: Path, output_mp4: Path, fps: float = 10.0, max_frames: int = 0) -> bool:
    images = find_images(images_root)
    if max_frames and max_frames > 0:
        images = images[:max_frames]

    if not images:
        print(f"[WARN] No images found under: {images_root}")
        return False

    try:
        import cv2  # type: ignore
    except Exception as e:
        print("[WARN] Cannot import cv2. Install opencv-python to convert frames:")
        print("       pip install opencv-python")
        print(f"       Error: {e}")
        return False

    first = cv2.imread(str(images[0]))
    if first is None:
        print(f"[WARN] Cannot read first image: {images[0]}")
        return False

    h, w = first.shape[:2]
    output_mp4.parent.mkdir(parents=True, exist_ok=True)
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(output_mp4), fourcc, fps, (w, h))

    print(f"\n[CONVERT] {len(images)} frames -> {output_mp4}")
    for i, img_path in enumerate(images, start=1):
        frame = cv2.imread(str(img_path))
        if frame is None:
            continue
        if frame.shape[1] != w or frame.shape[0] != h:
            frame = cv2.resize(frame, (w, h))
        writer.write(frame)
        if i % 100 == 0 or i == len(images):
            print(f"\r  frames: {i}/{len(images)}", end="", flush=True)

    writer.release()
    print(f"\n[OK] Video saved: {output_mp4} ({human_size(output_mp4.stat().st_size)})")
    return True


def write_manifest(target_dir: Path, records: list[DownloadRecord]) -> None:
    manifest_path = target_dir / "download_manifest.json"
    payload = {
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "target_dir": str(target_dir.resolve()),
        "records": [asdict(r) for r in records],
        "notes": [
            "Intel sample-videos repo is archived/read-only but raw mp4 links are still usable at time of writing.",
            "Mall Dataset is for research/non-commercial use according to its dataset page.",
            "Oxford Town Centre is downloaded as .torrent only; use a torrent client to fetch the actual video.",
        ],
    }
    manifest_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\n[MANIFEST] {manifest_path}")


def print_next_steps(target_dir: Path) -> None:
    print("\n" + "=" * 72)
    print("DONE. Video/dataset đã lưu tại:")
    print(f"  {target_dir.resolve()}")
    print("\nCách test nhanh trong UI:")
    print("  1) Chạy backend + frontend app của bạn.")
    print("  2) Upload một file mp4 vừa tải, ví dụ people-detection.mp4.")
    print("  3) Vẽ counting line bằng chuột.")
    print("  4) Bấm Start và xem IN/OUT.")
    print("\nGợi ý thứ tự test:")
    print("  - one-by-one-person-detection.mp4: test dễ, từng người.")
    print("  - people-detection.mp4: test nhiều người hơn.")
    print("  - face-demographics-walking-and-pause.mp4: test người dừng/đi, chống đếm trùng.")
    print("  - mall_dataset_preview.mp4 nếu có: test cảnh đông dạng crowd counting.")
    print("=" * 72)


def main() -> int:
    parser = argparse.ArgumentParser(description="Download test videos/datasets for People Gate Counting.")
    parser.add_argument("--target-dir", type=str, default="", help="Thư mục lưu video/dataset.")
    parser.add_argument("--quick", action="store_true", help="Tải bộ Intel quick videos.")
    parser.add_argument("--intel", action="store_true", help="Tải toàn bộ Intel person-related videos.")
    parser.add_argument("--mall", action="store_true", help="Tải Mall Dataset zip.")
    parser.add_argument("--convert-mall", action="store_true", help="Giải nén và convert Mall frames sang mp4 preview.")
    parser.add_argument("--towncentre-torrent", action="store_true", help="Tải file torrent Oxford Town Centre.")
    parser.add_argument("--all", action="store_true", help="Tải Intel + Mall zip + Oxford torrent.")
    parser.add_argument("--overwrite", action="store_true", help="Tải lại dù file đã tồn tại.")
    parser.add_argument("--mall-fps", type=float, default=10.0, help="FPS khi convert Mall frames sang mp4.")
    parser.add_argument("--mall-max-frames", type=int, default=0, help="Giới hạn số frame Mall convert; 0 = all.")
    args = parser.parse_args()

    target_dir = Path(args.target_dir) if args.target_dir else pick_default_target_dir()
    target_dir.mkdir(parents=True, exist_ok=True)

    if not any([args.quick, args.intel, args.mall, args.towncentre_torrent, args.all]):
        args.quick = True

    records: list[DownloadRecord] = []

    if args.quick or args.all:
        for item in INTEL_QUICK:
            rec = download_file(item["url"], target_dir / item["name"], overwrite=args.overwrite)
            rec.note = item["note"]
            records.append(rec)

    if args.intel or args.all:
        all_items = INTEL_QUICK + INTEL_EXTRA
        # tránh tải trùng nếu đã quick
        seen = set()
        for item in all_items:
            if item["name"] in seen:
                continue
            seen.add(item["name"])
            rec = download_file(item["url"], target_dir / item["name"], overwrite=args.overwrite)
            rec.note = item["note"]
            records.append(rec)

    if args.mall or args.all:
        mall_zip = target_dir / MALL_DATASET["name"]
        rec = download_file(MALL_DATASET["url"], mall_zip, timeout=120, retries=3, overwrite=args.overwrite)
        rec.note = MALL_DATASET["note"]
        records.append(rec)

        if args.convert_mall or args.all:
            extract_root = target_dir / "mall_dataset_extracted"
            extracted = extract_zip(mall_zip, extract_root, overwrite=args.overwrite)
            if extracted:
                convert_images_to_mp4(
                    extracted,
                    target_dir / "mall_dataset_preview.mp4",
                    fps=args.mall_fps,
                    max_frames=args.mall_max_frames,
                )

    if args.towncentre_torrent or args.all:
        rec = download_file(
            OXFORD_TOWN_CENTRE_TORRENT["url"],
            target_dir / OXFORD_TOWN_CENTRE_TORRENT["name"],
            timeout=60,
            retries=3,
            overwrite=args.overwrite,
        )
        rec.note = OXFORD_TOWN_CENTRE_TORRENT["note"]
        records.append(rec)
        print("\n[INFO] Oxford Town Centre: script chỉ tải file .torrent.")
        print("       Mở file OxfordTownCentre.torrent bằng qBittorrent/Transmission để tải video thật.")
        print("       Sau khi tải xong, copy TownCentreXVID.mp4 vào thư mục uploads để test.")

    write_manifest(target_dir, records)
    print_next_steps(target_dir)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
