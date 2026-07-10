#!/usr/bin/env python3
"""Small HTTP/WebSocket PTY server for Terminal."""

from __future__ import annotations

import asyncio
import contextlib
import fcntl
import json
import os
from pathlib import Path
import signal
import struct
import termios

from aiohttp import WSMsgType, web


APP_DIR = Path(__file__).resolve().parent
STATIC_DIR = APP_DIR / "static"
PORT = 8099


def safe_number(value: str, default: int, minimum: int, maximum: int) -> int:
    try:
        return max(minimum, min(maximum, int(value)))
    except (TypeError, ValueError):
        return default


THEME = os.environ.get("TERMINAL_THEME", "auto")
if THEME not in {"auto", "dark", "light"}:
    THEME = "auto"
FONT_SIZE = safe_number(os.environ.get("TERMINAL_FONT_SIZE", "15"), 15, 11, 24)


class TerminalSession:
    def __init__(self, websocket: web.WebSocketResponse) -> None:
        self.websocket = websocket
        self.master_fd: int | None = None
        self.process: asyncio.subprocess.Process | None = None
        self.loop = asyncio.get_running_loop()
        self.write_lock = asyncio.Lock()

    async def start(self) -> None:
        master_fd, slave_fd = os.openpty()
        self.master_fd = master_fd
        os.set_blocking(master_fd, False)

        environment = os.environ.copy()
        environment.update(
            {
                "TERM": "xterm-256color",
                "COLORTERM": "truecolor",
                "HOME": "/root",
                "SHELL": "/bin/bash",
            }
        )

        cwd = "/config" if Path("/config").is_dir() else "/root"
        try:
            self.process = await asyncio.create_subprocess_exec(
                "/bin/bash",
                "--login",
                stdin=slave_fd,
                stdout=slave_fd,
                stderr=slave_fd,
                cwd=cwd,
                env=environment,
                start_new_session=True,
            )
        finally:
            os.close(slave_fd)

        self.loop.add_reader(master_fd, self._read_ready)

    def _read_ready(self) -> None:
        if self.master_fd is None:
            return
        try:
            data = os.read(self.master_fd, 65536)
        except BlockingIOError:
            return
        except OSError:
            data = b""

        if not data:
            self.loop.remove_reader(self.master_fd)
            return
        asyncio.create_task(self._send_output(data))

    async def _send_output(self, data: bytes) -> None:
        if not self.websocket.closed:
            with contextlib.suppress(ConnectionResetError, RuntimeError):
                await self.websocket.send_bytes(data)

    async def input(self, data: str) -> None:
        if self.master_fd is None:
            return
        pending = memoryview(data.encode("utf-8", errors="replace"))
        async with self.write_lock:
            while pending and self.master_fd is not None:
                try:
                    written = os.write(self.master_fd, pending)
                except BlockingIOError:
                    await asyncio.sleep(0.004)
                    continue
                except OSError:
                    break
                if written <= 0:
                    await asyncio.sleep(0.004)
                    continue
                pending = pending[written:]

    def resize(self, columns: int, rows: int) -> None:
        if self.master_fd is None:
            return
        columns = max(2, min(1000, columns))
        rows = max(2, min(1000, rows))
        size = struct.pack("HHHH", rows, columns, 0, 0)
        with contextlib.suppress(OSError):
            fcntl.ioctl(self.master_fd, termios.TIOCSWINSZ, size)

    async def close(self) -> None:
        if self.master_fd is not None:
            with contextlib.suppress(Exception):
                self.loop.remove_reader(self.master_fd)
            with contextlib.suppress(OSError):
                os.close(self.master_fd)
            self.master_fd = None

        if self.process is not None and self.process.returncode is None:
            with contextlib.suppress(ProcessLookupError):
                os.killpg(self.process.pid, signal.SIGHUP)
            try:
                await asyncio.wait_for(self.process.wait(), timeout=2)
            except asyncio.TimeoutError:
                with contextlib.suppress(ProcessLookupError):
                    os.killpg(self.process.pid, signal.SIGKILL)
                await self.process.wait()


async def index(_request: web.Request) -> web.Response:
    html = (APP_DIR / "index.html").read_text(encoding="utf-8")
    html = html.replace("__THEME__", THEME).replace("__FONT_SIZE__", str(FONT_SIZE))
    return web.Response(text=html, content_type="text/html", headers={"Cache-Control": "no-store"})


async def websocket_handler(request: web.Request) -> web.WebSocketResponse:
    websocket = web.WebSocketResponse(heartbeat=25, max_msg_size=1024 * 1024)
    await websocket.prepare(request)

    session = TerminalSession(websocket)
    try:
        await session.start()
        async for message in websocket:
            if message.type == WSMsgType.TEXT:
                try:
                    payload = json.loads(message.data)
                except json.JSONDecodeError:
                    continue
                kind = payload.get("type")
                if kind == "input" and isinstance(payload.get("data"), str):
                    await session.input(payload["data"])
                elif kind == "resize":
                    try:
                        session.resize(int(payload.get("cols", 80)), int(payload.get("rows", 24)))
                    except (TypeError, ValueError):
                        continue
            elif message.type in {WSMsgType.ERROR, WSMsgType.CLOSE, WSMsgType.CLOSED}:
                break
    finally:
        await session.close()

    return websocket


def create_app() -> web.Application:
    application = web.Application()
    application.router.add_get("/", index)
    application.router.add_get("/index.html", index)
    application.router.add_get("/ws", websocket_handler)
    application.router.add_static("/static", STATIC_DIR, show_index=False)
    return application


if __name__ == "__main__":
    web.run_app(create_app(), host="0.0.0.0", port=PORT, access_log=None)
