/* 卡片墙：环形展示银行卡（纯原生 JS，无框架依赖） */
(function () {
    'use strict'

    const app = document.getElementById('app')
    let link_sites = []

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        })[char])
    }

    function click_center(index) {
        link_sites = check_everyone(index, link_sites)
        updateClasses()
    }

    /* 初始化函数 */
    function check_everyone(center_index, list) {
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
    }

    function createIndex(list_data) {
        for (let i = 0; i < list_data.length; i++) {
            list_data[i].index = i
        }
        return list_data
    }

    function removeClass(list) {
        for (let i = 0; i < list.length; i++) {
            list[i].model_class = 'everyModel everyModel_hiden'
            list[i].is_top = -1
        }
        return list
    }

    function render() {
        app.innerHTML = link_sites.map(function (site) {
            const imgSrc = site.img ? '../' + escapeHtml(site.img) : ''
            const name = escapeHtml(site.card_name)
            return '<div class="' + escapeHtml(site.model_class) + '" data-index="' + escapeHtml(site.index) + '">' +
                '<img class="card_img" src="' + imgSrc + '" alt="' + name + '" title="' + name + '" loading="lazy" decoding="async">' +
                '</div>'
        }).join('')
    }

    function updateClasses() {
        for (let i = 0; i < app.children.length; i++) {
            const site = link_sites[i]
            if (site) app.children[i].className = site.model_class
        }
    }

    app.addEventListener('click', function (event) {
        const card = event.target.closest('[data-index]')
        if (card && app.contains(card)) click_center(Number(card.getAttribute('data-index')))
    })

    fetch('../data/card.csv')
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status)
            return res.text()
        })
        .then(function (text) {
            let rows = window.CsvUtil.parseCsvToJson(text)
            // 只保留有图片的卡片
            rows = rows.filter(row => row.img && row.is_on !== 'no')
            rows = createIndex(rows)
            rows = removeClass(rows)
            rows = check_everyone(Math.floor(rows.length / 2), rows)
            link_sites = rows
            render()
        })
        .catch(function (err) {
            console.error('加载卡片数据失败：', err)
            link_sites = []
            render()
        })
})()
