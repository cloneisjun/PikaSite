import argparse
import json
import os
from pathlib import Path
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

import psutil

ROOT = Path(__file__).resolve().parent
RUN = ROOT / ".run"
PID_FILE = RUN / "processes.json"


def port_free(port: int) -> None:
    with socket.socket() as sock:
        try:
            sock.bind(("0.0.0.0", port))
        except OSError:
            raise RuntimeError(
                f"Port {port} is already in use; no existing process was touched."
            ) from None


def owned(record: dict) -> psutil.Process | None:
    try:
        process = psutil.Process(record["pid"])
        if abs(process.create_time() - record["created"]) < 0.01:
            return process
    except psutil.NoSuchProcess:
        return None
    return None


def save(records: list[dict]) -> None:
    PID_FILE.write_text(json.dumps(records, indent=2))


def stop() -> None:
    if not PID_FILE.exists():
        print("No voice services have been started.")
        return
    records = json.loads(PID_FILE.read_text())
    for record in reversed(records):
        root = owned(record)
        if root is None:
            continue
        children = root.children(recursive=True)
        processes = [root, *children]
        root.send_signal(signal.SIGTERM)
        _, alive = psutil.wait_procs(
            processes, timeout=35 if record["name"] == "server" else 12
        )
        for process in alive:
            try:
                process.terminate()
            except psutil.NoSuchProcess:
                pass
        _, alive = psutil.wait_procs(alive, timeout=5)
        for process in alive:
            try:
                process.kill()
            except psutil.NoSuchProcess:
                pass
        psutil.wait_procs(alive, timeout=3)
    PID_FILE.unlink()
    print("Stopped only processes owned by voice/start.sh.")


def lan_ip() -> str:
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        try:
            sock.connect(("1.1.1.1", 80))
            return sock.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def start() -> None:
    RUN.mkdir(exist_ok=True)
    (ROOT / "logs").mkdir(exist_ok=True)
    if PID_FILE.exists() and any(owned(r) for r in json.loads(PID_FILE.read_text())):
        raise RuntimeError(
            "Voice services are already running. Use voice/stop.sh first."
        )
    port_free(8787)
    port_free(8788)
    env = os.environ.copy()
    configured = [
        bool(env.get(key))
        for key in ("LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET")
    ]
    if any(configured) and not all(configured):
        raise RuntimeError("Set all three LIVEKIT_* variables or none of them.")
    cloud = all(configured)
    if cloud:
        url = urlsplit(env["LIVEKIT_URL"])
        if (
            url.scheme not in ("ws", "wss")
            or not url.hostname
            or url.username
            or url.password
            or url.query
        ):
            raise RuntimeError(
                "LIVEKIT_URL must be a ws/wss URL without credentials or query parameters."
            )
    else:
        for port in (7880, 7881, 7882):
            port_free(port)
        if not shutil.which("livekit-server"):
            if not shutil.which("brew"):
                raise RuntimeError(
                    "Install livekit-server or Homebrew before using local mode."
                )
            subprocess.run(["brew", "install", "livekit"], check=True)
        env.update(
            LIVEKIT_URL="ws://localhost:7880",
            LIVEKIT_API_KEY="devkey",
            LIVEKIT_API_SECRET="secret",
        )
    env["VOICE_INTERNAL_TOKEN"] = secrets.token_urlsafe(32)
    env["VOICE_AGENT_NAME"] = f"pikasite-inquiry-{secrets.token_hex(6)}"
    env["VOICE_API_URL"] = "http://127.0.0.1:8787"
    env["VOICE_WORKER_URL"] = "http://127.0.0.1:8788"

    if cloud and env.get("VOICE_HTTPS", "1") != "0":
        port_free(8789)
        ip = lan_ip()
        if not env.get("VOICE_TLS_CERT") or not env.get("VOICE_TLS_KEY"):
            cert, key = RUN / "local-cert.pem", RUN / "local-key.pem"
            subprocess.run(
                [
                    "openssl",
                    "req",
                    "-x509",
                    "-newkey",
                    "rsa:2048",
                    "-nodes",
                    "-keyout",
                    str(key),
                    "-out",
                    str(cert),
                    "-days",
                    "7",
                    "-subj",
                    "/CN=PikaSite Voice Demo",
                    "-addext",
                    f"subjectAltName=DNS:localhost,IP:127.0.0.1,IP:{ip}",
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            env["VOICE_TLS_CERT"], env["VOICE_TLS_KEY"] = str(cert), str(key)
        env["VOICE_LAN_URL"] = f"https://{ip}:8789"

    records: list[dict] = []

    def launch(name: str, command: list[str]) -> subprocess.Popen:
        with (ROOT / "logs" / f"{name}.log").open("a") as log:
            process = subprocess.Popen(
                command,
                cwd=ROOT,
                env=env,
                stdout=log,
                stderr=log,
                start_new_session=True,
            )
        records.append(
            {
                "name": name,
                "pid": process.pid,
                "created": psutil.Process(process.pid).create_time(),
            }
        )
        save(records)
        return process

    def wait_http(url: str, process: subprocess.Popen, timeout: int = 90) -> None:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            if process.poll() is not None:
                raise RuntimeError(
                    "A voice service exited; inspect the redacted voice/logs/*.log files."
                )
            try:
                with urllib.request.urlopen(url, timeout=2) as response:
                    if response.status == 200:
                        return
            except (urllib.error.URLError, TimeoutError):
                time.sleep(0.5)
        raise RuntimeError(f"Voice service was not ready after {timeout}s.")

    try:
        if not cloud:
            livekit = launch("livekit", ["livekit-server", "--dev"])
            wait_http("http://127.0.0.1:7880", livekit, 30)
        api_process = launch("server", [sys.executable, "-m", "server"])
        wait_http("http://127.0.0.1:8787/health", api_process, 30)
        worker = launch("agent", [sys.executable, "agent.py", "start"])
        wait_http("http://127.0.0.1:8788", worker)
    except (OSError, RuntimeError, subprocess.SubprocessError):
        stop()
        raise
    print("PikaSite voice demo ready (browser calls only; NO telephone dial-out).")
    print("Test page: http://localhost:8787/test")
    print("API:       http://localhost:8787")
    print(f"LiveKit:   {env['LIVEKIT_URL']}")
    if env.get("VOICE_LAN_URL"):
        print(f"Other device: {env['VOICE_LAN_URL']}/test")
        print("Trust the temporary local HTTPS certificate on the teammate's device.")
    print("Stop:      voice/stop.sh")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("start", "stop"))
    action = parser.parse_args().action
    try:
        start() if action == "start" else stop()
    except (RuntimeError, OSError, subprocess.SubprocessError) as error:
        print(f"Voice startup failed: {error}", file=sys.stderr)
        sys.exit(1)
