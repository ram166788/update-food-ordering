"""Single-command launcher for the Online Food Ordering System (FoodHub)."""

import argparse
import os
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"

SINGLE_URL = "http://localhost:5000"
BACKEND_HEALTH_URL = "http://127.0.0.1:5000/api/health"
DEV_FRONTEND_URL = "http://localhost:5173"


def find_executable(name: str) -> str:
    """Resolve executable path across Windows and POSIX."""
    if os.name == "nt" and name == "npm":
        found = shutil.which("npm.cmd") or shutil.which("npm")
    else:
        found = shutil.which(name)
    if not found:
        raise RuntimeError(f"Required executable '{name}' was not found in PATH.")
    return found


def stream_output(proc: subprocess.Popen, prefix: str) -> None:
    """Forward process stdout/stderr lines with a service prefix."""
    if not proc.stdout:
        return
    try:
        for line in iter(proc.stdout.readline, ""):
            if not line:
                break
            print(f"[{prefix}] {line.rstrip()}")
    except ValueError:
        pass


def wait_for_url(url: str, timeout_seconds: float = 20.0) -> bool:
    """Poll an HTTP URL until it returns a 2xx/3xx status or times out."""
    deadline = time.time() + timeout_seconds
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if 200 <= resp.status < 400:
                    return True
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.4)
    return False


def stop_process_tree(proc: subprocess.Popen | None) -> None:
    """Terminate a child process and its subprocess tree cleanly."""
    if not proc or proc.poll() is not None:
        return
    try:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        else:
            proc.terminate()
            proc.wait(timeout=5)
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def ensure_dependencies(npm_bin: str) -> None:
    """Install dependencies automatically if node_modules are missing."""
    for label, folder in (("backend", BACKEND_DIR), ("frontend", FRONTEND_DIR)):
        if not (folder / "node_modules").exists():
            print(f"[{label}] node_modules not found. Running npm install...")
            subprocess.run([npm_bin, "install"], cwd=folder, check=True)


def ensure_frontend_build(npm_bin: str, force_rebuild: bool = False) -> None:
    """Build React frontend into frontend/dist for single-server mode."""
    dist_index = FRONTEND_DIR / "dist" / "index.html"
    if force_rebuild or not dist_index.exists():
        print("[build] Building React frontend into frontend/dist...")
        subprocess.run([npm_bin, "run", "build"], cwd=FRONTEND_DIR, check=True)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)

    parser = argparse.ArgumentParser(description="Run FoodHub as a single unified app (or --dev for dual servers).")
    parser.add_argument("--open", action="store_true", help="Open browser once the server is ready.")
    parser.add_argument("--build", action="store_true", help="Force rebuild of frontend/dist before starting.")
    parser.add_argument("--dev", action="store_true", help="Run separate Vite dev server (:5173) + Express (:5000).")
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Start the server(s), verify HTTP responses, and exit cleanly.",
    )
    args = parser.parse_args()

    node_bin = find_executable("node")
    npm_bin = find_executable("npm")
    ensure_dependencies(npm_bin)

    if not args.dev:
        ensure_frontend_build(npm_bin, force_rebuild=args.build)

    backend_proc: subprocess.Popen | None = None
    frontend_proc: subprocess.Popen | None = None

    def handle_signal(_signum, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGINT, handle_signal)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, handle_signal)

    try:
        print("Starting Online Food Ordering System (FoodHub)...")
        backend_proc = subprocess.Popen(
            [node_bin, "src/server.js"],
            cwd=BACKEND_DIR,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
        threading.Thread(target=stream_output, args=(backend_proc, "app" if not args.dev else "backend"), daemon=True).start()

        if args.dev:
            frontend_proc = subprocess.Popen(
                [npm_bin, "run", "dev"],
                cwd=FRONTEND_DIR,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
            )
            threading.Thread(target=stream_output, args=(frontend_proc, "frontend"), daemon=True).start()

            backend_ok = wait_for_url(BACKEND_HEALTH_URL, timeout_seconds=15)
            frontend_ok = wait_for_url(DEV_FRONTEND_URL, timeout_seconds=20)
            if not backend_ok or not frontend_ok:
                print(f"Startup check failed (backend={backend_ok}, frontend={frontend_ok}).")
                return 1
            open_url = DEV_FRONTEND_URL
            print("\n" + "=" * 56)
            print("FoodHub Dev Mode is running!")
            print(f"  Frontend App : {DEV_FRONTEND_URL}")
            print(f"  Backend API  : {BACKEND_HEALTH_URL}")
            print("  Press Ctrl+C to stop both servers.")
            print("=" * 56 + "\n")
        else:
            api_ok = wait_for_url(BACKEND_HEALTH_URL, timeout_seconds=15)
            ui_ok = wait_for_url(SINGLE_URL, timeout_seconds=15)
            if not api_ok or not ui_ok:
                print(f"Startup check failed (api={api_ok}, ui={ui_ok}).")
                return 1
            open_url = SINGLE_URL
            print("\n" + "=" * 56)
            print("FoodHub Single Unified App is running!")
            print(f"  App & API URL : {SINGLE_URL}")
            print(f"  Health Check  : {BACKEND_HEALTH_URL}")
            print("  Press Ctrl+C to stop.")
            print("=" * 56 + "\n")

        if args.verify:
            print("Verification succeeded. Stopping server...")
            return 0

        if args.open:
            webbrowser.open(open_url)

        while True:
            if backend_proc.poll() is not None:
                print(f"Server exited with code {backend_proc.returncode}.")
                return backend_proc.returncode or 1
            if frontend_proc and frontend_proc.poll() is not None:
                print(f"Frontend exited with code {frontend_proc.returncode}.")
                return frontend_proc.returncode or 1
            time.sleep(0.5)

    except KeyboardInterrupt:
        print("\nStopping FoodHub...")
        return 0
    finally:
        stop_process_tree(frontend_proc)
        stop_process_tree(backend_proc)


if __name__ == "__main__":
    sys.exit(main())
