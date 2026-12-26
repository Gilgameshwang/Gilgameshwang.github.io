#!/bin/sh
# Rebuilds the Chinese headline font from the characters the site actually uses.
# Run it after adding a Chinese title with new characters. Needs Python with fonttools and brotli, and
#   noto-serif-sc-chinese-simplified-600-normal.woff2   from the npm package @fontsource/noto-serif-sc (OFL-1.1)
# usage: sh scripts/subset-cjk.sh path/to/noto-serif-sc-chinese-simplified-600-normal.woff2
set -e
cd "$(dirname "$0")/.."
python3 - "$1" <<'PY'
import glob, re, subprocess, sys
src = "".join(open(f, encoding="utf8").read() for f in [*glob.glob("data/*.js"), *glob.glob("js/*.js"), "app.js", "index.html", "resume.html"])
chars = "".join(sorted(set(re.findall(r"[\u4e00-\u9fff\u3001-\u3011\uff01-\uff1f×·]", src))))
subprocess.run([sys.executable, "-m", "fontTools.subset", sys.argv[1], "--text=" + chars, "--flavor=woff2", "--layout-features=*",
                "--output-file=assets/fonts/noto-serif-sc/noto-serif-sc-headline-600.woff2"], check=True)
print(len(chars), "characters")
PY
