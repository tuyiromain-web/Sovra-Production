"""Shared helpers for Sovra-Production Python Playwright E2E tests."""

from __future__ import annotations

import os
import signal
import subprocess
import time
import urllib.error
import urllib.request
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, List, Tuple

from playwright.sync_api import Browser, BrowserContext, Page, Playwright, sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
CHROME_EXECUTABLE = "/usr/bin/google-chrome"
DEFAULT_PORT = int(os.environ.get("SOVRA_PORT", "3000"))

VIEWPORTS: List[Tuple[str, int, int]] = [
    ("mobile", 375, 812),
    ("tablet", 768, 1024),
    ("desktop", 1440, 900),
]

# Benign network/console messages expected when running offline or without external image/Supabase access
BENIGN_CONSOLE_SUBSTRINGS = (
    "Failed to fetch",
    "ERR_NAME_NOT_RESOLVED",
    "ERR_INTERNET_DISCONNECTED",
    "ERR_CONNECTION_REFUSED",
    "images.unsplash.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "Caught unhandled Failed to fetch",
)


def get_base_url() -> str:
    """Return the configured base URL for the Sovra server."""
    env_url = os.environ.get("SOVRA_BASE_URL", "").strip()
    if env_url:
        return env_url.rstrip("/")
    port = os.environ.get("SOVRA_PORT", "3000").strip() or "3000"
    return f"http://localhost:{port}"


def is_headless() -> bool:
    """Return True unless HEADLESS=0 (or false/no) is explicitly set."""
    val = os.environ.get("HEADLESS", "1").strip().lower()
    return val not in ("0", "false", "no")


def check_health(base_url: str, timeout: float = 2.0) -> bool:
    """Return True if GET <base_url>/api/health returns HTTP 200."""
    health_url = f"{base_url.rstrip('/')}/api/health"
    req = urllib.request.Request(health_url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status == 200
    except Exception:
        return False


class ServerManager:
    """Manages local Express + Vite server lifecycle when SOVRA_BASE_URL is not already up."""

    def __init__(self, base_url: str | None = None, startup_timeout: float = 30.0) -> None:
        self.base_url = (base_url or get_base_url()).rstrip("/")
        self.startup_timeout = startup_timeout
        self._proc: subprocess.Popen | None = None

    def start_if_needed(self) -> None:
        if check_health(self.base_url):
            return

        if os.environ.get("SOVRA_BASE_URL"):
            raise RuntimeError(
                f"SOVRA_BASE_URL={self.base_url} is set, but /api/health is not reachable."
            )

        node_modules = REPO_ROOT / "node_modules"
        if not node_modules.exists():
            raise RuntimeError(
                f"Cannot start local server: {node_modules} does not exist. "
                "Run 'npm install' first or set SOVRA_BASE_URL to a running server."
            )

        port = os.environ.get("SOVRA_PORT", "3000").strip() or "3000"
        env = os.environ.copy()
        env["PORT"] = port
        env.setdefault("APP_URL", self.base_url)

        cmd = ["npm", "run", "dev"]
        self._proc = subprocess.Popen(
            cmd,
            cwd=str(REPO_ROOT),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            start_new_session=True,
        )

        deadline = time.monotonic() + self.startup_timeout
        while time.monotonic() < deadline:
            if self._proc.poll() is not None:
                output = ""
                if self._proc.stdout:
                    output = self._proc.stdout.read().decode("utf-8", errors="replace")
                raise RuntimeError(
                    f"Local server exited prematurely (code {self._proc.returncode}):\n{output[-2000:]}"
                )
            if check_health(self.base_url, timeout=1.5):
                return
            time.sleep(0.5)

        self.stop()
        raise TimeoutError(
            f"Timed out after {self.startup_timeout}s waiting for {self.base_url}/api/health."
        )

    def stop(self) -> None:
        if self._proc is None:
            return
        if self._proc.poll() is None:
            try:
                pgid = os.getpgid(self._proc.pid)
                os.killpg(pgid, signal.SIGTERM)
                self._proc.wait(timeout=5)
            except Exception:
                try:
                    pgid = os.getpgid(self._proc.pid)
                    os.killpg(pgid, signal.SIGKILL)
                except Exception:
                    pass
        if self._proc.stdout:
            try:
                self._proc.stdout.close()
            except Exception:
                pass
        self._proc = None

    def __enter__(self) -> "ServerManager":
        self.start_if_needed()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.stop()


def launch_chrome(pw: Playwright) -> Browser:
    """Launch /usr/bin/google-chrome with container-safe flags."""
    return pw.chromium.launch(
        executable_path=CHROME_EXECUTABLE,
        headless=is_headless(),
        args=[
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
        ],
    )


class ErrorCollector:
    """Collects uncaught pageerror events and unexpected console errors."""

    def __init__(self, page: Page) -> None:
        self.page_errors: List[str] = []
        self.console_errors: List[str] = []
        self._benign_404_urls: set[str] = set()
        self._non_benign_404_urls: set[str] = set()
        page.on("pageerror", self._on_pageerror)
        page.on("response", self._on_response)
        page.on("console", self._on_console)

    def _on_pageerror(self, err) -> None:
        self.page_errors.append(str(err))

    def _on_response(self, response) -> None:
        if response.status == 404:
            if response.url.endswith("/favicon.ico"):
                self._benign_404_urls.add(response.url)
            else:
                self._non_benign_404_urls.add(response.url)

    def _on_console(self, msg) -> None:
        if msg.type != "error":
            return
        text = msg.text or ""
        loc = getattr(msg, "location", None) or {}
        url = loc.get("url", "") if isinstance(loc, dict) else ""

        # Never swallow local /api/ failures
        if "/api/" in url or "/api/" in text:
            self.console_errors.append(f"{text} ({url})" if url else text)
            return

        if any(sub in text for sub in BENIGN_CONSOLE_SUBSTRINGS):
            return

        if "404 (Not Found)" in text:
            if url:
                if url.endswith("/favicon.ico") or url in self._benign_404_urls:
                    return
            elif "/favicon.ico" in text or (
                self._benign_404_urls and not self._non_benign_404_urls
            ):
                return

        self.console_errors.append(f"{text} ({url})" if url else text)

    def assert_clean(self) -> None:
        if self.page_errors:
            raise AssertionError(f"Uncaught pageerror(s): {self.page_errors}")
        if self.console_errors:
            raise AssertionError(f"Unexpected console error(s): {self.console_errors}")


@contextmanager
def open_page(
    width: int = 1440,
    height: int = 900,
) -> Iterator[Tuple[Page, ErrorCollector, BrowserContext]]:
    """Context manager yielding (page, error_collector, context) using Chrome."""
    with sync_playwright() as pw:
        browser = launch_chrome(pw)
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        collector = ErrorCollector(page)
        try:
            yield page, collector, context
        finally:
            context.close()
            browser.close()


def assert_no_horizontal_overflow(page: Page, context_label: str = "") -> None:
    """Assert document.documentElement.scrollWidth <= window.innerWidth + 1."""
    metrics = page.evaluate(
        "() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })"
    )
    scroll_w = metrics["scrollWidth"]
    inner_w = metrics["innerWidth"]
    if scroll_w > inner_w + 1:
        prefix = f"[{context_label}] " if context_label else ""
        raise AssertionError(
            f"{prefix}Horizontal overflow detected: scrollWidth={scroll_w} > innerWidth={inner_w}"
        )
