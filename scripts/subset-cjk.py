#!/usr/bin/env python3
"""Rebuild the small Chinese display font from the characters the site really uses.

    pip install fonttools brotli
    python3 scripts/subset-cjk.py path/to/NotoSerifSC[wght].ttf

Source font: Noto Serif SC (SIL OFL 1.1), github.com/google/fonts/tree/main/ofl/notoserifsc.
Characters outside the subset fall back to the system serif, so a new project never shows boxes.
"""
import pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = pathlib.Path(__file__).resolve().parent.parent
files = [root / 'index.html', root / 'resume.html', *root.glob('data/*.js'), *root.glob('atelier/**/*.js')]
chars = {c for f in files for c in re.findall(r'[\u2014\u2018-\u201d\u2026\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]', f.read_text('utf8'))}
font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 500})
opt = subset.Options(flavor='woff2', layout_features=['kern', 'palt', 'locl', 'halt'], hinting=False, desubroutinize=True)
sub = subset.Subsetter(opt); sub.populate(text=''.join(sorted(chars))); sub.subset(font)
out = root / 'assets/fonts/noto-serif-sc/noto-serif-sc-subset-500.woff2'
out.parent.mkdir(parents=True, exist_ok=True); font.flavor = 'woff2'; font.save(out)
print(f'{len(chars)} characters, {out.stat().st_size // 1024} KB')
