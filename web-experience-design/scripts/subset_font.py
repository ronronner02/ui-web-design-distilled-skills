#!/usr/bin/env python3
"""把中文字体裁成只含页面实际用字的 woff2，让离线小样也能用有性格的字体。

用法：
  python subset_font.py <字体文件 .ttf/.otf> <页面或目录> [...] --out fonts/display.woff2 [--extra "额外字符"]

会扫描给出的 .html/.js/.json/.md 文件里的所有字符，再加上 ASCII 可见字符、常用中文标点和 --extra。
页面内容由脚本动态生成时，把数据文件也传进来，或用 --extra 补字。需要 fonttools 和 brotli：
  python -m pip install fonttools brotli
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

TEXT_EXT = {".html", ".htm", ".js", ".mjs", ".json", ".md", ".txt", ".css", ".svg"}
BASE = "".join(chr(c) for c in range(0x20, 0x7F)) + "，。、；：？！“”‘’（）《》【】—…·￥¥％"


def collect(paths: list[str]) -> set[str]:
    chars: set[str] = set(BASE)
    for p in paths:
        path = Path(p)
        files = [f for f in path.rglob("*") if f.suffix.lower() in TEXT_EXT] if path.is_dir() else [path]
        for f in files:
            if any(part in {"node_modules", ".git"} for part in f.parts):
                continue
            try:
                chars.update(f.read_text(encoding="utf-8", errors="ignore"))
            except OSError as e:
                print(f"跳过 {f}：{e}", file=sys.stderr)
    return {c for c in chars if c.isprintable() or c == " "}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("font")
    ap.add_argument("sources", nargs="+")
    ap.add_argument("--out", required=True)
    ap.add_argument("--extra", default="")
    a = ap.parse_args()
    try:
        from fontTools import subset
    except ImportError:
        print("缺少 fonttools：python -m pip install fonttools brotli", file=sys.stderr)
        return 1
    chars = collect(a.sources) | set(a.extra)
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    font = subset.load_font(a.font, opts)
    sub = subset.Subsetter(opts)
    sub.populate(text="".join(sorted(chars)))
    sub.subset(font)
    subset.save_font(font, str(out), opts)
    cjk = sum(1 for c in chars if "㐀" <= c <= "鿿")
    print(f"{out}：{out.stat().st_size // 1024} KB，含 {len(chars)} 个字符（中文 {cjk} 个）")
    print("页面文字改动后重新运行；新增的字没有裁进来时会回退到系统字体。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
