"""Tier 1-3 E2E tests for routing, auth pages, and unauthenticated workspace gating."""

from __future__ import annotations

import unittest

from tests.e2e.helpers import get_base_url, open_page


class TestRoutesAndAuth(unittest.TestCase):
    """Verify public routes, login/signup flows, unknown fallback, and /workspace gate."""

    def setUp(self) -> None:
        self.base_url = get_base_url()

    def test_landing_route_loads_cleanly(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            self.assertIn("Sovra", page.title())
            h1 = page.locator("h1").first
            h1.wait_for(state="visible", timeout=10000)
            self.assertTrue(h1.is_visible())
            collector.assert_clean()

    def test_login_page_validation_toggle_and_reset(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/login", wait_until="domcontentloaded")

            heading = page.get_by_role("heading", name="Sign in to your campus hub")
            heading.wait_for(state="visible", timeout=10000)
            self.assertTrue(heading.is_visible())

            # Empty submit triggers role="alert"
            page.get_by_role("button", name="Sign In", exact=True).click()
            alert = page.get_by_role("alert")
            alert.wait_for(state="visible", timeout=5000)
            self.assertTrue(alert.is_visible())

            # Password show/hide toggle switches type="password" <-> type="text"
            pw_input = page.locator("#login-password")
            self.assertEqual(pw_input.get_attribute("type"), "password")

            page.get_by_role("button", name="Show password").click()
            self.assertEqual(pw_input.get_attribute("type"), "text")

            page.get_by_role("button", name="Hide password").click()
            self.assertEqual(pw_input.get_attribute("type"), "password")

            # Forgot password? switches to reset view and Back to Sign In returns
            page.get_by_role("button", name="Forgot password?").click()
            reset_email = page.locator("#reset-email")
            reset_email.wait_for(state="visible", timeout=5000)
            self.assertTrue(reset_email.is_visible())
            self.assertTrue(page.get_by_role("button", name="Send Reset Link").is_visible())

            page.get_by_role("button", name="Back to Sign In").click()
            page.locator("#login-password").wait_for(state="visible", timeout=5000)
            self.assertTrue(
                page.get_by_role("heading", name="Sign in to your campus hub").is_visible()
            )
            collector.assert_clean()

    def test_signup_tabs_roles_and_short_password_validation(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/signup", wait_until="domcontentloaded")

            join_tab = page.get_by_role("tab", name="Join Existing University")
            reg_tab = page.get_by_role("tab", name="Register New University")
            join_tab.wait_for(state="visible", timeout=10000)

            self.assertEqual(join_tab.get_attribute("aria-selected"), "true")
            self.assertEqual(reg_tab.get_attribute("aria-selected"), "false")

            # Switch to Register New University and verify empty school name/code validation
            reg_tab.click()
            self.assertEqual(join_tab.get_attribute("aria-selected"), "false")
            self.assertEqual(reg_tab.get_attribute("aria-selected"), "true")
            new_school = page.locator("#new-school-name")
            new_school.wait_for(state="visible", timeout=5000)
            self.assertTrue(new_school.is_visible())

            page.locator("#signup-name").fill("Test Admin")
            page.locator("#signup-email").fill("admin@newuniversity.ac.rw")
            page.locator("#signup-password").fill("password123")
            page.get_by_role("button", name="Create University Workspace").click()

            school_alert = page.get_by_role("alert")
            school_alert.wait_for(state="visible", timeout=5000)
            self.assertIn("university name", school_alert.inner_text().lower())

            # Switch back to Join Existing University and verify stale alert is cleared
            join_tab.click()
            self.assertEqual(join_tab.get_attribute("aria-selected"), "true")
            self.assertEqual(page.get_by_role("alert").count(), 0)
            page.locator("#signup-year").wait_for(state="visible", timeout=5000)

            # Verify #signup-role excludes Admin and #signup-year includes Year 1 through Year 5
            role_options = page.locator("#signup-role option").all_inner_texts()
            self.assertNotIn("Admin", role_options)
            year_options = page.locator("#signup-year option").all_inner_texts()
            for yr in ("Year 1", "Year 2", "Year 3", "Year 4", "Year 5"):
                self.assertIn(yr, year_options)

            # Switching role to Lecturer replaces #signup-year with Staff ID (Optional)
            page.locator("#signup-role").select_option("Lecturer")
            self.assertEqual(page.locator("#signup-year").count(), 0)
            staff_label = page.get_by_text("Staff ID (Optional)")
            staff_label.wait_for(state="visible", timeout=5000)
            self.assertTrue(staff_label.is_visible())

            # Short password (<8 chars) triggers validation alert
            page.locator("#signup-name").fill("Test Student")
            page.locator("#signup-email").fill("student@university.ac.rw")
            page.locator("#signup-password").fill("short")
            page.get_by_role("button", name="Create Campus Account").click()

            alert = page.get_by_role("alert")
            alert.wait_for(state="visible", timeout=5000)
            self.assertIn("8 characters", alert.inner_text())
            collector.assert_clean()

    def test_workspace_unauthenticated_renders_login(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/workspace", wait_until="domcontentloaded")
            heading = page.get_by_role("heading", name="Sign in to your campus hub")
            heading.wait_for(state="visible", timeout=10000)
            self.assertTrue(heading.is_visible())
            collector.assert_clean()

    def test_unknown_route_falls_back_to_landing(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/unknown-route-123", wait_until="domcontentloaded")
            h1 = page.locator("h1").first
            h1.wait_for(state="visible", timeout=10000)
            self.assertIn("private campus hub", h1.inner_text().lower())
            collector.assert_clean()


if __name__ == "__main__":
    unittest.main()
