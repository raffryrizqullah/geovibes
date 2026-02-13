from playwright.sync_api import sync_playwright
import time

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # 1. Login Page UX
        print("Navigating to login...")
        page.goto("http://localhost:5000/login")

        # Take screenshot of initial state (Floating labels should be visible)
        page.screenshot(path="/home/jules/verification/login_ux_initial.png")

        print("Filling login form...")
        # Check floating label interaction
        page.fill("input[name='username']", "udin")
        page.fill("input[name='password']", "StaffPass1!")

        # Take screenshot with filled values
        page.screenshot(path="/home/jules/verification/login_ux_filled.png")

        # Click login and immediately screenshot for loading state
        print("Clicking login...")

        with page.expect_navigation():
            page.click("button[type='submit']")

        # 2. Survey Page UX
        print(f"Current URL: {page.url}")

        if "survey" in page.url:
            print("Survey page loaded.")
            page.screenshot(path="/home/jules/verification/survey_ux_step1.png")

            # Interact with step 1
            print("Filling Step 1...")
            page.fill("input[name='full_name']", "Test User")
            page.select_option("select[name='position']", "Mining Staff")
            page.select_option("select[name='site_name']", "Department of Electrical Engineering")

            # Click next
            print("Clicking next...")
            page.click("#next-btn")

            # Wait for transition (CSS is 0.4s)
            time.sleep(1.0)
            page.screenshot(path="/home/jules/verification/survey_ux_step2.png")

            # Check radio interaction
            # Click a radio button for Q1 (qBase=1, so q1)
            print("Selecting Q1...")
            # Click the label containing the input
            page.click("label:has(input[name='q1'][value='5'])")
            page.screenshot(path="/home/jules/verification/survey_ux_radio_selected_1.png")

            # Click Q2
            print("Selecting Q2...")
            page.click("label:has(input[name='q2'][value='4'])")

            # Check for pulse effect on Next button
            page.screenshot(path="/home/jules/verification/survey_ux_auto_advance_hint.png")

            print("Verification complete.")

        else:
            print(f"Failed to load survey page. Current URL: {page.url}")
            page.screenshot(path="/home/jules/verification/survey_failed.png")

        browser.close()

if __name__ == "__main__":
    run()
