"""Tier 1-4 E2E tests for LandingPage interactive diagrams, theme, canvas, and search modal."""

from __future__ import annotations

import unittest

from tests.e2e.helpers import get_base_url, open_page


class TestLandingInteractions(unittest.TestCase):
    """Verify section anchors, ThemeToggle persistence, diagrams, canvas, and search modal."""

    def setUp(self) -> None:
        self.base_url = get_base_url()

    def test_section_anchor_links_exist_and_target_sections(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            page.locator("h1").first.wait_for(state="visible", timeout=10000)

            nav = page.locator('nav[aria-label="Primary navigation"]')
            for section_id in ("product", "features", "future", "about"):
                link = nav.locator(f'a[href="#{section_id}"]')
                self.assertEqual(link.count(), 1, f"Missing nav anchor #{section_id}")
                target = page.locator(f"section#{section_id}")
                self.assertEqual(target.count(), 1, f"Missing <section id='{section_id}'>")

            collector.assert_clean()

    def test_theme_toggle_persists_across_reload_and_navigation(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            page.locator("h1").first.wait_for(state="visible", timeout=10000)

            footer = page.locator("footer")
            footer.scroll_into_view_if_needed()

            # Ensure deterministic starting state in LIGHT mode
            dark_btn = footer.get_by_role("button", name="Switch to Pure White light mode")
            if dark_btn.count() > 0 and dark_btn.is_visible():
                dark_btn.click()
                page.wait_for_function(
                    "() => !document.documentElement.classList.contains('dark')",
                    timeout=5000,
                )

            # Click ThemeToggle in footer to switch LIGHT -> DARK
            theme_btn = footer.get_by_role("button", name="Switch to Pure Black dark mode")
            theme_btn.click()

            page.wait_for_function(
                "() => document.documentElement.classList.contains('dark') && "
                "document.documentElement.getAttribute('data-theme') === 'dark' && "
                "localStorage.getItem('sovra-theme') === 'dark'",
                timeout=5000,
            )

            # Reload and verify persistence
            page.reload(wait_until="domcontentloaded")
            page.wait_for_function(
                "() => document.documentElement.classList.contains('dark') && "
                "document.documentElement.getAttribute('data-theme') === 'dark' && "
                "localStorage.getItem('sovra-theme') === 'dark'",
                timeout=5000,
            )

            # Navigate to /login and verify persistence + toggle back to LIGHT
            page.locator("header").get_by_role("button", name="Sign In").click()
            page.get_by_role("heading", name="Sign in to your campus hub").wait_for(
                state="visible", timeout=5000
            )
            is_dark_on_login = page.evaluate(
                "() => document.documentElement.classList.contains('dark') && "
                "document.documentElement.getAttribute('data-theme') === 'dark'"
            )
            self.assertTrue(is_dark_on_login)

            page.locator("header").get_by_role(
                "button", name="Switch to Pure White light mode"
            ).click()
            page.wait_for_function(
                "() => !document.documentElement.classList.contains('dark') && "
                "document.documentElement.getAttribute('data-theme') === 'light' && "
                "localStorage.getItem('sovra-theme') === 'light'",
                timeout=5000,
            )
            collector.assert_clean()

    def test_tenant_isolation_diagram_switching(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            product_section = page.locator("section#product")
            product_section.scroll_into_view_if_needed()

            product_section.get_by_role("button", name="Kigali College of Science").click()
            self.assertTrue(
                product_section.get_by_role(
                    "heading", name="Kigali College of Science Space"
                ).is_visible()
            )
            self.assertIn("Campus Domain: kcs.ac.rw", product_section.inner_text())

            product_section.get_by_role("button", name="Academy of Health & Medicine").click()
            self.assertTrue(
                product_section.get_by_role(
                    "heading", name="Academy of Health & Medicine Space"
                ).is_visible()
            )
            self.assertIn("Campus Domain: ahm.edu.rw", product_section.inner_text())
            collector.assert_clean()

    def test_academic_doc_pipeline_diagram_steps(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            features = page.locator("section#features")

            expected = [
                ("STEP 02", "Automated Organizing", "02 / Department Organization"),
                ("STEP 03", "Dean Sign-Off", "03 / Department Chair Review"),
                ("STEP 04", "Instant Notification", "04 / Instant Student Delivery"),
            ]
            for step_label, stage_text, heading_text in expected:
                btn = features.get_by_role("button", name=step_label)
                btn.scroll_into_view_if_needed()
                btn.click()
                self.assertIn(f"Current Stage: {stage_text}", features.inner_text())
                self.assertTrue(
                    features.get_by_role("heading", name=heading_text).is_visible()
                )
            collector.assert_clean()

    def test_curriculum_review_canvas_add_and_clear(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            canvas = page.locator('[aria-label="Interactive academic review canvas"]')
            canvas.scroll_into_view_if_needed()

            # Select Highlight and place note
            page.get_by_role("button", name="Highlighter Tool").click()
            canvas.click(position={"x": 120, "y": 100})
            self.assertTrue(canvas.get_by_text("Highlighted learning outcome").is_visible())

            # Select Approve and place note
            page.get_by_role("button", name="Approval Seal").click()
            canvas.click(position={"x": 220, "y": 150})
            self.assertTrue(canvas.get_by_text("Approved by Curriculum Chair").is_visible())

            # Click canvas 5+ times and verify note count caps at 4 (prev.slice(-3) eviction)
            for pos in (
                {"x": 160, "y": 120},
                {"x": 260, "y": 140},
                {"x": 300, "y": 180},
                {"x": 180, "y": 200},
            ):
                canvas.click(position=pos)

            canvas_notes = canvas.locator("div.z-10")
            self.assertEqual(canvas_notes.count(), 4)

            # Clear removes all notes
            page.get_by_role("button", name="Clear annotations").click()
            self.assertEqual(canvas_notes.count(), 0)
            self.assertEqual(canvas.get_by_text("Reviewer", exact=True).count(), 0)
            self.assertEqual(canvas.get_by_text("Dr. Jane Cooper", exact=True).count(), 0)
            self.assertEqual(canvas.get_by_text("Prof. Wade Warren", exact=True).count(), 0)
            collector.assert_clean()

    def test_search_campus_directory_modal(self) -> None:
        with open_page() as (page, collector, _ctx):
            page.goto(f"{self.base_url}/", wait_until="domcontentloaded")
            page.locator("h1").first.wait_for(state="visible", timeout=10000)

            search_btn = page.get_by_role("button", name="Search campus directory")
            search_btn.click()

            dialog = page.get_by_role("dialog")
            dialog.wait_for(state="visible", timeout=5000)
            search_input = dialog.locator('input[type="text"]')
            search_input.wait_for(state="visible", timeout=5000)

            search_input.fill("Kigali")
            self.assertTrue(dialog.get_by_text("Kigali College of Science").is_visible())

            search_input.fill("zzzznonexistent")
            self.assertTrue(dialog.get_by_text("No matching university found.").is_visible())

            # Close via Escape
            page.keyboard.press("Escape")
            dialog.wait_for(state="hidden", timeout=5000)

            # Re-open and close via Close button
            search_btn.click()
            dialog.wait_for(state="visible", timeout=5000)
            dialog.get_by_role("button", name="Close search dialog").click()
            dialog.wait_for(state="hidden", timeout=5000)
            collector.assert_clean()


if __name__ == "__main__":
    unittest.main()
