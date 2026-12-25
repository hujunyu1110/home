var vm = new Vue({
    el: '.containerMain',
    data: {
        link_sites: [],
    },
    created: function () {
        this.createData('./data/card.csv')
    },
    methods: {
        click_center: function (index) {
            this.link_sites = this.check_everyone(index, this.link_sites)
        },
        /* 初始化函数 */
        check_everyone: function (center_index, list) {
            const list_length = list.length
            if (!list_length) return list

            // 被点击的卡片置于中心，其余卡片按环形依次铺开
            const center = ((center_index % list_length) + list_length) % list_length
            const half = 3
            for (let i = 0; i < list_length; i++) {
                list[i].is_top = -1
                list[i].model_class = 'everyModel everyModel_hiden'
            }
            for (let offset = -half; offset <= half; offset++) {
                const idx = ((center + offset) % list_length + list_length) % list_length
                const level = offset + half // 0..6
                list[idx].is_top = level
                list[idx].model_class = 'everyModel everyModel_center' + level
            }
            return list
        },
        // 初始化数组
        createData: function (url) {
            this.$http.get(url).then(function (res) {
                let rows = window.CsvUtil.parseCsvToJson(res.body)
                // 只保留有图片的卡片
                rows = rows.filter(row => row.img && row.is_on !== 'no')
                rows = this.createIndex(rows)
                rows = this.removeClass(rows)
                rows = this.check_everyone(Math.floor(rows.length / 2), rows)
                this.link_sites = rows
            }, function (err) {
                console.error('加载卡片数据失败：', err)
                this.link_sites = []
            })
        },
        createIndex: function (list_data) {
            for (var i = 0; i < list_data.length; i++) {
                list_data[i].index = i
            }
            return list_data
        },
        removeClass: function (list) {
            for (var i = 0; i < list.length; i++) {
                list[i].model_class = 'everyModel everyModel_hiden'
                list[i].is_top = -1
            }
            return list
        }
    },
})
