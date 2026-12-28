var vm = new Vue({
    el: '.containerMain', data: {
        link_sites: [],
        // 已加载的页面数据缓存，避免切 tab 时重复请求
        pageCache: {},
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
    }, beforeDestroy: function () {
        window.removeEventListener('resize', this.onResize)
        clearTimeout(this._resizeTimer)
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
            // 命中缓存直接赋值，避免重复请求
            if (this.pageCache[page]) {
                this.link_sites = this.pageCache[page]
                return
            }
            this.$http.get('./data/' + page + '.csv').then(function (res) {
                let data = window.CsvUtil.parseCsvToJson(res.body)
                this.pageCache[page] = data
                this.link_sites = data
            }, function (err) {
                console.error('加载链接数据失败：' + page, err)
                this.link_sites = []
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