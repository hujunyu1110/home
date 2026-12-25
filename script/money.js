const now = new Date()
const year = now.getFullYear()
const month = ('0' + (now.getMonth() + 1)).slice(-2)
const day = ('0' + now.getDate()).slice(-2)
const todayDate = year + '-' + month + '-' + day;


var vm = new Vue({
    el: "#app",
    data: {
        moneyList: [],
    },
    created: function () {
        this.getMoney2m()
    },
    methods: {
        getMoney2m: function () {
            // let money2M = getCookie("money")
            let money2M = localStorage.getItem("money")

            if (!money2M) {
                this.getNewMoney2m()
                return
            }
            let money = null
            try {
                money = JSON.parse(money2M)
            } catch (e) {
                localStorage.removeItem("money")
                this.getNewMoney2m()
                return
            }
            const code = money && money.code
            if (code === 1) {
                const updateTime = (money.data && money.data.updateTime) || ""
                const dataDate = updateTime.substring(0, 10)
                if (dataDate === todayDate) {
                    this.moneyList = this.createIndex(money)
                } else {
                    this.getNewMoney2m()
                }
            } else {
                alert('请求汇率数据过于频繁请稍后刷新进入！')
                this.getNewMoney2m()
            }
        },
        getNewMoney2m: function () {
            this.$http
                .get(
                    "https://www.mxnzp.com/api/exchange_rate/list/v2?app_id=bxnurqmkpdmwoo7s&app_secret=Q4MroRCJQxBHSCxSYjSShmS4qiSHQ1B0"
                )
                .then(
                    function (res) {
                        // setCookie("money", JSON.stringify(res.body), 1)
                        localStorage.setItem("money", JSON.stringify(res.body))
                        let money = res.body
                        this.moneyList = this.createIndex(money)
                    },
                    function () { }
                )
        },
        // Just input res.body
        createIndex: function (list_data) {
            list_data = this.parseMoney(list_data)
            for (let i = 0; i < list_data.length; i++) {
                list_data[i].index = i;
                list_data[i].cny_str = "";
                list_data[i].for_str = "";
            }
            return list_data;
        },
        parseMoney: function (money) {
            const data = money && money.data;
            return (data && data.list) || [];
        },
        CNYInput: function (index) {
            if ("CNY" === this.moneyList[index].to) {
                if ("100JPY/CNY" === this.moneyList[index].name) {
                    this.moneyList[index].for_str = (
                        (this.moneyList[index].cny_str / this.moneyList[index].price) *
                        100
                    ).toFixed(2);
                } else {
                    this.moneyList[index].for_str = (
                        this.moneyList[index].cny_str / this.moneyList[index].price
                    ).toFixed(2);
                }
            } else {
                this.moneyList[index].for_str = (
                    this.moneyList[index].cny_str * this.moneyList[index].price
                ).toFixed(2);
            }
        },
        FORNInput: function (index) {
            if ("CNY" === this.moneyList[index].to) {
                if ("100JPY/CNY" === this.moneyList[index].name) {
                    this.moneyList[index].cny_str = (
                        (this.moneyList[index].for_str * this.moneyList[index].price) /
                        100
                    ).toFixed(2);
                } else {
                    this.moneyList[index].cny_str = (
                        this.moneyList[index].for_str * this.moneyList[index].price
                    ).toFixed(2);
                }
            } else {
                this.moneyList[index].cny_str = (
                    this.moneyList[index].for_str / this.moneyList[index].price
                ).toFixed(2);
            }
        },
    },
});
