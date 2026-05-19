import asyncio
import json
import logging
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect

from ..services.stream_service import stream_service
from ..models.state import get_session

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self._connections: Dict[str, Set[WebSocket]] = {}

    def connect(self, session_id: str, websocket: WebSocket):
        websocket.accept()
        if session_id not in self._connections:
            self._connections[session_id] = set()
        self._connections[session_id].add(websocket)

    def disconnect(self, session_id: str, websocket: WebSocket):
        if session_id in self._connections:
            self._connections[session_id].discard(websocket)
            if not self._connections[session_id]:
                del self._connections[session_id]

    async def broadcast(self, session_id: str, message: dict):
        if session_id not in self._connections:
            return
        dead = set()
        for ws in self._connections[session_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self._connections[session_id].discard(ws)


manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket, session_id: str):
    manager.connect(session_id, websocket)

    async def custom_broadcast(msg: dict):
        await manager.broadcast(session_id, msg)

    original_broadcast = stream_service._broadcast
    stream_service._broadcast = custom_broadcast

    try:
        while True:
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=1.0)
                msg = json.loads(data)
                logger.debug(f"WS message: {msg}")
            except asyncio.TimeoutError:
                continue
            except WebSocketDisconnect:
                break
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        stream_service._broadcast = original_broadcast
        manager.disconnect(session_id, websocket)
