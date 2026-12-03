import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FILES = ["dir-1.html", "dir-2.html", "dir-3.html"]
VIEWPORTS = [(1440, 900), (375, 812)]

results = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME, headless=True)
    for name in FILES:
        for width, height in VIEWPORTS:
            page = browser.new_page(viewport={"width": width, "height": height})
            errors = []
            page.on("console", lambda msg: errors.append(f"console:{msg.type}:{msg.text}") if msg.type == "error" else None)
            page.on("pageerror", lambda exc: errors.append(f"pageerror:{exc}"))
            page.goto((ROOT / name).as_uri(), wait_until="load")
            overflow = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            svg_count = page.locator("svg").count()
            page.locator("[data-sample]").first.click()
            sample_value = page.locator("#copy-input").input_value()
            page.locator("[data-market]").nth(1).click()
            market_active = page.locator("[data-market]").nth(1).evaluate("el => el.classList.contains('active')")
            page.locator("#inspect-form button[type=submit]").click()
            page.wait_for_timeout(650)
            verdict = page.locator("#verdict").inner_text()
            results.append({
                "file": name,
                "viewport": f"{width}x{height}",
                "horizontalOverflow": overflow,
                "svgCount": svg_count,
                "sampleFilled": bool(sample_value.strip()),
                "marketSwitchWorks": market_active,
                "verdictAfterSubmit": verdict,
                "errors": errors,
            })
            page.close()
    browser.close()

print(json.dumps(results, ensure_ascii=False, indent=2))
failed = [
    item for item in results
    if item["horizontalOverflow"] > 1
    or item["svgCount"] < 1
    or not item["sampleFilled"]
    or not item["marketSwitchWorks"]
    or not item["verdictAfterSubmit"].strip()
    or item["errors"]
]
if failed:
    raise SystemExit(1)
