#!/usr/bin/env python3
"""Manually refresh the two hero-only fonts; never called by the site build.

Requires Node.js and fonttools[woff] (tested with FontTools 4.69.1, Brotli 1.2.1).
Run with --check to verify the tracked font cmaps and license without downloading.
"""

import argparse
import hashlib
import io
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
import unicodedata
from urllib.request import urlopen

from fontTools import subset
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "src" / "assets"
COMMIT = "9b0f1436e455d902de067a2501422e5dc71ad16b"  # Serif2.003
UPSTREAM = f"https://raw.githubusercontent.com/notofonts/noto-cjk/{COMMIT}/Serif/"
LICENSE_SHA = "6a73f9541c2de74158c0e7cf6b0a58ef774f5a780bf191f2d7ec9cc53efe2bf2"
SOURCES = {
    "SC": ("OTF/SimplifiedChinese/NotoSerifCJKsc-SemiBold.otf", "d627b53dbcde61e07de1498d2623a8b287f78585ffbc90cc0618d0caaa2ed6b0"),
    "TC": ("OTF/TraditionalChinese/NotoSerifCJKtc-SemiBold.otf", "422e868b6a983caa3a661f6580295fbaf00f26694087e86810fa58577e9be27a"),
}


class HeroTitle(HTMLParser):
    in_title = False
    text = ""

    def handle_starttag(self, tag, attrs):
        if tag == "h1" and dict(attrs).get("id") == "ultr-title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.text += data


def hero_characters():
    rendered = subprocess.check_output(
        ["node", "--input-type=module", "-e", """
            import { brands, context } from './src/layout.mjs';
            import { home } from './src/ccultr.mjs';
            const html = {};
            for (const [region, locale] of [['SC', 'zh-Hans'], ['TC', 'zh-Hant']]) {
                html[region] = ['preview', 'sluice'].map(catalog => {
                    const ctx = context({ brand: brands.ccultr, locale, base: '/', assets: '/assets/', route: 'home', live: false });
                    return home({ ...ctx, catalog });
                });
            }
            process.stdout.write(JSON.stringify(html));
        """], cwd=ROOT, text=True, encoding="utf-8",
    )
    for region, views in json.loads(rendered).items():
        characters = set()
        for markup in views:
            title = HeroTitle()
            title.feed(markup)
            han = {c for c in title.text if unicodedata.name(c, "").startswith("CJK UNIFIED IDEOGRAPH")}
            if not han:
                raise ValueError(f"Missing Chinese hero text for {region}")
            characters.update(han)
        yield region, "".join(sorted(characters))


def verified(payload, checksum, name):
    if hashlib.sha256(payload).hexdigest() != checksum:
        raise ValueError(f"Unexpected SHA-256 for {name}")
    return payload


def upstream(path, checksum, source_dir):
    if source_dir:
        payload = (source_dir / Path(path).name).read_bytes()
    else:
        with urlopen(UPSTREAM + path, timeout=30) as response:
            payload = response.read()
    return verified(payload, checksum, path)


def names(region):
    return f"CCUltr Display {region}", f"CCUltrDisplay{region}-SemiBold"


def render_font(source, region, characters):
    font = TTFont(io.BytesIO(source), recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14, 16, 17]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=characters)
    subsetter.subset(font)

    family, postscript = names(region)
    rename = {1: family, 3: f"1.0;CCULTR;{postscript}", 4: f"{family} SemiBold",
              6: postscript, 16: family, 17: "SemiBold"}
    for record in font["name"].names:
        if record.nameID in rename:
            record.string = rename[record.nameID].encode(record.getEncoding())
    cff = font["CFF "].cff
    cff.topDictIndex[0].FamilyName = family
    cff.topDictIndex[0].FullName = f"{family} SemiBold"
    cff.fontNames[0] = postscript
    font.flavor = "woff2"
    stream = io.BytesIO()
    font.save(stream)
    return stream.getvalue()


def check_font(payload, region, characters):
    font = TTFont(io.BytesIO(payload))
    family, postscript = names(region)
    if (font.flavor != "woff2" or set(font.getBestCmap()) != set(map(ord, characters))
            or font["OS/2"].usWeightClass != 600
            or font["name"].getDebugName(1) != family
            or font["name"].getDebugName(6) != postscript
            or "2017-2024 Adobe" not in (font["name"].getDebugName(0) or "")):
        raise ValueError(f"Unexpected {region} WOFF2 coverage or metadata")


def check_unicode_range(stylesheet, filename, expected):
    faces = re.findall(r"@font-face\s*\{([^{}]+)\}", stylesheet, re.I)
    matching = [face for face in faces if filename in face]
    value = re.search(r"unicode-range\s*:\s*([^;]+)", matching[0], re.I) if len(matching) == 1 else None
    if not value or {item.strip().upper() for item in value[1].split(",")} != set(expected.split(",")):
        raise ValueError(f"Expected CSS unicode-range for {filename}: {expected}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="check tracked assets, no downloads")
    mode.add_argument("--source-dir", type=Path, help="use cached, hash-checked upstream files (original names)")
    args = parser.parse_args()
    license_path = ASSETS / "ccultr-fonts-OFL.txt"
    if args.check:
        verified(license_path.read_bytes(), LICENSE_SHA, license_path.name)
        stylesheet = (ASSETS / "ccultr.css").read_text(encoding="utf-8")
    outputs = {}
    for region, characters in hero_characters():
        path = ASSETS / f"ccultr-display-{region.lower()}.woff2"
        if args.check:
            payload = path.read_bytes()
        else:
            source, checksum = SOURCES[region]
            payload = render_font(upstream(source, checksum, args.source_dir), region, characters)
            outputs[path] = payload
        check_font(payload, region, characters)
        unicode_range = ",".join(f"U+{ord(c):X}" for c in characters)
        if args.check:
            check_unicode_range(stylesheet, path.name, unicode_range)
        print(f"{path.name}: {len(payload):,} bytes; {characters}; {unicode_range}")
    if not args.check:
        outputs[license_path] = upstream("LICENSE", LICENSE_SHA, args.source_dir)
        for path, payload in outputs.items():
            path.write_bytes(payload)


if __name__ == "__main__":
    main()
