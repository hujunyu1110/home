/* 首页：搜索框 + 4 个 tab 的快捷链接（纯原生 JS，无框架依赖） */
(function () {
    'use strict'

    // 各 tab 的链接列宽类（沿用原 Bootstrap 栅格类名）
    const PAGE_LINK_CLASS = {
        home: 'col-sm-4 col-md-3 firstFlow',
        congya: 'col-sm-4 col-md-3 firstFlow',
        ssr: 'col-sm-4 col-md-2 firstFlow',
        work: 'col-sm-4 col-md-2 firstFlow_1',
    }

    // 已加载的页面数据缓存，避免切 tab 时重复请求
    const pageCache = {}
    // 正在加载中的页面请求，避免同一页并发重复请求
    const pagePending = {}
    let currentPage = ''

    const linkList = document.getElementById('linklist')
    const searchInput = document.getElementById('Oinput')
    const searchButton = document.getElementById('search')

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        })[char])
    }

    function renderLinks(rows) {
        const itemClass = PAGE_LINK_CLASS[currentPage] || PAGE_LINK_CLASS.home
        linkList.innerHTML = rows.map(site => [
            '<div class="' + itemClass + '">',
            '<div class="divhei" style="padding-left: 2px;padding-right: 4px;padding-top: 2px;padding-bottom: 2px;">',
            '<div class="firstFlowFirstColm mouseOn" data-url="' + escapeHtml(site.url) + '">',
            '<i style="font-style: normal; font-weight:lighter; transform: scale(1.2); padding-right: 4px;' +
            escapeHtml(site.icon_color) + '">' + escapeHtml(site.icon_class) + '</i>',
            '<p style="padding-left: 4px;" class="btntitle">' + escapeHtml(site.name_txt) + '</p>',
            '</div>',
            '</div>',
            '</div>',
        ].join('')).join('')
    }

    // 加载并缓存某页 CSV；同一页的并发请求只发一次
    function loadPage(page) {
        if (pageCache[page]) return Promise.resolve(pageCache[page])
        if (!pagePending[page]) {
            pagePending[page] = fetch('./data/' + page + '.csv')
                .then(function (res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status)
                    return res.text()
                })
                .then(function (text) {
                    // 失败重试时才重新请求，成功后保留 pending 命中缓存
                    const data = window.CsvUtil.parseCsvToJson(text)
                    pageCache[page] = data
                    return data
                }, function (err) {
                    delete pagePending[page]
                    throw err
                })
        }
        return pagePending[page]
    }

    // 载入某页并渲染；快速连续切 tab 时忽略已不是当前页的晚到结果
    function createData(page) {
        currentPage = page
        loadPage(page).then(function (data) {
            if (currentPage === page) renderLinks(data)
        }, function (err) {
            console.error('加载链接数据失败：' + page, err)
            if (currentPage === page) renderLinks([])
        })
    }

    function changePages(pageName) {
        if (!PAGE_LINK_CLASS[pageName]) return
        createData(pageName)
    }

    function openPage(url) {
        window.open(url, '_blank')
    }

    function witchSearch() {
        const keyword = (searchInput.value || '').trim()
        if (!keyword) return
        window.open('https://www.bing.com/search?q=' + encodeURIComponent(keyword), '_blank')
        searchInput.value = ''
    }

    // 空闲时预取其它 tab（不改变当前显示）
    function prefetchPages(pages) {
        // Work tab 的中文字体子集也等首屏 load 之后再取，不和首屏资源抢带宽
        if (!document.querySelector('link[data-prefetch="cn-font"]')) {
            const font = document.createElement('link')
            font.rel = 'prefetch'
            font.as = 'font'
            font.type = 'font/woff2'
            font.crossOrigin = 'anonymous'
            font.href = './fonts/MapleMono-NF-CN-Regular-subset.woff2'
            font.setAttribute('data-prefetch', 'cn-font')
            document.head.appendChild(font)
        }
        pages.forEach(function (page) {
            if (page === currentPage || pageCache[page] || pagePending[page]) return
            loadPage(page).catch(function () {})
        })
    }

    // 事件绑定
    linkList.addEventListener('click', function (event) {
        const item = event.target.closest('[data-url]')
        if (item && linkList.contains(item)) openPage(item.getAttribute('data-url'))
    })

    searchButton.addEventListener('click', witchSearch)
    searchInput.addEventListener('keyup', function (event) {
        if (event.key === 'Enter' || event.keyCode === 13) witchSearch()
    })

    document.querySelectorAll('.bottom i[data-page]').forEach(function (tab) {
        tab.addEventListener('click', function () {
            changePages(tab.getAttribute('data-page'))
        })
    })

    // 首屏 load 完成后再利用空闲时间预取其它 tab，避免和首屏资源抢带宽
    const prefetch = function () { prefetchPages(['congya', 'ssr', 'work']) }
    const schedulePrefetch = function () {
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(prefetch, { timeout: 3000 })
        } else {
            setTimeout(prefetch, 1500)
        }
    }

    createData(document.title)

    if (document.readyState === 'complete') {
        schedulePrefetch()
    } else {
        window.addEventListener('load', schedulePrefetch, { once: true })
    }
})()
