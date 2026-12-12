"""Exercise the real HTTP adapter against a local server with the team's synthetic data."""
import json
import os
import secrets
import socket
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import httpx

from app import config


def test_uvicorn_to_analysis_service(tmp_path):
    calls = []
    sample = config.contract("fixtures/sample-request.json")["request"]
    token = secrets.token_urlsafe(32)

    class AnalysisHandler(BaseHTTPRequestHandler):
        def do_POST(self):
            body = self.rfile.read(int(self.headers["Content-Length"]))
            calls.append((self.path, self.headers.get("Authorization"), json.loads(body)))
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(config.contract("sample-ai-response.json")).encode())

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), AnalysisHandler) as service:
        threading.Thread(target=service.serve_forever, daemon=True).start()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        env = dict(os.environ, DATABASE_URL="sqlite:///" + (tmp_path / "integration.db").as_posix(),
                   AI_MODE="http", AI_TOKEN=token, AI_ENDPOINT=f"http://127.0.0.1:{service.server_port}/analyze")
        proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
                                 "--port", str(port)], cwd=config.ROOT, env=env)
        try:
            with httpx.Client(base_url=f"http://127.0.0.1:{port}", trust_env=False,
                              headers={"Authorization": "Bearer " + secrets.token_urlsafe(32)}) as c:
                for _ in range(100):
                    assert proc.poll() is None
                    try:
                        if c.get("/health").json()["ai_mode"] == "http":
                            break
                    except httpx.ConnectError:
                        time.sleep(0.05)
                else:
                    raise AssertionError("Backend did not start")
                assert c.get("/docs").status_code == 200
                account = c.post("/api/v1/auth/register", json=dict(email="fixture@example.test", password="fixture password"))
                c.headers["Authorization"] = "Bearer " + account.json()["access_token"]
                p = c.post("/api/v1/projects", json={"title": "Synthetic", "request": sample}).json()
                p = c.post(f"/api/v1/projects/{p['id']}/analyze", json={"expected_revision": 0}).json()
                assert p["analysis_mode"] == "http" and p["readiness"]["score"] == 40
                assert calls == [("/analyze", "Bearer " + token, {"request": sample})]
        finally:
            proc.terminate()
            proc.wait(timeout=10)
            service.shutdown()
