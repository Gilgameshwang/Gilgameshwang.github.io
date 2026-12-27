"""Rebuild assets/fonts/noto-sans-sc from the characters this site uses.

    pip install fonttools brotli
    python3 scripts/subset-cjk.py NotoSansSC-Regular.ttf NotoSansSC-SemiBold.ttf

Run it after adding Chinese text. A character that is missing falls back to the system face, so forgetting to run
it is untidy, not broken. The two source files are Noto Sans SC (SIL Open Font License 1.1).
"""
import pathlib, sys
from fontTools import subset

root = pathlib.Path(__file__).resolve().parent.parent
files = ["index.html", "resume.html", "app.js", "benches.js", "field.js", "take.js", "loupe.js", "walls.js", "folds.js", "shader-window/card.js", "shader-window/scene.js", "data/profile.js", "data/samples.js"]
used = {c for f in files for c in (root / f).read_text("utf8") if 0x2E80 <= ord(c) <= 0x9FFF or 0xFF00 <= ord(c) <= 0xFFEF}
out = root / "assets/fonts/noto-sans-sc"
out.mkdir(parents=True, exist_ok=True)
for weight, src in zip((400, 600), sys.argv[1:3]):
    target = out / f"noto-sans-sc-site-{weight}.woff2"
    subset.main([src, "--text=" + "".join(sorted(used)), "--flavor=woff2", "--layout-features=kern,palt,halt,locl", "--no-hinting", "--desubroutinize", f"--output-file={target}"])
    print(target.relative_to(root), len(used), "characters,", target.stat().st_size // 1024, "KB")
