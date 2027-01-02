/* 汇率换算：拉取汇率 API，支持人民币/外币双向换算（纯原生 JS，无框架依赖） */
(function () {
    'use strict'

    const now = new Date()
    const year = now.getFullYear()
    const month = ('0' + (now.getMonth() + 1)).slice(-2)
    const day = ('0' + now.getDate()).slice(-2)
    const todayDate = year + '-' + month + '-' + day

    const API_URL = 'https://www.mxnzp.com/api/exchange_rate/list/v2?app_id=bxnurqmkpdmwoo7s&app_secret=Q4MroRCJQxBHSCxSYjSShmS4qiSHQ1B0'
    const tbody = document.getElementById('money_tbody')
    let moneyList = []

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        })[char])
    }

    function render() {
        tbody.innerHTML = moneyList.map(function (site) {
            const price = parseFloat(site.price).toFixed(2)
            return '<tr>' +
                '<td>' + escapeHtml(site.nameDesc) + '</td>' +
                '<td>' + escapeHtml(price) + '</td>' +
                '<td class="in"><label>' +
                '<input class="CNYinput" type="text" inputmode="decimal" aria-label="' + escapeHtml(site.nameDesc) + ' 人民币" data-index="' + escapeHtml(site.index) + '" data-field="cny" value="' + escapeHtml(site.cny_str) + '"/>' +
                '</label></td>' +
                '<td class="in"><label>' +
                '<input class="CNYinput" type="text" inputmode="decimal" aria-label="' + escapeHtml(site.nameDesc) + ' 外币" data-index="' + escapeHtml(site.index) + '" data-field="for" value="' + escapeHtml(site.for_str) + '"/>' +
                '</label></td>' +
                '</tr>'
        }).join('')
    }

    function renderMessage(message) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 12px;">' + escapeHtml(message) + '</td></tr>'
    }

    function getMoney2m() {
        // let money2M = getCookie("money")
        const money2M = localStorage.getItem('money')

        if (!money2M) {
            getNewMoney2m()
            return
        }
        let money = null
        try {
            money = JSON.parse(money2M)
        } catch (e) {
            localStorage.removeItem('money')
            getNewMoney2m()
            return
        }
        const code = money && money.code
        if (code === 1) {
            const updateTime = (money.data && money.data.updateTime) || ''
            const dataDate = updateTime.substring(0, 10)
            if (dataDate === todayDate) {
                moneyList = createIndex(money)
                render()
            } else {
                getNewMoney2m()
            }
        } else {
            localStorage.removeItem('money')
            renderMessage('缓存汇率数据无效，正在重新获取…')
            getNewMoney2m()
        }
    }

    function getNewMoney2m() {
        fetch(API_URL)
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status)
                return res.json()
            })
            .then(function (body) {
                if (!body || body.code !== 1) {
                    const msg = (body && body.msg) || '请求汇率数据过于频繁，请稍后刷新重试！'
                    renderMessage(msg)
                    return
                }
                // setCookie("money", JSON.stringify(res.body), 1)
                localStorage.setItem('money', JSON.stringify(body))
                moneyList = createIndex(body)
                render()
            })
            .catch(function (err) {
                console.error('获取汇率数据失败：', err)
                renderMessage('获取汇率数据失败，请稍后刷新重试！')
            })
    }

    // Just input res.body
    function createIndex(list_data) {
        const preferred = ['USD', 'SGD', 'HKD', 'JPY', 'EUR', 'GBP', 'KRW', 'AUD', 'NZD', 'CHF', 'CAD']
        const groups = preferred.map(function () { return [] })
        parseMoney(list_data).forEach(function (site) {
            const currencies = String(site.name || '').split('/').map(function (part) {
                return part.replace(/^\d+/, '').toUpperCase()
            })
            const priority = preferred.findIndex(function (currency) {
                return currencies.includes(currency) && currencies.includes('CNY')
            })
            if (priority !== -1) groups[priority].push(site)
        })
        list_data = groups.flat()
        for (let i = 0; i < list_data.length; i++) {
            list_data[i].index = i
            list_data[i].cny_str = ''
            list_data[i].for_str = ''
        }
        return list_data
    }

    function parseMoney(money) {
        const data = money && money.data
        return (data && data.list) || []
    }

    function parseAmount(raw) {
        const text = String(raw == null ? '' : raw).trim()
        if (text === '') return null
        const num = Number(text)
        return Number.isFinite(num) ? num : null
    }

    function CNYInput(index) {
        const site = moneyList[index]
        if (!site) return
        const amount = parseAmount(site.cny_str)
        const price = Number(site.price)
        if (amount === null || !Number.isFinite(price) || price <= 0) {
            site.for_str = ''
            return
        }
        if ('CNY' === site.to) {
            if ('100JPY/CNY' === site.name) {
                site.for_str = ((amount / price) * 100).toFixed(2)
            } else {
                site.for_str = (amount / price).toFixed(2)
            }
        } else {
            site.for_str = (amount * price).toFixed(2)
        }
    }

    function FORNInput(index) {
        const site = moneyList[index]
        if (!site) return
        const amount = parseAmount(site.for_str)
        const price = Number(site.price)
        if (amount === null || !Number.isFinite(price) || price <= 0) {
            site.cny_str = ''
            return
        }
        if ('CNY' === site.to) {
            if ('100JPY/CNY' === site.name) {
                site.cny_str = ((amount * price) / 100).toFixed(2)
            } else {
                site.cny_str = (amount * price).toFixed(2)
            }
        } else {
            site.cny_str = (amount / price).toFixed(2)
        }
    }

    function findInput(index, field) {
        return tbody.querySelector('input[data-index="' + index + '"][data-field="' + field + '"]')
    }

    tbody.addEventListener('input', function (event) {
        const input = event.target.closest('input.CNYinput')
        if (!input || !tbody.contains(input)) return
        const index = Number(input.getAttribute('data-index'))
        const site = moneyList[index]
        if (!site) return
        if (input.getAttribute('data-field') === 'cny') {
            site.cny_str = input.value
            CNYInput(index)
            const other = findInput(index, 'for')
            if (other) other.value = site.for_str
        } else {
            site.for_str = input.value
            FORNInput(index)
            const other = findInput(index, 'cny')
            if (other) other.value = site.cny_str
        }
    })

    getMoney2m()
})()
