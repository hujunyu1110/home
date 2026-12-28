var vm = new Vue({
    el: '.containerMain', data: {
        link_sites: [],
        // 已加载的页面数据缓存，避免切 tab 时重复请求
        pageCache: {},
        // 正在加载中的页面请求，避免同一页并发重复请求
        pagePending: {},
        currentPage: '',
        search_sites: [{
            index: 0,
            search_calss: 'firstFlowFirstColm searchengine',
            icon_class: '󱁴 ',
            icon_color: 'color: #1E90FF;',
            name_txt: ' Baidu ',
            icon: "\f08f3",
        }, {
            index: 1,
            search_calss: 'firstFlowFirstColm searchengine mouseOn engon',
            icon_class: '󰂤 ',
            icon_color: 'color: #20B2AA;',
            name_txt: ' Bing ',
            icon: "\f08f3",
        }, {
            index: 2,
            search_calss: 'firstFlowFirstColm searchengine',
            icon_class: ' ',
            icon_color: 'color: #EEAD0E;',
            name_txt: ' Google ',
            icon: "\f08f3",
        },],
        search_str: '',
        searchImgEx4_class: "col-xs-6 col-sm-4 firstFlowoo searchImgEx4",
        searchImgEx5_class: "col-xs-6 col-sm-5 firstFlowoo searchImgEx5",
        searchImg_class: "col-xs-6 col-sm-1 firstFlowcc searchImg",
        searchExCh_class: "col-xs-5 col-sm-3 firstFlow searchExCh",
        searchCh_class: "col-xs-5 col-sm-5 firstFlow searchCh",
        all_link_class: 'col-sm-4 col-md-3 firstFlow',
    }, created: function () {
        let tittle_str = document.title
        this.methodToTrigger()
        //this.createData('/files/' + tittle_str + '.json')
        this.createData(tittle_str)
    }, mounted: function () {
        // 窗口尺寸变化时重新计算布局
        window.addEventListener('resize', this.onResize)
        // 首屏 load 完成后再利用空闲时间预取其它 tab，避免和首屏资源抢带宽
        const prefetch = () => this.prefetchPages(['congya', 'ssr', 'work'])
        const schedulePrefetch = () => {
            if ('requestIdleCallback' in window) {
                this._idleId = window.requestIdleCallback(prefetch, { timeout: 3000 })
            } else {
                this._prefetchTimer = setTimeout(prefetch, 1500)
            }
        }
        this._onLoadPrefetch = schedulePrefetch
        if (document.readyState === 'complete') {
            schedulePrefetch()
        } else {
            window.addEventListener('load', this._onLoadPrefetch, { once: true })
        }
    }, beforeDestroy: function () {
        window.removeEventListener('resize', this.onResize)
        window.removeEventListener('load', this._onLoadPrefetch)
        clearTimeout(this._resizeTimer)
        clearTimeout(this._prefetchTimer)
        if (this._idleId !== undefined && 'cancelIdleCallback' in window) {
            window.cancelIdleCallback(this._idleId)
        }
    }, methods: {
        // 窗口尺寸变化后重新计算横竖屏布局（100ms 防抖）
        onResize: function () {
            clearTimeout(this._resizeTimer)
            this._resizeTimer = setTimeout(() => this.methodToTrigger(), 100)
        },
        // 打开页面
        openPage: (url) => {
            window.open(url, "_blank");
            //window.open(url, "_self");
        }, changePages: function (pageName) {
            //this.createData('/files/' + pageName + '.json')
            this.createData(pageName)
            // if (pageName === 'home') this.all_link_class = 'col-sm-4 col-md-2 firstFlow'
            if (pageName === 'home') this.all_link_class = 'col-sm-4 col-md-3 firstFlow'
            if (pageName === 'congya') this.all_link_class = 'col-sm-4 col-md-2 firstFlow'
            if (pageName === 'ssr') this.all_link_class = 'col-sm-4 col-md-2 firstFlow'
            if (pageName === 'work') this.all_link_class = 'col-sm-4 col-md-2 firstFlow_1'
        }, getPagesStyle: function () {
            return this.all_link_class
        }, // 搜索判断
        selectSearch: function (index) {
            for (let i = 0; i < this.search_sites.length; i++) {
                if (i === index) {
                    this.search_sites[i].search_calss = 'firstFlowFirstColm searchengine mouseOn engon'
                    continue
                }
                this.search_sites[i].search_calss = 'firstFlowFirstColm searchengine mouseOn'
            }
        }, witchSearch: function () {
            const keyword = (this.search_str || '').trim()
            if (!keyword) return
            const q = encodeURIComponent(keyword)
            let flag = 0
            for (let i = 0; i < this.search_sites.length; i++) {
                if (this.search_sites[i].search_calss.indexOf("engon") !== -1) flag = i
            }
            const engines = [
                "https://www.baidu.com/s?ie=UTF-8&wd=" + q,
                "https://www.bing.com/search?q=" + q,
                "https://www.google.com.hk/search?q=" + q,
            ]
            window.open(engines[flag], "_blank")
            this.search_str = ''
        }, /* 初始化函数 */
        methodToTrigger: function () {
            let he = document.body.clientHeight;
            let wi = document.body.clientWidth;
            if (he < wi) {
                this.searchImgEx4_class = 'col-xs-6 col-sm-4 firstFlowoo searchImgEx4'
                this.searchImgEx5_class = 'col-xs-6 col-sm-5 firstFlowoo searchImgEx5'
                this.searchImg_class = "col-xs-6 col-sm-1 firstFlowcc searchImg"
                this.searchExCh_class = "col-xs-5 col-sm-3 firstFlow searchExCh"
                this.searchCh_class = "col-xs-5 col-sm-5 firstFlow searchCh"
            } else {
                this.searchImgEx4_class = 'col-xs-6 col-sm-3 firstFlowoo searchImgEx4'
                this.searchImgEx5_class = 'col-xs-6 firstFlowoo searchImgEx5'
                this.searchImg_class = "col-xs-6 col-sm-3 firstFlowcc searchImg"
                this.searchExCh_class = "col-xs-5 col-sm-1 firstFlow searchExCh"
                this.searchCh_class = "col-xs-5 col-sm-9 firstFlow searchCh"
            }
        },
        // 初始化数组及序号
        // 数据来源于 ./data/<page>.csv，表头：index,url,icon_class,icon_color,name_txt
        createData: function (page) {
            this.currentPage = page
            const self = this
            this.loadPage(page).then(function (data) {
                // 快速连续切 tab 时，忽略已不是当前页的晚到结果
                if (self.currentPage === page) self.link_sites = data
            }, function (err) {
                console.error('加载链接数据失败：' + page, err)
                if (self.currentPage === page) self.link_sites = []
            })
        },
        // 加载并缓存某页 CSV；同一页的并发请求只发一次
        loadPage: function (page) {
            if (this.pageCache[page]) return Promise.resolve(this.pageCache[page])
            if (!this.pagePending[page]) {
                const self = this
                this.pagePending[page] = new Promise(function (resolve, reject) {
                    self.$http.get('./data/' + page + '.csv').then(function (res) {
                        const data = window.CsvUtil.parseCsvToJson(res.body)
                        self.pageCache[page] = data
                        resolve(data)
                    }, function (err) {
                        // 失败后清掉 pending，下次切换时可以重试
                        delete self.pagePending[page]
                        reject(err)
                    })
                })
            }
            return this.pagePending[page]
        },
        // 空闲时预取其它 tab（不改变当前显示）
        prefetchPages: function (pages) {
            const self = this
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
                if (page === self.currentPage || self.pageCache[page] || self.pagePending[page]) return
                self.loadPage(page).catch(function () {})
            })
        },
    },
})

var openDiv = new Vue({
    el: '#holiday',
    methods: {
        openPage: (url) => {
            window.open(url, "_blank");
            //window.open(url, "_self");
        },
    }
})
