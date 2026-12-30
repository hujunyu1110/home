#!/usr/bin/env python3
"""重新生成站点用的字体子集，缩小首次加载体积。

用法：
    python3 -m pip install fonttools brotli
    python3 tools/subset_fonts.py

做法：扫描站点 html/css/js/csv 里实际出现（显示或会写入页面）的字符，忽略
注释里的文字，用 pyftsubset 只保留这些字形，输出 fonts/*-subset.woff2。
CSS 优先使用子集字体，完整字体保留为兜底：以后新增了未收录的字符/图标会
自动回退到完整字体，样式不丢，只是那一个字符会多下载一次完整字体。
新增较多链接后重新运行本脚本即可重新瘦身。
"""
import glob
import os
import re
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


def strip_js_comments(text):
    """去掉 JS 的 // 与 /* */ 注释，保留字符串和正则字面量里的内容。"""
    out = []
    i = 0
    n = len(text)
    prev = ""  # 上一个有效 token，用来判断 / 是正则还是除号
    regex_prev = {
        "(", "[", "{", ",", ";", ":", "=", "!", "?", "&", "|",
        "+", "-", "*", "%", "^", "~", "<", ">",
    }
    regex_keywords = {
        "return", "case", "throw", "typeof", "delete", "void", "in", "of",
        "instanceof", "new", "do", "else", "yield", "await",
    }

    while i < n:
        char = text[i]
        if char in "'\"`":
            j = i + 1
            while j < n:
                if text[j] == "\\":
                    j += 2
                    continue
                if text[j] == char:
                    j += 1
                    break
                j += 1
            out.append(text[i:j])
            i = j
            prev = "string"
            continue

        if char == "/" and i + 1 < n:
            if text[i + 1] == "/":
                i = text.find("\n", i + 2)
                if i == -1:
                    i = n
                continue
            if text[i + 1] == "*":
                end = text.find("*/", i + 2)
                i = n if end == -1 else end + 2
                continue
            if prev == "" or prev in regex_prev or prev in regex_keywords:
                j = i + 1
                in_class = False
                while j < n:
                    if text[j] == "\\":
                        j += 2
                        continue
                    if text[j] == "\n":
                        break
                    if text[j] == "[":
                        in_class = True
                    elif text[j] == "]":
                        in_class = False
                    elif text[j] == "/" and not in_class:
                        j += 1
                        break
                    j += 1
                while j < n and (text[j].isalpha() or text[j] == "_"):
                    j += 1
                out.append(text[i:j])
                i = j
                prev = "regex"
                continue

        out.append(char)
        if not char.isspace():
            if char.isalnum() or char in "_$":
                start = i
                j = i + 1
                while j < n and (text[j].isalnum() or text[j] in "_$"):
                    j += 1
                if j > i + 1:
                    out.append(text[i + 1:j])
                prev = text[start:j]
                i = j
                continue
            else:
                prev = char
        i += 1
    return "".join(out)


def strip_css_comments(text):
    """去掉 CSS 的 /* */ 注释。"""
    return re.sub(r"/\*.*?\*/", "", text, flags=re.S)


def strip_html_comments(text):
    """去掉 HTML 注释，以及内联 script/style 里的注释。"""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)

    def strip_embedded(match):
        open_tag, body, close_tag = match.groups()
        if open_tag[:7].lower() == "<script":
            body = strip_js_comments(body)
        else:
            body = strip_css_comments(body)
        return open_tag + body + close_tag

    text = re.sub(r"(<script\b[^>]*>)(.*?)(</script>)", strip_embedded, text, flags=re.S | re.I)
    text = re.sub(r"(<style\b[^>]*>)(.*?)(</style>)", strip_embedded, text, flags=re.S | re.I)
    return text


def strip_comments(text, extension):
    if extension == ".js":
        return strip_js_comments(text)
    if extension == ".css":
        return strip_css_comments(text)
    if extension == ".html":
        return strip_html_comments(text)
    return text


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
            text = strip_comments(f.read(), os.path.splitext(path)[1].lower())
        chars.update(text)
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
