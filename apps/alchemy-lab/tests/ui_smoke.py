#!/usr/bin/env python3
"""Headless browser smoke test without requiring localhost or file navigation."""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "preview"
PREVIEW.mkdir(exist_ok=True)


def assembled_source() -> tuple[str, str, list[str]]:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<link rel="stylesheet" href="styles.css">', "", html)
    html = re.sub(r'\s*<script src="(?:chemistry-data|lot-generator|ingredient-model|simulation|storage-model|save-model|offline-simulation|app|campaign-ui)\.js"></script>', "", html)
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    scripts = [
        (ROOT / name).read_text(encoding="utf-8")
        for name in ("chemistry-data.js", "lot-generator.js", "ingredient-model.js", "simulation.js", "storage-model.js", "save-model.js", "offline-simulation.js", "app.js", "campaign-ui.js")
    ]
    return html, css, scripts


def browser_executable() -> str | None:
    configured = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE")
    candidates = [
        Path(configured) if configured else None,
        Path("/usr/bin/chromium"),
        Path("/usr/bin/chromium-browser"),
        Path("C:/Program Files/Google/Chrome/Application/chrome.exe"),
        Path("C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"),
        Path("C:/Program Files/Microsoft/Edge/Application/msedge.exe"),
        Path("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"),
    ]
    return str(next((path for path in candidates if path and path.exists()), "")) or None


def main() -> int:
    html, css, scripts = assembled_source()
    console_errors: list[str] = []
    page_errors: list[str] = []
    report: dict[str, object] = {}

    with sync_playwright() as playwright:
        executable = browser_executable()
        launch_options = {
            "headless": True,
            "args": ["--no-sandbox", "--disable-dev-shm-usage"],
        }
        if executable:
            launch_options["executable_path"] = executable
        browser = playwright.chromium.launch(
            **launch_options,
        )
        page = browser.new_page(viewport={"width": 1600, "height": 1050})
        page.set_default_timeout(8000)
        page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.set_content(html, wait_until="domcontentloaded")
        page.add_style_tag(content=css)
        for script in scripts:
            page.add_script_tag(content=script)
        page.wait_for_timeout(250)

        report["initial"] = page.evaluate("""() => ({
          ready: !!window.AlchemyLabV2App?.engine,
          campaign_ready: !!window.AlchemyCampaignUI?.state,
          protocol: document.querySelector('#protocol-name')?.innerText,
          presets: document.querySelectorAll('#protocol-select option').length,
          compounds: document.querySelectorAll('#compound-select option').length,
          audit: document.querySelector('#audit-badge')?.innerText,
          overflow: document.body.scrollWidth - window.innerWidth
        })""")
        page.screenshot(path=str(PREVIEW / "initial.png"), full_page=True)

        before = page.locator("#sim-time").inner_text()
        page.click('[data-step="10"]')
        after = page.locator("#sim-time").inner_text()
        report["manual_step"] = {"before": before, "after": after}

        page.select_option("#protocol-select", "blank_lab")
        page.select_option("#solvent-product", "weak_grain_spirit")
        page.fill("#solvent-volume", "25")
        page.click("#add-solvent")
        page.select_option("#compound-select", "veiloside")
        page.fill("#compound-amount", "2")
        page.click("#add-compound")
        report["manual_inputs"] = page.evaluate("""() => ({
          water: window.AlchemyLabV2App.engine.vessels.main.solvents.water,
          ethanol: window.AlchemyLabV2App.engine.vessels.main.solvents.ethanol,
          veiloside: window.AlchemyLabV2App.engine.vessels.main.compounds.veiloside?.polar || 0
        })""")

        page.select_option("#protocol-select", "aetherveil_interface")
        page.click('[data-step="60"]')
        page.click('[data-step="60"]')
        page.click('[data-tab="reactions"]')
        report["interface"] = {
            "protocol": page.locator("#protocol-name").inner_text(),
            "active": page.locator("#active-count").inner_text(),
            "emulsion": page.locator("#live-emulsion").inner_text(),
            "has_active_card": page.locator("#inspector-content .reaction-card.active").count() > 0,
        }
        page.screenshot(path=str(PREVIEW / "aetherveil-reactions.png"), full_page=True)
        page.click("#settle-button")
        page.locator("details.control-group").nth(4).evaluate("element => { element.open = true; }")
        for _ in range(3):
            page.click('[data-step="60"]')
        page.select_option("#separation-target", "receiver_a")
        page.click("#transfer-oil")
        report["funnel"] = page.evaluate("""() => ({
          receiver_oil: window.AlchemyLabV2App.engine.vessels.receiver_a.solvents.carrier_oil,
          receiver_aetherveil: window.AlchemyLabV2App.engine.vessels.receiver_a.compounds.aetherveil?.oil || 0,
          audit: window.AlchemyLabV2App.engine.audit().healthy
        })""")

        page.select_option("#protocol-select", "dreamglass_crystallization")
        for _ in range(3):
            page.click('[data-step="60"]')
        page.click('[data-tab="solids"]')
        solid_before = page.locator("#inspector-content").inner_text()
        page.screenshot(path=str(PREVIEW / "dreamglass-solids.png"), full_page=True)
        filter_enabled = page.locator("#filter-button").is_enabled()
        if filter_enabled:
            page.click("#filter-button")
        page.click('[data-tab="solids"]')
        solid_after = page.locator("#inspector-content").inner_text()
        filter_cake_eu = page.evaluate("window.AlchemyLabV2App.engine.vessels.main.compounds.dreamglass?.filterCake || 0")
        report["crystals"] = {
            "filter_enabled": filter_enabled,
            "had_dreamglass": "Dreamglass" in solid_before,
            "has_filter_cake_after": "Filter cake" in solid_after,
            "filter_cake_eu": filter_cake_eu,
        }

        page.select_option("#protocol-select", "aetherol_distillation")
        for _ in range(3):
            page.click('[data-step="60"]')
        page.click('[data-vessel="receiver_a"]')
        receiver_volume = page.locator("#tab-a-volume").inner_text()
        page.click('[data-tab="compounds"]')
        receiver_compounds = page.locator("#inspector-content").inner_text()
        report["distillation"] = {
            "receiver_volume": receiver_volume,
            "captured_aetherol": "Aetherol" in receiver_compounds,
        }

        page.select_option("#protocol-select", "blank_lab")
        page.select_option("#ingredient-season", "wet")
        page.fill("#ingredient-seed", "482913")
        page.click("#generate-lot")
        lot_report = page.evaluate("""() => ({
          lot_id: window.AlchemyCampaignUI.state.currentLot?.lot_id,
          traits: window.AlchemyCampaignUI.state.currentLot?.visible_traits.length,
          developer_details_closed: !document.querySelector('#lot-result details')?.open,
          visible_text: document.querySelector('#lot-result')?.innerText
        })""")
        page.click("#crush-portion")
        page.click("#add-portion")
        page.select_option("#solvent-product", "clean_water")
        page.fill("#solvent-volume", "20")
        page.click("#add-solvent")
        prepared_report = page.evaluate("""() => ({
          preparation: window.AlchemyLabV2App.engine.vessels.main.ingredientSources[0]?.preparationForm,
          source_count: window.AlchemyLabV2App.engine.vessels.main.ingredientSources.length,
          audit: window.AlchemyLabV2App.engine.audit().healthy
        })""")
        page.fill("#bottle-label", "Moonflower trial 482913")
        page.click("#bottle-vessel")
        bottled_report = page.evaluate("""() => ({
          filled: Object.values(window.AlchemyCampaignUI.state.storage.containers).filter((container) => container.state === 'filled').length,
          vessel_matter: window.AlchemyLabV2App.engine.vesselMatterAmount(window.AlchemyLabV2App.engine.vessels.main),
          label: Object.values(window.AlchemyCampaignUI.state.storage.containers).find((container) => container.state === 'filled')?.label?.name
        })""")
        page.fill("#sample-volume", "2")
        page.select_option("#sample-mode", "clear")
        page.click("#take-sample")
        sample_report = page.evaluate("""() => ({
          filled: Object.values(window.AlchemyCampaignUI.state.storage.containers).filter((container) => container.state === 'filled').length,
          total_volume: Object.values(window.AlchemyCampaignUI.state.storage.containers)
            .filter((container) => container.state === 'filled')
            .reduce((sum, container) => sum + window.AlchemyStorageModel.mixtureLiquidVolumeMl(container.mixtureState), 0)
        })""")
        page.click("#save-campaign")
        save_status = page.locator("#campaign-status").inner_text()
        page.fill("#offline-seconds", "120")
        page.click("#advance-storage")
        summary_report = page.evaluate("""() => ({
          applied: window.AlchemyCampaignUI.state.lastSummary?.appliedSeconds,
          advanced: window.AlchemyCampaignUI.state.lastSummary?.advancedContainerCount,
          text: document.querySelector('#return-summary')?.innerText.toLowerCase()
        })""")
        page.screenshot(path=str(PREVIEW / "campaign-storage.png"), full_page=True)
        page.locator("[data-container-load]:not([disabled])").first.click()
        restored_report = page.evaluate("""() => ({
          vessel_matter: window.AlchemyLabV2App.engine.vesselMatterAmount(window.AlchemyLabV2App.engine.vessels.main),
          clean: Object.values(window.AlchemyCampaignUI.state.storage.containers).filter((container) => container.state === 'clean').length,
          audit: window.AlchemyLabV2App.engine.audit().healthy
        })""")
        report["campaign"] = {
            "lot": lot_report,
            "prepared": prepared_report,
            "bottled": bottled_report,
            "sample": sample_report,
            "save_status": save_status,
            "summary": summary_report,
            "restored": restored_report,
        }

        with page.expect_download() as download_info:
            page.click("#export-button")
        download = download_info.value
        export_path = PREVIEW / "smoke-export.json"
        download.save_as(str(export_path))
        exported = json.loads(export_path.read_text(encoding="utf-8"))
        report["export"] = {
            "filename": download.suggested_filename,
            "has_ledger": "ledger" in exported,
            "has_vessels": "vessels" in exported,
        }
        export_path.unlink(missing_ok=True)
        standalone_errors: list[str] = []
        standalone_page = browser.new_page(viewport={"width": 1400, "height": 900})
        standalone_page.set_default_timeout(8000)
        standalone_page.on("pageerror", lambda error: standalone_errors.append(str(error)))
        standalone_page.set_content((ROOT / "alchemy-lab-v2-standalone.html").read_text(encoding="utf-8"), wait_until="domcontentloaded")
        standalone_page.wait_for_timeout(150)
        report["standalone"] = {
            "ready": standalone_page.evaluate("!!window.AlchemyLabV2App?.engine"),
            "campaign_ready": standalone_page.evaluate("!!window.AlchemyCampaignUI?.state"),
            "protocol": standalone_page.locator("#protocol-name").inner_text(),
            "errors": standalone_errors,
        }
        browser.close()

    checks = [
        report["initial"]["ready"],
        report["initial"]["campaign_ready"],
        report["initial"]["presets"] == 10,
        report["initial"]["compounds"] == 40,
        report["initial"]["audit"] == "Matter balanced",
        report["initial"]["overflow"] <= 1,
        report["manual_step"]["before"] != report["manual_step"]["after"],
        abs(report["manual_inputs"]["water"] - 15) < 1e-8,
        abs(report["manual_inputs"]["ethanol"] - 10) < 1e-8,
        abs(report["manual_inputs"]["veiloside"] - 2) < 1e-8,
        report["interface"]["active"] != "0",
        report["interface"]["emulsion"] == "92%",
        report["interface"]["has_active_card"],
        report["funnel"]["receiver_oil"] > 20,
        report["funnel"]["receiver_aetherveil"] > 1,
        report["funnel"]["audit"],
        report["crystals"]["filter_enabled"],
        report["crystals"]["had_dreamglass"],
        report["crystals"]["filter_cake_eu"] > 3,
        report["distillation"]["captured_aetherol"],
        report["campaign"]["lot"]["lot_id"] == "lot_moonflower_6853069946117337",
        report["campaign"]["lot"]["traits"] == 5,
        report["campaign"]["lot"]["developer_details_closed"],
        report["campaign"]["prepared"]["preparation"] == "crushed",
        report["campaign"]["prepared"]["source_count"] == 1,
        report["campaign"]["prepared"]["audit"],
        report["campaign"]["bottled"]["filled"] == 1,
        report["campaign"]["bottled"]["vessel_matter"] < 1e-8,
        report["campaign"]["bottled"]["label"] == "Moonflower trial 482913",
        report["campaign"]["sample"]["filled"] == 2,
        abs(report["campaign"]["sample"]["total_volume"] - 20) < 1e-8,
        "saved locally" in report["campaign"]["save_status"].lower(),
        report["campaign"]["summary"]["applied"] == 120,
        report["campaign"]["summary"]["advanced"] == 2,
        not any(hidden in report["campaign"]["summary"]["text"] for hidden in ("somnine", "veiloside", "lunal_salt")),
        report["campaign"]["restored"]["vessel_matter"] > 0,
        report["campaign"]["restored"]["clean"] == 4,
        report["campaign"]["restored"]["audit"],
        report["export"]["has_ledger"],
        report["export"]["has_vessels"],
        report["standalone"]["ready"],
        report["standalone"]["campaign_ready"],
        not report["standalone"]["errors"],
        not console_errors,
        not page_errors,
    ]
    report["console_errors"] = console_errors
    report["page_errors"] = page_errors
    report["passed"] = all(checks)
    print(json.dumps(report, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
