from playwright.sync_api import sync_playwright

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Go to login
        print("Navigating to login...")
        page.goto("http://localhost:5000/login")

        # Login
        print("Filling login form...")
        # Check if selectors exist
        if not page.is_visible("input[name='username']"):
             print("Username input not found!")
             # Maybe take a screenshot of login page
             page.screenshot(path="/home/jules/verification/login_failed.png")
             browser.close()
             return

        page.fill("input[name='username']", "asep")
        page.fill("input[name='password']", "SupervisorPass1!")
        page.click("button[type='submit']")

        # Wait for redirect
        print("Waiting for dashboard...")
        try:
            page.wait_for_url("**/dashboard/supervisor", timeout=5000)
        except Exception as e:
            print(f"Failed to reach dashboard: {e}")
            page.screenshot(path="/home/jules/verification/dashboard_failed.png")
            browser.close()
            return

        print("Dashboard loaded. Taking screenshot...")
        # Take screenshot
        page.screenshot(path="/home/jules/verification/supervisor_dashboard.png", full_page=True)

        browser.close()

if __name__ == "__main__":
    run()
