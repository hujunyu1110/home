# Home

个人导航站，提供快捷链接、汇率换算等页面。项目使用原生 HTML、CSS 和 JavaScript，无需构建即可部署。

## 本地运行

在项目根目录启动静态 HTTP 服务，例如使用 Python 3：

```bash
cd ~/src/home
python3 -m http.server 8765 --bind 127.0.0.1
```

浏览器打开 <http://127.0.0.1:8765/>。页面通过 `fetch` 加载 CSV，建议使用 HTTP 服务访问，而不是直接打开 HTML 文件。按 `Ctrl+C` 停止服务。

## 字体子集

首页使用字体子集减少加载体积，新增较多文字或图标后可按需重新生成：

```bash
python3 -m pip install fonttools brotli
python3 tools/subset_fonts.py
```

完整字体保留为回退，新增字符未包含在子集中时仍可显示，但可能触发完整字体下载。

## 部署

将项目文件部署到支持静态文件的 HTTP 服务器，保持目录结构和相对路径不变即可。首页与银行卡、汇率页面使用不同的移动端视口设置，调整布局时请分别检查桌面和手机显示效果。
