#!/usr/bin/env python3
"""重新生成站点用的字体子集，缩小首次加载体积。

用法：
    python3 -m pip install fonttools brotli
    python3 tools/subset_fonts.py

做法：按页面拆分字符集，忽略源码注释，用 pyftsubset 生成首页拉丁子集（含
首页图标）以及各页面独立的中文字体子集（fonts/*-subset.woff2）。图标直接
使用 MapleMono-NF 自带的 Nerd Font 字形，不单独加载 Symbols 字体。中文字体
按需由 CSS 触发下载：首页首屏只用拉丁子集，切到含中文的 tab 才加载首页中文
子集；银行卡页、汇率页各自加载自己的子集。
完整字体保留为兜底：以后新增了未收录的字符/图标会自动回退到完整字体。
修改链接、卡片备注或页面文案后重新运行本脚本即可更新子集。
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LATIN_FONT = ("MapleMono-NF-Regular_minified.woff2", "MapleMono-NF-Regular-subset.woff2")
CN_SOURCE = "MapleMono-NF-CN-Regular.woff2"

# 首页拉丁文本首屏就要用；四个 tab 的 CSV 里的中文合并进首页中文子集，切 tab 不触发兜底
HOME_FILES = (
    "index.html", "script/main.js", "script/csv.js",
    "data/home.csv", "data/congya.csv", "data/ssr.csv", "data/work.csv",
)
CARD_FILES = ("pages/card.html", "script/card.js", "script/csv.js", "data/card.csv")
MONEY_FILES = ("pages/countMoney.html", "script/money.js")

ASCII_CHARS = {chr(c) for c in range(0x20, 0x7F)}

# 汇率页的币种名来自 mxnzp 接口（不在源码里），按接口当前的 nameDesc 一并收录
EXTRA_CHARS = (
    "美元/人民币 欧元/人民币 100日元/人民币 港币/人民币 英镑/人民币 澳元/人民币 "
    "新西兰元/人民币 新加坡元/人民币 瑞士法郎/人民币 加元/人民币 人民币/不支持 "
    "人民币/林吉特 人民币/俄罗斯卢布 人民币/南非兰特 人民币/韩元 人民币/阿联酋迪拉姆 "
    "人民币/沙特里亚尔 人民币/匈牙利福林 人民币/波兰兹罗提 人民币/丹麦克朗 "
    "人民币/瑞典克朗 人民币/挪威克朗 人民币/土耳其里拉 人民币/墨西哥比索 人民币/泰铢"
)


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


def collect_chars(relative_paths, extra=""):
    chars = set(extra)
    for rel in relative_paths:
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8", errors="ignore") as f:
            chars.update(strip_comments(f.read(), os.path.splitext(rel)[1].lower()))
    return chars - {"\n", "\r", "\t"}


def is_icon_char(char):
    code = ord(char)
    return 0xE000 <= code <= 0xF8FF or 0xF0000 <= code <= 0x10FFFF


def build_jobs():
    home_chars = collect_chars(HOME_FILES)
    card_chars = collect_chars(CARD_FILES) | ASCII_CHARS
    money_chars = collect_chars(MONEY_FILES, EXTRA_CHARS) | ASCII_CHARS

    # 首页拉丁子集放 ASCII 和 MapleMono 自带的图标字形；汉字和中文标点放在首页中文子集里按需加载
    home_latin = {c for c in home_chars if not ('\u4e00' <= c <= '\u9fff')} | ASCII_CHARS
    home_cn = {c for c in home_chars if ord(c) > 127 and not is_icon_char(c)}

    return [
        (LATIN_FONT[0], LATIN_FONT[1], home_latin),
        (CN_SOURCE, "MapleMono-NF-CN-home-subset.woff2", home_cn),
        (CN_SOURCE, "MapleMono-NF-CN-card-subset.woff2", card_chars),
        (CN_SOURCE, "MapleMono-NF-CN-money-subset.woff2", money_chars),
    ]


def main():
    for src, dst, chars in build_jobs():
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as f:
            text_file = f.name
            f.write("".join(sorted(chars)))
        try:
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
                    "--layout-features=kern",
                    "--no-layout-closure",
                    "--output-file=" + dst_path,
                ],
                check=True,
            )
            print(f"{dst}: {os.path.getsize(dst_path) / 1024:.1f} KB")
        finally:
            os.remove(text_file)


if __name__ == "__main__":
    main()
