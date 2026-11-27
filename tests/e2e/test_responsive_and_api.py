"""Tier 2-3 E2E tests for responsive viewports, mobile drawer, and Express API."""

from __future__ import annotations

import json
import unittest
import urllib.error
import urllib.request

from tests.e2e.helpers import (
    VIEWPORTS,
    assert_no_horizontal_overflow,
    get_base_url,
    open_page,
)


class TestResponsiveAndApi(unittest.TestCase):
    """Verify responsive layout without horizontal overflow, mobile drawer, and Express API."""

    def setUp(self) -> None:
        self.base_url = get_base_url()

    def test_responsive_viewports_no_horizontal_overflow(self) -> None:
        routes = ["/", "/login", "/signup"]
        for vp_name, width, height in VIEWPORTS:
            with self.subTest(viewport=vp_name, width=width, height=height):
                with open_page(width=width, height=height) as (page, collector, _ctx):
                    for route in routes:
                        page.goto(f"{self.base_url}{route}", wait_until="load")
                        page.locator("h1").first.wait_for(state="visible", timeout=10000)
                        assert_no_horizontal_overflow(page, f"{vp_name}:{route}")
                    collector.assert_clean()

    def test_mobile_navigation_drawer_and_escape(self) -> None:
        with open_page(width=375, height=812) as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")

            open_btn = page.get_by_role("button", name="Open navigation menu")
            open_btn.wait_for(state="visible", timeout=10000)
            open_btn.click()

            mobile_nav = page.get_by_role("navigation", name="Mobile navigation")
            mobile_nav.wait_for(state="visible", timeout=5000)
            self.assertTrue(mobile_nav.is_visible())

            page.keyboard.press("Escape")
            mobile_nav.wait_for(state="hidden", timeout=5000)
            collector.assert_clean()

    def test_api_health_and_security_headers(self) -> None:
        req = urllib.request.Request(f"{self.base_url}/api/health", method="GET")
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            headers_lower = {k.lower(): v for k, v in resp.headers.items()}
            self.assertNotIn("x-powered-by", headers_lower)

            payload = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(payload.get("status"), "healthy")
            self.assertIsInstance(payload.get("time"), str)
            self.assertGreater(len(payload["time"]), 10)

    def test_api_gemini_generate_empty_payload_not_500(self) -> None:
        req = urllib.request.Request(
            f"{self.base_url}/api/gemini/generate",
            data=b"{}",
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                self.fail(f"Expected 400 or 401, got {resp.status}")
        except urllib.error.HTTPError as err:
            self.assertIn(err.code, (400, 401))
            self.assertNotEqual(err.code, 500)

    def test_api_cors_preflight_or_get_with_origin(self) -> None:
        req = urllib.request.Request(
            f"{self.base_url}/api/health",
            headers={"Origin": "http://localhost:3000"},
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            self.assertEqual(resp.status, 200)
            headers_lower = {k.lower(): v for k, v in resp.headers.items()}
            self.assertIn("access-control-allow-origin", headers_lower)


if __name__ == "__main__":
    unittest.main()
