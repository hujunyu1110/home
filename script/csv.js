/* 公共 CSV 解析工具，供 main.js / card.js / carda.js 复用 */
(function (global) {
    'use strict';

    // 分割一行 CSV（支持双引号包裹的逗号）
    function splitCsvLine(line) {
        const arr = [];
        let cell = '';
        let quoteOpen = false;
        for (const char of line) {
            if (char === '"') {
                quoteOpen = !quoteOpen;
            } else if (char === ',' && !quoteOpen) {
                arr.push(cell);
                cell = '';
            } else {
                cell += char;
            }
        }
        arr.push(cell);
        return arr;
    }

    // CSV 文本 -> 对象数组（首行为表头）
    function parseCsvToJson(csvText) {
        const lines = String(csvText || '').split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length === 0) return [];
        const headers = splitCsvLine(lines[0]);
        const result = [];
        for (let i = 1; i < lines.length; i++) {
            const cells = splitCsvLine(lines[i]);
            const row = {};
            headers.forEach((key, idx) => {
                row[key] = cells[idx] ?? '';
            });
            result.push(row);
        }
        return result;
    }

    global.CsvUtil = { splitCsvLine, parseCsvToJson };
})(window);
