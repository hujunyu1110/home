#!/usr/bin/env python3
"""重新生成首页用的字体子集，缩小首次加载体积。

用法：
    python3 -m pip install fonttools brotli
    python3 tools/subset_fonts.py

做法：扫描站点 html/css/js/csv/py 里出现过的所有字符，用 pyftsubset 只保留
这些字形，输出 fonts/*-subset.woff2。CSS 优先使用子集字体，完整字体保留为
兜底：以后新增了未收录的字符/图标会自动回退到完整字体，样式不丢，只是那一个
字符会多下载一次完整字体。新增较多链接后重新运行本脚本即可重新瘦身。
"""
import glob
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = [
    ("Symbols-2048-em Nerd Font Complete.woff2", "Symbols-2048-em-NerdFont-subset.woff2"),
    ("MapleMono-NF-Regular_minified.woff2", "MapleMono-NF-Regular-subset.woff2"),
    ("MapleMono-NF-CN-Regular.woff2", "MapleMono-NF-CN-Regular-subset.woff2"),
]

# 汇率页的币种名来自 mxnzp 接口（不在源码里），按接口当前的 nameDesc 一并收录
EXTRA_CHARS = (
    "美元/人民币 欧元/人民币 100日元/人民币 港币/人民币 英镑/人民币 澳元/人民币 "
    "新西兰元/人民币 新加坡元/人民币 瑞士法郎/人民币 加元/人民币 人民币/不支持 "
    "人民币/林吉特 人民币/俄罗斯卢布 人民币/南非兰特 人民币/韩元 人民币/阿联酋迪拉姆 "
    "人民币/沙特里亚尔 人民币/匈牙利福林 人民币/波兰兹罗提 人民币/丹麦克朗 "
    "人民币/瑞典克朗 人民币/挪威克朗 人民币/土耳其里拉 人民币/墨西哥比索 人民币/泰铢"
)


SKIP_DIRS = ("node_modules", "dist", ".git", ".idea", ".vscode")


def iter_source_files():
    """只扫描站点源码，忽略依赖目录与构建产物，避免子集被无关字符撑大。"""
    for ext in ("*.html", "*.css", "*.js", "*.csv"):
        for path in glob.glob(os.path.join(ROOT, "**", ext), recursive=True):
            rel = os.path.relpath(path, ROOT)
            if any(part in SKIP_DIRS for part in rel.split(os.sep)):
                continue
            yield path


def main():
    chars = {chr(c) for c in range(0x20, 0x7F)}
    chars.update(EXTRA_CHARS)
    for path in iter_source_files():
        with open(path, encoding="utf-8", errors="ignore") as f:
            chars.update(f.read())
    chars -= {"\n", "\r", "\t"}

    with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as f:
        text_file = f.name
        f.write("".join(sorted(chars)))

    try:
        for src, dst in FONTS:
            src_path = os.path.join(ROOT, "fonts", src)
            dst_path = os.path.join(ROOT, "fonts", dst)
            subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "fontTools.subset",
                    src_path,
                    "--text-file=" + text_file,
                    "--flavor=woff2",
                    "--layout-features=*",
                    "--output-file=" + dst_path,
                ],
                check=True,
            )
            print(f"{dst}: {os.path.getsize(dst_path) / 1024:.1f} KB")
    finally:
        os.remove(text_file)


if __name__ == "__main__":
    main()
