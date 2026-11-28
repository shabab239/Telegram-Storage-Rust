"""Builds every Telegram Storage brand image from assets/brand/logo.svg.

Run from the repository root with a Python that has Playwright and Pillow:
    python assets/brand/build_brand.py

Outputs:
    app/public/logo.svg                      in-app logo
    app/src-tauri/icons/*                    desktop, Windows Store and iOS icons (via `tauri icon`)
    app/src-tauri/icons/logo.png, logo.ico   small tray/window icons
    app/android-overrides/.../tv_banner.png  Android TV launcher banner (320x180)
    app/src-tauri/gen/android/.../mipmap-*   Android launcher icons, when the Android project exists
"""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / "assets" / "brand"
APP = ROOT / "app"
ICONS = APP / "src-tauri" / "icons"
TV_BANNER = APP / "android-overrides" / "app" / "src" / "main" / "res" / "drawable-xhdpi" / "tv_banner.png"

ACCENT = "#5e6ad2"
CANVAS = "#0f0f11"

BANNER_HTML = """<!doctype html><html><body style="margin:0">
<div style="width:320px;height:180px;background:{canvas};display:flex;align-items:center;
justify-content:center;gap:14px;font-family:'Segoe UI',Inter,Roboto,Arial,sans-serif">
<img src="data:image/svg+xml;base64,{logo}" style="width:56px;height:56px">
<div style="color:#ededef;font-size:21px;font-weight:600;letter-spacing:-0.2px;line-height:1.15">
Telegram<br>Storage</div></div></body></html>"""


def render(page, html: str, width: int, height: int, out: Path, transparent: bool) -> None:
    page.set_viewport_size({"width": width, "height": height})
    page.set_content(html)
    page.screenshot(path=str(out), omit_background=transparent,
                    clip={"x": 0, "y": 0, "width": width, "height": height})


def main() -> int:
    import base64

    svg = (BRAND / "logo.svg").read_text(encoding="utf-8")
    logo_b64 = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    shutil.copyfile(BRAND / "logo.svg", APP / "public" / "logo.svg")

    with tempfile.TemporaryDirectory() as tmp_name:
        tmp = Path(tmp_name)
        master = tmp / "icon-1024.png"
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch()
            except Exception:
                browser = p.chromium.launch(channel="msedge")
            page = browser.new_page()
            img = f'<html><body style="margin:0"><img src="data:image/svg+xml;base64,{logo_b64}" style="width:1024px;height:1024px;display:block"></body></html>'
            render(page, img, 1024, 1024, master, transparent=True)
            render(page, BANNER_HTML.format(canvas=CANVAS, logo=logo_b64), 320, 180, tmp / "tv_banner.png", transparent=False)
            browser.close()

        generated = tmp / "tauri-icons"
        npx = "npx.cmd" if sys.platform == "win32" else "npx"
        subprocess.run([npx, "tauri", "icon", str(master), "-o", str(generated)], cwd=APP, check=True)

        # Copy only the files the app already ships, so no new platform folders appear.
        for existing in ICONS.rglob("*"):
            if existing.is_file():
                candidate = generated / existing.relative_to(ICONS)
                if candidate.exists():
                    shutil.copyfile(candidate, existing)

        small = Image.open(master).convert("RGBA")
        small.resize((64, 64), Image.Resampling.LANCZOS).save(ICONS / "logo.png")
        small.resize((32, 32), Image.Resampling.LANCZOS).save(ICONS / "logo.ico", sizes=[(32, 32)])

        Image.open(tmp / "tv_banner.png").convert("RGB").save(TV_BANNER)

        # Android launcher icons are committed in android-overrides (applied over the
        # generated project), with the accent as the adaptive-icon background.
        if (generated / "android").is_dir():
            overrides_res = APP / "android-overrides" / "app" / "src" / "main" / "res"
            for folder in (generated / "android").iterdir():
                if folder.is_dir() and folder.name.startswith("mipmap"):
                    shutil.copytree(folder, overrides_res / folder.name, dirs_exist_ok=True)
            (overrides_res / "values" / "ic_launcher_background.xml").write_text(
                '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
                f'  <color name="ic_launcher_background">{ACCENT.upper()}</color>\n</resources>\n',
                encoding="utf-8",
            )

    print("Brand images rebuilt.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
