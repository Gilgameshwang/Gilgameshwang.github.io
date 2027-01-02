"""Rebuild assets/fonts/noto-sans-sc from the characters this site uses.

    pip install fonttools brotli
    python3 scripts/subset-cjk.py NotoSansSC-VF.ttf                                the variable font, or
    python3 scripts/subset-cjk.py NotoSansSC-Regular.ttf NotoSansSC-SemiBold.ttf   one file per weight

Run it after adding Chinese text. It also writes characters.txt, and `node scripts/portfolio.mjs --check` fails when
the site uses a character that is not in there. A visitor would see such a character in the system face. The source is Noto Sans SC (SIL Open Font License 1.1).
"""
import pathlib, sys, tempfile
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = pathlib.Path(__file__).resolve().parent.parent
files = ["index.html", "resume.html", "app.js", "fold.js", "benches.js", "benches-media.js", "resume.js", "shader-window/easel.js", "shader-window/engine.js", "shader-window/glsl.js", "shader-window/scene.js",
         "data/profile.js", "data/samples.js", "data/survey.js", "data/slots.js", "style.css", "bench.css", "resume.css", "covers.js"]
used = {c for f in files for c in (root / f).read_text("utf8") if 0x2E80 <= ord(c) <= 0x9FFF or 0xFF00 <= ord(c) <= 0xFFEF}
out = root / "assets/fonts/noto-sans-sc"
out.mkdir(parents=True, exist_ok=True)
if len(sys.argv) < 2:
    sys.exit(__doc__)
sources = (sys.argv[1:3] * 2)[:2]
work = tempfile.TemporaryDirectory()
for weight, src in zip((400, 600), sources):
    font = TTFont(src)
    if "fvar" in font:  # cut the variable font down to the characters first, then pin it to one weight
        part, src = f"{work.name}/part.ttf", f"{work.name}/{weight}.ttf"
        subset.main([sources[0], "--text=" + "".join(sorted(used)), "--layout-features=kern,palt,halt,locl", "--no-hinting", f"--output-file={part}"])
        instancer.instantiateVariableFont(TTFont(part), {"wght": weight}).save(src)
    target = out / f"noto-sans-sc-site-{weight}.woff2"
    subset.main([src, "--text=" + "".join(sorted(used)), "--flavor=woff2", "--layout-features=kern,palt,halt,locl", "--no-hinting", "--desubroutinize", f"--output-file={target}"])
    print(target.relative_to(root), len(used), "characters,", target.stat().st_size // 1024, "KB")
(out / "characters.txt").write_text("".join(sorted(used)), "utf8")
