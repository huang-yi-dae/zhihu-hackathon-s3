import json
from playwright.sync_api import sync_playwright

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
BASE = "http://localhost:3010"
VIEWPORTS = [(1440, 900), (375, 812)]

results = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True)
    for width, height in VIEWPORTS:
        context = browser.new_context(viewport={"width": width, "height": height})
        page = context.new_page()
        errors = []
        page.on("console", lambda msg: errors.append(f"console:{msg.type}:{msg.text}") if msg.type == "error" else None)
        page.on("pageerror", lambda exc: errors.append(f"pageerror:{exc}"))

        page.goto(BASE + "/", wait_until="networkidle")
        home_overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        home_title = page.locator("h1").inner_text()
        flight_rows = page.locator("li").count()

        page.goto(BASE + "/inspect?sample=jp-tiktok-serum", wait_until="networkidle")
        with page.expect_response(lambda response: "/api/inspect" in response.url and response.request.method == "POST"):
            page.locator('button[type="submit"]').click()
        page.locator('text=engine=demo').first.wait_for()
        demo_engine = page.locator('text=engine=demo').count()

        page.locator('button[aria-pressed]').nth(1).click()
        with page.expect_response(lambda response: "/api/inspect" in response.url and response.request.method == "POST"):
            page.locator('button[type="submit"]').click()
        page.wait_for_timeout(500)
        rules_engine = page.locator('text=engine=rules').count()
        inspect_overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")

        page.goto(BASE + "/mine", wait_until="networkidle")
        mine_overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        record_count = page.locator("section").nth(1).locator("li").count()

        results.append({
            "viewport": f"{width}x{height}",
            "homeTitle": home_title,
            "flightRows": flight_rows,
            "homeOverflow": home_overflow,
            "demoEngineVisible": demo_engine > 0,
            "rulesEngineVisible": rules_engine > 0,
            "inspectOverflow": inspect_overflow,
            "mineOverflow": mine_overflow,
            "gateBookRecords": record_count,
            "errors": errors,
        })
        context.close()
    browser.close()

print(json.dumps(results, ensure_ascii=False, indent=2))
failed = [
    item for item in results
    if item["homeOverflow"] > 1
    or item["inspectOverflow"] > 1
    or item["mineOverflow"] > 1
    or item["flightRows"] < 1
    or not item["demoEngineVisible"]
    or not item["rulesEngineVisible"]
    or item["gateBookRecords"] < 1
    or item["errors"]
]
if failed:
    raise SystemExit(1)
