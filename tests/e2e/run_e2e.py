"""Single CLI entrypoint for the Sovra-Production Python Playwright E2E suite."""

from __future__ import annotations

import argparse
import os
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from tests.e2e.helpers import CHROME_EXECUTABLE, ServerManager, get_base_url


def check_environment() -> int:
    """Verify Python, playwright, Google Chrome, and node_modules prerequisites."""
    ok = True
    print(f"Python: {sys.version.split()[0]} ({sys.executable})")

    try:
        import playwright.sync_api  # noqa: F401
        import playwright

        print(f"Playwright: OK ({playwright.__file__})")
    except Exception as exc:
        print(f"Playwright: MISSING ({exc})")
        ok = False

    if Path(CHROME_EXECUTABLE).exists():
        print(f"Chrome: OK ({CHROME_EXECUTABLE})")
    else:
        print(f"Chrome: MISSING ({CHROME_EXECUTABLE})")
        ok = False

    node_modules = REPO_ROOT / "node_modules"
    if node_modules.exists():
        print(f"node_modules: OK ({node_modules})")
    else:
        print(f"node_modules: MISSING ({node_modules}) - run 'npm install' before live E2E")
        ok = False

    return 0 if ok else 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run Sovra-Production E2E test suite.")
    parser.add_argument(
        "--check-env",
        action="store_true",
        help="Check Python, Playwright, Chrome, and node_modules prerequisites and exit.",
    )
    parser.add_argument(
        "--base-url",
        default="",
        help="Target an already-running Sovra server URL (sets SOVRA_BASE_URL).",
    )
    args = parser.parse_args(argv)

    if args.check_env:
        return check_environment()

    if args.base_url:
        os.environ["SOVRA_BASE_URL"] = args.base_url.rstrip("/")

    base_url = get_base_url()
    print(f"Target Sovra base URL: {base_url}")

    suite_dir = Path(__file__).resolve().parent
    try:
        with ServerManager(base_url=base_url):
            loader = unittest.TestLoader()
            suite = loader.discover(start_dir=str(suite_dir), pattern="test_*.py")
            runner = unittest.TextTestRunner(verbosity=2)
            result = runner.run(suite)
            return 0 if result.wasSuccessful() else 1
    except Exception as exc:
        print(f"E2E runner error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
