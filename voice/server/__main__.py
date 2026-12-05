import asyncio
from contextlib import contextmanager
import os
import signal

import uvicorn

from .app import app


class Server(uvicorn.Server):
    @contextmanager
    def capture_signals(self):
        yield


async def main() -> None:
    cloud = os.getenv("VOICE_CLOUD") == "1"
    servers = [
        Server(
            uvicorn.Config(
                app,
                host="0.0.0.0",
                port=8787,
                proxy_headers=not cloud,
                access_log=False,
            )
        )
    ]
    if not cloud and os.environ.get("VOICE_TLS_CERT") and os.environ.get("VOICE_TLS_KEY"):
        servers.append(
            Server(
                uvicorn.Config(
                    app,
                    host="0.0.0.0",
                    port=8789,
                    access_log=False,
                    ssl_certfile=os.environ["VOICE_TLS_CERT"],
                    ssl_keyfile=os.environ["VOICE_TLS_KEY"],
                    lifespan="off",
                )
            )
        )
    loop = asyncio.get_running_loop()

    def shutdown() -> None:
        for server in servers:
            server.should_exit = True

    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, shutdown)
    await asyncio.gather(*(server.serve() for server in servers))


if __name__ == "__main__":
    asyncio.run(main())
