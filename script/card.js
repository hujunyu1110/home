/* 银行卡页：表格概览 + 卡片墙（纯原生 JS，无框架依赖） */
(function () {
    'use strict'

    const state = {
        link_sites: [],
        link_banks: [],
        link_CX: [],
        link_noCX: [],
        showWho: 'table',
        count_bank: 0,
        count_card: 0,
        loan_sum: 0,
        loan_splice_sum: 0,
        card_union: [],
    }

    const sheetContainer = document.getElementById('sheet_container')
    const cardView = document.getElementById('card_view')
    const banksTbody = document.getElementById('banks_tbody')
    const unionTbody = document.getElementById('union_tbody')
    const creditTbody = document.getElementById('credit_tbody')
    const debitTbody = document.getElementById('debit_tbody')
    const allTbody = document.getElementById('all_tbody')
    let cardsRendered = false

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        })[char])
    }

    function numberWithCommas(x) {
        return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }

    // Card页面判断：点击卡片置顶/取消置顶（同一时刻只允许一张置顶）
    function to_top(index) {
        const base = 'col-sm-4 co-md-2 col-xs-4 '
        const card = state.link_sites[index]
        if (!card) return
        if (card.is_top === 0) {
            // 取消其它卡片的置顶状态
            for (let i = 0; i < state.link_sites.length; i++) {
                const other = state.link_sites[i]
                if (other.is_top !== 0) {
                    other.model_class = base + other.model_class.replace(' to_center', '')
                    other.is_top = 0
                }
            }
            card.is_top = 1
            card.model_class = card.model_class.replace(base, '') + ' to_center'
        } else {
            card.model_class = base + card.model_class.replace(' to_center', '')
            card.is_top = 0
        }
        updateCardClasses()
    }

    function updateCardClasses() {
        if (!cardsRendered) return
        for (let i = 0; i < cardView.children.length; i++) {
            const site = state.link_sites[i]
            if (site) cardView.children[i].className = site.model_class
        }
    }

    function clickSheet(type) {
        state.showWho = type
        if (type === 'card') {
            sheetContainer.hidden = true
            cardView.hidden = false
            if (!cardsRendered && state.link_sites.length) renderCards()
        } else {
            cardView.hidden = true
            sheetContainer.hidden = false
        }
        document.getElementById('sheet_top').scrollIntoView()
    }

    // 表格部分渲染
    function renderTables() {
        banksTbody.innerHTML = state.link_banks.map(function (site) {
            const account = String(site.account_type == null ? '' : site.account_type).split('|')
            return '<tr class="' + escapeHtml(site.back_color) + '">' +
                '<td>' + escapeHtml(site.bank_type) + '</td>' +
                '<td>' + escapeHtml(site.bank_name) + '</td>' +
                '<td style="font-size: 14px;">' + escapeHtml(site.bill_date) + '</td>' +
                '<td>￥' + escapeHtml(site.loan) + '</td>' +
                '<td>￥' + escapeHtml(site.loan_splice0) + '</td>' +
                '<td>' + escapeHtml(account[0]) + '</td>' +
                '<td>' + escapeHtml(account[1]) + '</td>' +
                '</tr>'
        }).join('')

        document.getElementById('count_bank').textContent = state.count_bank
        document.getElementById('loan_sum').textContent = '￥' + numberWithCommas(state.loan_sum) + ' '
        document.getElementById('loan_splice_sum').textContent = '￥' + state.loan_splice_sum
        document.getElementById('count_card').textContent = state.count_card

        unionTbody.innerHTML = state.card_union.map(function (site) {
            return '<tr style="background-color: #a5adceb6;">' +
                '<td colspan="2">' + escapeHtml(site.union) + '</td>' +
                '<td colspan="2">' + escapeHtml(site.sum) + '</td>' +
                '</tr>'
        }).join('')

        creditTbody.innerHTML = state.link_noCX.map(function (site) {
            return '<tr class="' + escapeHtml(site.back_color) + '">' +
                '<td>' + escapeHtml(site.seq) + '</td>' +
                '<td>' + escapeHtml(site.bank_type) + '</td>' +
                '<td>' + escapeHtml(site.bank_name) + '</td>' +
                '<td>￥' + escapeHtml(site.loan) + '</td>' +
                '<td>' + escapeHtml(site.bill_date) + '</td>' +
                '<td>￥' + escapeHtml(site.loan_splice) + '</td>' +
                '<td>' + escapeHtml(site.card_name) + '</td>' +
                '<td>' + escapeHtml(site.card_union) + '</td>' +
                '<td>' + escapeHtml(site.card_level) + '</td>' +
                '<td>￥' + escapeHtml(site.card_tax) + '</td>' +
                '<td>' + escapeHtml(site.card_tax_date) + '</td>' +
                '<td>' + escapeHtml(site.tax_free) + '</td>' +
                '<td>' + escapeHtml(site.ex_ext) + '</td>' +
                '</tr>'
        }).join('')

        debitTbody.innerHTML = state.link_CX.map(function (site) {
            return '<tr class="' + escapeHtml(site.back_color) + '">' +
                '<td>' + escapeHtml(site.seq) + '</td>' +
                '<td>' + escapeHtml(site.bank_type) + '</td>' +
                '<td>' + escapeHtml(site.bank_name) + '</td>' +
                '<td>' + escapeHtml(site.card_name) + '</td>' +
                '<td>' + escapeHtml(site.card_union) + '</td>' +
                '<td>' + escapeHtml(site.card_level) + '</td>' +
                '<td>' + escapeHtml(site.ex_ext) + '</td>' +
                '</tr>'
        }).join('')

        allTbody.innerHTML = state.link_sites.map(function (site) {
            const cls = ' class="' + escapeHtml(site.img_class) + '"'
            return '<tr class="' + escapeHtml(site.back_color) + '">' +
                '<td' + cls + '>' + escapeHtml((site.index + 1)) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.bank_type) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.bank_name) + '</td>' +
                '<td' + cls + '>￥' + escapeHtml(site.loan) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.bill_date) + '</td>' +
                '<td' + cls + '>￥' + escapeHtml(site.loan_splice) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.card_name) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.card_union) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.card_level) + '</td>' +
                '<td' + cls + '>￥' + escapeHtml(site.card_tax) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.card_tax_date) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.tax_free) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.ext) + '</td>' +
                '<td' + cls + '>' + escapeHtml(site.ex_ext) + '</td>' +
                '</tr>'
        }).join('')
    }

    // 卡片墙渲染
    function renderCards() {
        cardView.innerHTML = state.link_sites.map(function (site) {
            const imgSrc = site.img ? '../' + escapeHtml(site.img) : ''
            return '<div class="' + escapeHtml(site.model_class) + '" data-index="' + escapeHtml(site.index) + '">' +
                '<img class="' + escapeHtml(site.img_class) + '" src="' + imgSrc + '" alt="" loading="lazy" decoding="async">' +
                '<p class="tittle_name">银行名称：</p>' +
                '<p class="detial_name bank_name">' + escapeHtml(site.bank_name) + '</p><br />' +
                '<p class="tittle_name">卡名称：</p>' +
                '<p class="detial_name card_name">' + escapeHtml(site.card_name) + '</p><br />' +
                '<p class="tittle_name">额度：</p>' +
                '<p class="detial_name loan">￥' + escapeHtml(site.loan) + '</p><br />' +
                '<p class="tittle_name">账单日：</p>' +
                '<p class="detial_name bill_date">' + escapeHtml(site.bill_date) + '日</p><br />' +
                '<p class="tittle_name">卡组织：</p>' +
                '<p class="detial_name card_union">' + escapeHtml(site.card_union) + '</p><br />' +
                '<p class="tittle_name">卡级别：</p>' +
                '<p class="detial_name card_level">' + escapeHtml(site.card_level) + '</p><br />' +
                '<p class="tittle_name">年费：</p>' +
                '<p class="detial_name card_tax">￥' + escapeHtml(site.card_tax) + '</p><br />' +
                '<p class="tittle_name">年费政策：</p>' +
                '<p class="detial_name tax_free">' + escapeHtml(site.tax_free) + '</p><br />' +
                '<p class="tittle_name">年费状态：</p>' +
                '<p class="detial_name tax_status">' + escapeHtml(site.tax_status) + '</p><br />' +
                '<p class="tittle_name">备注：</p>' +
                '<p class="detial_name ext">' + escapeHtml(site.ext) + '</p><br />' +
                '</div>'
        }).join('')
        cardsRendered = true
    }

    // 以下数据加工函数与原实现保持一致
    function createIndex(list_data) {
        let count = 0
        const return_list = []
        for (let i = 0; i < list_data.length; i++) {
            if (list_data[i].is_on !== 'no') {
                list_data[i].index = count
                list_data[i].model_class = 'col-sm-4 co-md-2 col-xs-4 everyModel'
                list_data[i].img_class = 'card_img'
                return_list.push(list_data[i])
                count++
            }
        }
        for (let i = 0; i < list_data.length; i++) {
            if (list_data[i].is_on === 'no') {
                list_data[i].index = count
                list_data[i].model_class = 'col-sm-4 co-md-2 col-xs-4 everyModel'
                list_data[i].img_class = 'card_img'
                return_list.push(list_data[i])
                count++
            }
        }
        return return_list
    }

    function createSeq(list_data) {
        for (let i = 0; i < list_data.length; i++) {
            list_data[i].seq = i + 1
        }
        return list_data
    }

    function createBnakCx(list_data) {
        const list_h = []
        for (let i = 0; i < list_data.length; i++) {
            if (list_data[i].is_on === 'debit') list_h.push(list_data[i])
        }
        return list_h
    }

    function createBnakNoCx(list_data) {
        const list_h = []
        for (let i = 0; i < list_data.length; i++) {
            if (list_data[i].is_on === 'credit') list_h.push(list_data[i])
        }
        return list_h
    }

    function createBankHead(list_h) {
        list_h = unique(list_h)
        list_h = bubbleSort(list_h)
        return list_h
    }

    function disJudge(list_data) {
        for (let i = 0; i < list_data.length; i++) {
            if (list_data[i].is_on === 'no') {
                list_data[i].model_class = list_data[i].model_class + ' delClass'
                list_data[i].img_class = list_data[i].img_class + ' img_del'
            }
        }
        return list_data
    }

    function unique(arr) {
        const banks = []
        const res = []
        for (let i = 0; i < arr.length; i++) {
            if (banks.indexOf(arr[i].bank_name) !== -1) continue
            const bankTmp = arr[i].bank_name
            arr[i].loan_splice0 = 0
            banks.push(bankTmp)
            res.push(arr[i])
        }
        for (let i = 0; i < res.length; i++) {
            for (let j = 0; j < arr.length; j++) {
                if (arr[j].bank_name === res[i].bank_name) {
                    res[i].loan_splice0 = res[i].loan_splice0 + arr[j].loan_splice
                }
            }
        }
        return res
    }

    function unique0(arr) {
        const unions = []
        const res = []
        for (let i = 0; i < arr.length; i++) {
            if (unions.indexOf(arr[i]) !== -1) continue
            const cardkTmp = arr[i]
            unions.push(cardkTmp)
            res.push(arr[i])
        }
        return res
    }

    function bubbleSort(arr) {
        const len = arr.length
        for (let i = 0; i < len - 1; i++) {
            for (let j = 0; j < len - i - 1; j++) {
                if (arr[j].bill_date > arr[j + 1].bill_date) {
                    const temp = arr[j]
                    arr[j] = arr[j + 1]
                    arr[j + 1] = temp
                }
            }
        }
        return arr
    }

    function getCountBank(list_data) {
        return list_data.length
    }

    function getCountCard(list_data) {
        return list_data.length
    }

    function getLoanSum(list_data) {
        let loan_sum = 0
        for (let i = 0; i < list_data.length; i++) {
            loan_sum = loan_sum + parseInt(list_data[i].loan.replace(',', ''))
        }
        return loan_sum
    }

    function getLoanSpliceSum(list_data) {
        let loan_splice_sum = 0
        for (let i = 0; i < list_data.length; i++) {
            loan_splice_sum = loan_splice_sum + list_data[i].loan_splice
        }
        return loan_splice_sum.toFixed(2)
    }

    function getCardUnion(list_data) {
        const card_union = []
        for (let i = 0; i < list_data.length; i++) {
            card_union.push(list_data[i].card_union)
        }
        const card_union_simple = unique0(card_union)
        const card_u = []
        for (let i = 0; i < card_union_simple.length; i++) {
            let count_union = 0
            for (let j = 0; j < card_union.length; j++) {
                if (card_union_simple[i] === card_union[j]) count_union++
            }
            card_u.push({
                union: card_union_simple[i],
                sum: count_union,
            })
        }
        return card_u
    }

    // 解析后补充：loan_splice 转数字，空/横杠默认 0；is_top 转数字以便比较
    function normalizeRows(rows) {
        for (let i = 0; i < rows.length; i++) {
            const val = (rows[i].loan_splice || '').trim()
            rows[i].loan_splice = val === '' || val === '-' ? 0 : parseFloat(val)
            rows[i].is_top = Number(rows[i].is_top) || 0
        }
        return rows
    }

    function createData(url) {
        fetch(url)
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status)
                return res.text()
            })
            .then(function (text) {
                let data = window.CsvUtil.parseCsvToJson(text)
                data = normalizeRows(data)
                data = createIndex(data)
                data = disJudge(data)
                state.link_sites = data

                let link_CX = createBnakCx(data)
                link_CX = createSeq(link_CX)
                state.link_CX = link_CX

                let data_noCX = createBnakNoCx(data)
                data_noCX = createSeq(data_noCX)
                state.link_noCX = data_noCX

                state.count_card = getCountCard(data_noCX)
                state.card_union = getCardUnion(data_noCX)
                const head = createBankHead(data_noCX)
                state.link_banks = head
                state.loan_sum = getLoanSum(head)
                state.loan_splice_sum = getLoanSpliceSum(data)
                state.count_bank = getCountBank(head)

                renderTables()
                if (state.showWho === 'card') renderCards()
            })
            .catch(function (err) {
                console.error('加载卡片数据失败：', err)
            })
    }

    // 事件绑定
    document.querySelectorAll('#top_container span[data-view]').forEach(function (el) {
        el.addEventListener('click', function () {
            clickSheet(el.getAttribute('data-view'))
        })
    })

    cardView.addEventListener('click', function (event) {
        const card = event.target.closest('[data-index]')
        if (card && cardView.contains(card)) to_top(Number(card.getAttribute('data-index')))
    })

    createData('../data/' + document.title + '.csv')
})()
