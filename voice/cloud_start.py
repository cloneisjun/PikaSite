"""Run the public API and its private LiveKit worker as one Machine."""

import asyncio
import os
import secrets
import signal
import sys
from urllib.parse import urlsplit


async def main() -> int:
    for name in (
        "LIVEKIT_URL",
        "LIVEKIT_API_KEY",
        "LIVEKIT_API_SECRET",
        "OPENAI_API_KEY",
    ):
        if not os.getenv(name):
            raise SystemExit(f"Missing {name}")
    url = urlsplit(os.environ["LIVEKIT_URL"])
    if (
        url.scheme != "wss"
        or not url.hostname
        or url.username
        or url.password
        or url.path not in ("", "/")
        or url.query
        or url.fragment
    ):
        raise SystemExit("LIVEKIT_URL must be a public wss origin")
    os.umask(0o077)
    os.environ.update(
        VOICE_CLOUD="1",
        VOICE_INTERNAL_TOKEN=secrets.token_urlsafe(32),
        VOICE_AGENT_NAME=f"pikasite-inquiry-{secrets.token_hex(6)}",
        VOICE_API_URL="http://127.0.0.1:8787",
        VOICE_WORKER_URL="http://127.0.0.1:8788",
    )
    stopping = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        loop.add_signal_handler(sig, stopping.set)
    children = []
    try:
        for args in (("-m", "server"), ("agent.py", "start")):
            children.append(await asyncio.create_subprocess_exec(sys.executable, *args))
        await asyncio.wait(
            [asyncio.create_task(child.wait()) for child in children]
            + [asyncio.create_task(stopping.wait())],
            return_when=asyncio.FIRST_COMPLETED,
        )
        return 0 if stopping.is_set() else 1
    finally:
        for child in children:
            if child.returncode is None:
                child.terminate()
        await asyncio.gather(*(child.wait() for child in children))


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
