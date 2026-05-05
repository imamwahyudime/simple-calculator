/* ============================================
   Kalkulator Indonesia Pro v2 - JavaScript
   Full-featured calculator for Indonesian users
   ============================================ */

// ---- State ----
const display = document.getElementById('display');
const expressionDisplay = document.getElementById('expressionDisplay');
const currencyPrefix = document.getElementById('currencyPrefix');
const toggleRupiah = document.getElementById('toggleRupiah');
const toggleFormat = document.getElementById('toggleFormat');
const themePanel = document.getElementById('themePanel');
const historyPanel = document.getElementById('historyPanel');
const historyList = document.getElementById('historyList');
const calcWrapper = document.getElementById('calcWrapper');
const titleBar = document.getElementById('titleBar');
const copyToast = document.getElementById('copyToast');
const memoryIndicator = document.getElementById('memoryIndicator');
const soundIndicator = document.getElementById('soundIndicator');
const minimizedBar = document.getElementById('minimizedBar');
const toolsPanel = document.getElementById('toolsPanel');
const standardButtons = document.getElementById('standardButtons');
const scientificButtons = document.getElementById('scientificButtons');
const converterPanel = document.getElementById('converterPanel');
const volumeSliderContainer = document.getElementById('volumeSlider');
const volumeRange = document.getElementById('volumeRange');
const volumeValueDisplay = document.getElementById('volumeValue');

let operatorPressed = false;
let decimalPressedInCurrentNumber = false;
let rawDisplayValue = '';
let lastExpression = '';
let memoryValue = 0;
let calculationHistory = [];
let currentTheme = 'default';
let soundEnabled = true;
let soundVolume = 0.05;
let isMaximized = false;
let isDragging = false;
let isResizing = false;
let dragOffset = { x: 0, y: 0 };
let currentMode = 'standard';
let sciPowerMode = false;

const errorMsg = 'Error';
const infinityMsg = 'Infinity';

// ---- Offline exchange rates (against 1 USD) ----
const exchangeRates = {
    USD: 1,
    IDR: 15850,
    EUR: 0.92,
    SGD: 1.34,
    MYR: 4.47,
    JPY: 149.5,
    GBP: 0.79,
    AUD: 1.53,
    CNY: 7.24,
    KRW: 1330,
    SAR: 3.75
};

// ---- Audio Context for Click Sound ----
let audioCtx = null;

function playClickSound() {
    if (!soundEnabled) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        gain.gain.setValueAtTime(soundVolume, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.08);
    } catch (e) { /* ignore audio errors */ }
}

function playEqualsSound() {
    if (!soundEnabled) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
        osc.frequency.setValueAtTime(1500, audioCtx.currentTime + 0.06);
        gain.gain.setValueAtTime(soundVolume * 1.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.15);
    } catch (e) { /* ignore audio errors */ }
}

// ---- Indonesian Number Formatting ----
function formatIndonesian(numStr) {
    if (!toggleFormat.checked) return numStr;
    if (numStr === '' || numStr === errorMsg || numStr === infinityMsg) return numStr;

    const isNegative = numStr.startsWith('-');
    let cleanNum = isNegative ? numStr.substring(1) : numStr;

    const parts = cleanNum.split(',');
    const integerPart = parts[0];
    const decimalPart = parts.length > 1 ? parts[1] : null;

    const formatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    let result = isNegative ? '-' + formatted : formatted;
    if (decimalPart !== null) {
        result += ',' + decimalPart;
    }
    return result;
}

function unformatIndonesian(str) {
    if (!str) return '';
    return str.replace(/\./g, '').replace(/,/g, '.');
}

function formatResultForDisplay(value) {
    if (value === errorMsg || value === infinityMsg || value === 'Neg √ Error') return value;

    let numStr = String(value);
    if (numStr === 'NaN') return errorMsg;

    if (toggleFormat.checked) {
        const parts = numStr.split('.');
        const integerPart = parts[0];
        const decimalPart = parts.length > 1 ? parts[1] : null;

        const isNegative = integerPart.startsWith('-');
        let absInt = isNegative ? integerPart.substring(1) : integerPart;
        const formatted = absInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        let result = isNegative ? '-' + formatted : formatted;
        if (decimalPart !== null) {
            result += ',' + decimalPart;
        }
        return result;
    }
    return numStr;
}

function formatRupiahPlain(num) {
    if (isNaN(num)) return '0';
    const rounded = Math.round(num);
    return 'Rp ' + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// ---- Display Management ----
function updateDisplay(value) {
    try {
        let displayValue = String(value);
        if (displayValue === 'NaN') { display.value = errorMsg; rawDisplayValue = errorMsg; return; }
        if (displayValue === infinityMsg || displayValue === '-Infinity') { display.value = infinityMsg; rawDisplayValue = infinityMsg; return; }

        rawDisplayValue = displayValue;
        display.value = displayValue;

        operatorPressed = ['+', '-', '*', '/'].includes(displayValue.slice(-1));
        decimalPressedInCurrentNumber = displayValue.includes('.') &&
            displayValue.lastIndexOf('.') > Math.max(
                displayValue.lastIndexOf('+'),
                displayValue.lastIndexOf('-'),
                displayValue.lastIndexOf('*'),
                displayValue.lastIndexOf('/')
            );
    } catch (e) {
        display.value = errorMsg;
        rawDisplayValue = errorMsg;
    }
}

function updateFormattedDisplay(rawValue) {
    rawDisplayValue = rawValue;
    display.value = formatResultForDisplay(rawValue);
}

// ---- Currency Prefix ----
function updateCurrencyDisplay() {
    if (toggleRupiah.checked) {
        currencyPrefix.classList.add('visible');
        currencyPrefix.textContent = 'Rp';
    } else {
        currencyPrefix.classList.remove('visible');
    }
    savePreferences();
}

// ---- Calculator Functions ----
function appendNumber(number) {
    playClickSound();
    if (display.value === errorMsg || display.value === infinityMsg || display.value === 'Neg √ Error') {
        clearDisplay();
    }
    if (sciPowerMode) {
        sciPowerMode = false;
    }
    updateDisplay(rawDisplayValue + number);
    operatorPressed = false;
}

function appendOperator(op) {
    playClickSound();
    const currentValue = rawDisplayValue;
    if (currentValue === '' || currentValue === errorMsg || currentValue === infinityMsg) return;
    const lastChar = currentValue.slice(-1);
    if (operatorPressed && !(['*', '/'].includes(lastChar) && op === '-')) {
        if (['+', '-', '*', '/'].includes(lastChar)) {
            updateDisplay(currentValue.slice(0, -1) + op);
            operatorPressed = true;
            decimalPressedInCurrentNumber = false;
            return;
        }
    }
    updateDisplay(currentValue + op);
    operatorPressed = true;
    decimalPressedInCurrentNumber = false;
}

function appendDecimal() {
    playClickSound();
    const currentValue = rawDisplayValue;
    if (currentValue === errorMsg || currentValue === infinityMsg) return;
    if (decimalPressedInCurrentNumber) return;
    if (currentValue === '' || operatorPressed) {
        updateDisplay(currentValue + '0.');
    } else {
        updateDisplay(currentValue + '.');
    }
    decimalPressedInCurrentNumber = true;
    operatorPressed = false;
}

function clearDisplay() {
    playClickSound();
    updateDisplay('');
    display.placeholder = '0';
    expressionDisplay.textContent = '';
    operatorPressed = false;
    decimalPressedInCurrentNumber = false;
    sciPowerMode = false;
}

function deleteLast() {
    playClickSound();
    const currentValue = rawDisplayValue;
    if (currentValue === errorMsg || currentValue === infinityMsg || currentValue === 'Neg √ Error') {
        clearDisplay();
        return;
    }
    updateDisplay(currentValue.slice(0, -1));
}

function calculateSqrt() {
    playClickSound();
    try {
        const currentValue = parseFloat(rawDisplayValue);
        if (isNaN(currentValue)) { updateDisplay(errorMsg); }
        else if (currentValue < 0) { updateDisplay('Neg √ Error'); }
        else {
            const result = parseFloat(Math.sqrt(currentValue).toPrecision(12));
            const expr = '√(' + formatResultForDisplay(String(currentValue)) + ')';
            expressionDisplay.textContent = expr;
            addToHistory(expr, result);
            updateFormattedDisplay(String(result));
        }
    } catch (e) { updateDisplay(errorMsg); }
    operatorPressed = false;
    decimalPressedInCurrentNumber = rawDisplayValue.includes('.');
}

function calculatePercent() {
    playClickSound();
    try {
        const currentValue = parseFloat(rawDisplayValue);
        if (isNaN(currentValue)) { updateDisplay(errorMsg); }
        else {
            const result = parseFloat((currentValue / 100).toPrecision(12));
            const expr = formatResultForDisplay(String(currentValue)) + '%';
            expressionDisplay.textContent = expr;
            addToHistory(expr, result);
            updateFormattedDisplay(String(result));
        }
    } catch (e) { updateDisplay(errorMsg); }
    operatorPressed = false;
    decimalPressedInCurrentNumber = rawDisplayValue.includes('.');
}

function calculateResult() {
    playEqualsSound();
    const expression = rawDisplayValue;
    if (expression === '' || expression === errorMsg || expression === infinityMsg) return;
    try {
        const sanitizedExpression = expression.replace(/\u00d7/g, '*').replace(/\u00f7/g, '/');
        if (['+', '-', '*', '/'].includes(sanitizedExpression.slice(-1))) {
            updateDisplay(errorMsg);
            return;
        }
        const calculate = new Function('return ' + sanitizedExpression);
        const result = calculate();
        if (isNaN(result)) { updateDisplay(errorMsg); return; }
        if (!isFinite(result)) { updateDisplay(infinityMsg); return; }

        const finalResult = parseFloat(result.toPrecision(12));

        const displayExpr = formatExpressionForDisplay(expression);
        expressionDisplay.textContent = displayExpr + ' =';

        addToHistory(displayExpr, finalResult);

        updateFormattedDisplay(String(finalResult));
    } catch (error) {
        console.error('Calculation Error:', error);
        updateDisplay(errorMsg);
    }
    operatorPressed = false;
    decimalPressedInCurrentNumber = rawDisplayValue.includes('.');
}

function formatExpressionForDisplay(expr) {
    return expr
        .replace(/\*/g, ' × ')
        .replace(/\//g, ' ÷ ')
        .replace(/\+/g, ' + ')
        .replace(/-/g, ' − ')
        .replace(/^\s*−\s*/, '-');
}

// ---- Scientific Functions ----
function sciFunc(fn) {
    playClickSound();
    const currentValue = parseFloat(rawDisplayValue);
    if (isNaN(currentValue) && fn !== 'power') {
        updateDisplay(errorMsg);
        return;
    }

    let result, expr;

    switch (fn) {
        case 'sin':
            result = parseFloat(Math.sin(currentValue).toPrecision(12));
            expr = 'sin(' + rawDisplayValue + ')';
            break;
        case 'cos':
            result = parseFloat(Math.cos(currentValue).toPrecision(12));
            expr = 'cos(' + rawDisplayValue + ')';
            break;
        case 'tan':
            result = parseFloat(Math.tan(currentValue).toPrecision(12));
            expr = 'tan(' + rawDisplayValue + ')';
            break;
        case 'log':
            if (currentValue <= 0) { updateDisplay(errorMsg); return; }
            result = parseFloat(Math.log10(currentValue).toPrecision(12));
            expr = 'log(' + rawDisplayValue + ')';
            break;
        case 'ln':
            if (currentValue <= 0) { updateDisplay(errorMsg); return; }
            result = parseFloat(Math.log(currentValue).toPrecision(12));
            expr = 'ln(' + rawDisplayValue + ')';
            break;
        case 'factorial':
            if (currentValue < 0 || !Number.isInteger(currentValue) || currentValue > 170) {
                updateDisplay(errorMsg);
                return;
            }
            result = factorial(currentValue);
            expr = rawDisplayValue + '!';
            break;
        case 'power':
            sciPowerMode = true;
            expressionDisplay.textContent = rawDisplayValue + ' ^ ...';
            appendOperator('**');
            return;
        case 'abs':
            result = Math.abs(currentValue);
            expr = '|' + rawDisplayValue + '|';
            break;
        case 'inv':
            if (currentValue === 0) { updateDisplay(errorMsg); return; }
            result = parseFloat((1 / currentValue).toPrecision(12));
            expr = '1/(' + rawDisplayValue + ')';
            break;
        case 'pow2':
            result = parseFloat((currentValue * currentValue).toPrecision(12));
            expr = rawDisplayValue + '²';
            break;
        default:
            return;
    }

    if (isNaN(result) || !isFinite(result)) {
        updateDisplay(errorMsg);
        return;
    }

    expressionDisplay.textContent = expr;
    addToHistory(expr, result);
    updateFormattedDisplay(String(result));
    operatorPressed = false;
    decimalPressedInCurrentNumber = String(result).includes('.');
}

function sciConst(name) {
    playClickSound();
    if (name === 'pi') {
        updateDisplay(String(Math.PI));
        expressionDisplay.textContent = 'π';
    } else if (name === 'e') {
        updateDisplay(String(Math.E));
        expressionDisplay.textContent = 'e';
    }
}

function factorial(n) {
    if (n === 0 || n === 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
}

// ---- Memory Functions ----
function memoryClear() {
    playClickSound();
    memoryValue = 0;
    memoryIndicator.classList.add('hidden');
    memoryIndicator.classList.remove('active');
}

function memoryRecall() {
    playClickSound();
    if (memoryValue !== 0) {
        updateDisplay(String(memoryValue));
        updateFormattedDisplay(String(memoryValue));
    }
}

function memoryAdd() {
    playClickSound();
    const val = parseFloat(rawDisplayValue);
    if (!isNaN(val)) {
        memoryValue += val;
        memoryIndicator.classList.remove('hidden');
        memoryIndicator.classList.add('active');
    }
}

function memorySubtract() {
    playClickSound();
    const val = parseFloat(rawDisplayValue);
    if (!isNaN(val)) {
        memoryValue -= val;
        memoryIndicator.classList.remove('hidden');
        memoryIndicator.classList.add('active');
    }
}

// ---- History ----
function addToHistory(expression, result) {
    const entry = { expression, result: String(result), timestamp: Date.now() };
    calculationHistory.unshift(entry);
    if (calculationHistory.length > 50) calculationHistory.pop();
    renderHistory();
    savePreferences();
}

function renderHistory() {
    if (calculationHistory.length === 0) {
        historyList.innerHTML = '<p class="history-empty">Belum ada riwayat</p>';
        return;
    }

    historyList.innerHTML = calculationHistory.map((item, index) => {
        const formattedResult = formatResultForDisplay(item.result);
        return `<div class="history-item" onclick="useHistoryItem(${index})" title="Klik untuk menggunakan hasil">
            <span class="expr">${item.expression}</span>
            <span class="result">= ${formattedResult}</span>
        </div>`;
    }).join('');
}

function useHistoryItem(index) {
    const item = calculationHistory[index];
    if (item) {
        rawDisplayValue = item.result;
        display.value = formatResultForDisplay(item.result);
        expressionDisplay.textContent = item.expression + ' =';
    }
}

function clearHistory() {
    calculationHistory = [];
    renderHistory();
    savePreferences();
}

function exportHistoryCSV() {
    if (calculationHistory.length === 0) {
        showCopyToast('Tidak ada riwayat');
        return;
    }

    let csv = 'No,Ekspresi,Hasil,Waktu\n';
    calculationHistory.forEach((item, index) => {
        const date = new Date(item.timestamp);
        const timeStr = date.toLocaleString('id-ID');
        const expr = item.expression.replace(/,/g, ';');
        csv += `${index + 1},"${expr}",${item.result},"${timeStr}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'riwayat_kalkulasi_' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showCopyToast('CSV diunduh!');
}

// ---- Theme Management ----
function setTheme(themeName) {
    document.body.className = '';
    if (themeName !== 'default') {
        document.body.classList.add('theme-' + themeName);
    }
    currentTheme = themeName;

    document.querySelectorAll('.theme-option').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.theme === themeName);
    });

    savePreferences();
}

// ---- Copy to Clipboard ----
function copyToClipboard() {
    playClickSound();
    let valueToCopy = rawDisplayValue || '0';
    if (toggleRupiah.checked) {
        valueToCopy = 'Rp ' + formatResultForDisplay(valueToCopy);
    } else if (toggleFormat.checked) {
        valueToCopy = formatResultForDisplay(valueToCopy);
    }

    navigator.clipboard.writeText(valueToCopy).then(() => {
        showCopyToast();
    }).catch(() => {
        const textArea = document.createElement('textarea');
        textArea.value = valueToCopy;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showCopyToast();
    });
}

function showCopyToast(msg) {
    copyToast.textContent = msg || 'Tersalin!';
    copyToast.classList.add('show');
    setTimeout(() => copyToast.classList.remove('show'), 1500);
}

// ---- Pop Out Window ----
function popOutWindow() {
    const width = 380;
    const height = 700;
    const left = (screen.width - width) / 2;
    const top = (screen.height - height) / 2;
    const popup = window.open(
        window.location.href,
        'KalkulatorIndonesiaPro',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,menubar=no,toolbar=no,location=no,status=no`
    );
    if (popup) popup.focus();
}

// ---- Mode Switching ----
function switchMode(mode) {
    currentMode = mode;

    document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.mode === mode);
    });

    standardButtons.classList.toggle('hidden', mode !== 'standard');
    scientificButtons.classList.toggle('hidden', mode !== 'scientific');
    converterPanel.classList.toggle('hidden', mode !== 'converter');

    savePreferences();
}

// ---- Financial Tools ----
function parseToolInput(str) {
    if (!str) return 0;
    return parseFloat(str.replace(/\./g, '').replace(/,/g, '.')) || 0;
}

function calculateTax() {
    const amount = parseToolInput(document.getElementById('taxAmount').value);
    const taxType = document.getElementById('taxType').value;
    const resultEl = document.getElementById('taxResult');

    if (amount <= 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan jumlah yang valid</span>';
        return;
    }

    let rate;
    switch (taxType) {
        case 'ppn': rate = 0.11; break;
        case 'ppn12': rate = 0.12; break;
        case 'pph21_5': rate = 0.05; break;
        case 'pph21_15': rate = 0.15; break;
        case 'pph21_25': rate = 0.25; break;
        case 'pph21_30': rate = 0.30; break;
        case 'pph21_35': rate = 0.35; break;
        case 'custom':
            rate = parseFloat(document.getElementById('customTaxRate').value) / 100;
            if (isNaN(rate) || rate < 0) {
                resultEl.innerHTML = '<span class="tool-error">Masukkan persentase yang valid</span>';
                return;
            }
            break;
        default: rate = 0.11;
    }

    const taxAmount = amount * rate;
    const totalWithTax = amount + taxAmount;

    resultEl.innerHTML = `
        <div class="result-row"><span>Jumlah Awal:</span><span>${formatRupiahPlain(amount)}</span></div>
        <div class="result-row"><span>Pajak (${(rate * 100).toFixed(1)}%):</span><span>${formatRupiahPlain(taxAmount)}</span></div>
        <div class="result-row total"><span>Total:</span><span>${formatRupiahPlain(totalWithTax)}</span></div>
    `;
}

function calculateDiscount() {
    const price = parseToolInput(document.getElementById('discountPrice').value);
    const discountPercent = parseFloat(document.getElementById('discountPercent').value);
    const resultEl = document.getElementById('discountResult');

    if (price <= 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan harga yang valid</span>';
        return;
    }
    if (isNaN(discountPercent) || discountPercent < 0 || discountPercent > 100) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan diskon 0-100%</span>';
        return;
    }

    const discountAmount = price * (discountPercent / 100);
    const finalPrice = price - discountAmount;

    resultEl.innerHTML = `
        <div class="result-row"><span>Harga Asli:</span><span>${formatRupiahPlain(price)}</span></div>
        <div class="result-row discount"><span>Diskon (${discountPercent}%):</span><span>-${formatRupiahPlain(discountAmount)}</span></div>
        <div class="result-row"><span>Hemat:</span><span>${formatRupiahPlain(discountAmount)}</span></div>
        <div class="result-row total"><span>Harga Akhir:</span><span>${formatRupiahPlain(finalPrice)}</span></div>
    `;
}

function calculateLoan() {
    const principal = parseToolInput(document.getElementById('loanAmount').value);
    const annualRate = parseFloat(document.getElementById('loanRate').value);
    const tenor = parseInt(document.getElementById('loanTenor').value);
    const resultEl = document.getElementById('loanResult');

    if (principal <= 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan jumlah pinjaman yang valid</span>';
        return;
    }
    if (isNaN(annualRate) || annualRate < 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan bunga yang valid</span>';
        return;
    }
    if (isNaN(tenor) || tenor <= 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan tenor yang valid</span>';
        return;
    }

    const monthlyRate = annualRate / 100 / 12;
    let monthlyPayment;

    if (monthlyRate === 0) {
        monthlyPayment = principal / tenor;
    } else {
        monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, tenor)) /
            (Math.pow(1 + monthlyRate, tenor) - 1);
    }

    const totalPayment = monthlyPayment * tenor;
    const totalInterest = totalPayment - principal;

    resultEl.innerHTML = `
        <div class="result-row"><span>Pinjaman:</span><span>${formatRupiahPlain(principal)}</span></div>
        <div class="result-row"><span>Bunga/Tahun:</span><span>${annualRate}%</span></div>
        <div class="result-row"><span>Tenor:</span><span>${tenor} bulan</span></div>
        <div class="result-row total"><span>Cicilan/Bulan:</span><span>${formatRupiahPlain(monthlyPayment)}</span></div>
        <div class="result-row"><span>Total Bayar:</span><span>${formatRupiahPlain(totalPayment)}</span></div>
        <div class="result-row"><span>Total Bunga:</span><span>${formatRupiahPlain(totalInterest)}</span></div>
    `;
}

// ---- Currency Converter ----
function convertCurrency() {
    const amount = parseToolInput(document.getElementById('convertAmount').value);
    const fromCurrency = document.getElementById('convertFrom').value;
    const toCurrency = document.getElementById('convertTo').value;
    const resultEl = document.getElementById('convertResult');

    if (amount <= 0) {
        resultEl.innerHTML = '<span class="tool-error">Masukkan jumlah yang valid</span>';
        return;
    }

    const fromRate = exchangeRates[fromCurrency];
    const toRate = exchangeRates[toCurrency];
    const amountInUSD = amount / fromRate;
    const result = amountInUSD * toRate;

    const formatNum = (num) => {
        if (num >= 1) return num.toLocaleString('id-ID', { maximumFractionDigits: 2 });
        return num.toLocaleString('id-ID', { maximumFractionDigits: 6 });
    };

    resultEl.innerHTML = `
        <div class="result-row total">
            <span>${formatNum(amount)} ${fromCurrency}</span>
            <span>=</span>
            <span>${formatNum(result)} ${toCurrency}</span>
        </div>
        <div class="result-row"><span>Kurs: 1 ${fromCurrency} = ${formatNum(toRate / fromRate)} ${toCurrency}</span></div>
    `;
}

function swapCurrency() {
    const fromSelect = document.getElementById('convertFrom');
    const toSelect = document.getElementById('convertTo');
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
}

// ---- Drag & Drop ----
function initDrag() {
    let startX, startY, startLeft, startTop;

    titleBar.addEventListener('mousedown', (e) => {
        if (e.target.closest('.title-btn') || isMaximized) return;
        isDragging = true;
        calcWrapper.classList.add('dragging');

        const rect = calcWrapper.getBoundingClientRect();
        startX = e.clientX;
        startY = e.clientY;
        startLeft = rect.left;
        startTop = rect.top;

        if (calcWrapper.style.position !== 'fixed') {
            calcWrapper.style.position = 'fixed';
            calcWrapper.style.left = rect.left + 'px';
            calcWrapper.style.top = rect.top + 'px';
            calcWrapper.style.margin = '0';
            calcWrapper.style.transform = 'none';
        }

        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        calcWrapper.style.left = (startLeft + dx) + 'px';
        calcWrapper.style.top = (startTop + dy) + 'px';
    });

    document.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            calcWrapper.classList.remove('dragging');
        }
    });

    // Touch support
    titleBar.addEventListener('touchstart', (e) => {
        if (e.target.closest('.title-btn') || isMaximized) return;
        isDragging = true;
        calcWrapper.classList.add('dragging');

        const rect = calcWrapper.getBoundingClientRect();
        const touch = e.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        startLeft = rect.left;
        startTop = rect.top;

        if (calcWrapper.style.position !== 'fixed') {
            calcWrapper.style.position = 'fixed';
            calcWrapper.style.left = rect.left + 'px';
            calcWrapper.style.top = rect.top + 'px';
            calcWrapper.style.margin = '0';
            calcWrapper.style.transform = 'none';
        }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        const touch = e.touches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        calcWrapper.style.left = (startLeft + dx) + 'px';
        calcWrapper.style.top = (startTop + dy) + 'px';
    }, { passive: true });

    document.addEventListener('touchend', () => {
        if (isDragging) {
            isDragging = false;
            calcWrapper.classList.remove('dragging');
        }
    });
}

// ---- Resize ----
function initResize() {
    const handle = document.getElementById('resizeHandle');
    let startW, startH, startX, startY;

    handle.addEventListener('mousedown', (e) => {
        if (isMaximized) return;
        isResizing = true;
        startX = e.clientX;
        startY = e.clientY;
        startW = calcWrapper.offsetWidth;
        startH = calcWrapper.offsetHeight;
        e.preventDefault();
        e.stopPropagation();
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        const newW = Math.max(300, startW + (e.clientX - startX));
        const newH = Math.max(400, startH + (e.clientY - startY));
        calcWrapper.style.width = newW + 'px';
        calcWrapper.style.height = newH + 'px';
    });

    document.addEventListener('mouseup', () => {
        isResizing = false;
    });
}

// ---- Minimize / Maximize ----
function minimize() {
    calcWrapper.style.display = 'none';
    minimizedBar.classList.add('visible');
}

function restore() {
    calcWrapper.style.display = 'flex';
    minimizedBar.classList.remove('visible');
}

function toggleMaximize() {
    if (isMaximized) {
        calcWrapper.classList.remove('maximized');
        isMaximized = false;
    } else {
        calcWrapper.classList.add('maximized');
        isMaximized = true;
    }
}

// ---- Keyboard Support ----
function initKeyboard() {
    document.addEventListener('keydown', (e) => {
        const key = e.key;

        if (e.target.tagName === 'INPUT' && e.target.id !== 'display') return;

        if (key >= '0' && key <= '9') {
            e.preventDefault();
            appendNumber(key);
            highlightButton(key);
        } else if (key === '+') {
            e.preventDefault();
            appendOperator('+');
            highlightButton('+');
        } else if (key === '-') {
            e.preventDefault();
            appendOperator('-');
            highlightButton('-');
        } else if (key === '*') {
            e.preventDefault();
            appendOperator('*');
            highlightButton('*');
        } else if (key === '/') {
            e.preventDefault();
            appendOperator('/');
            highlightButton('/');
        } else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            calculateResult();
            highlightButton('Enter');
        } else if (key === 'Escape') {
            e.preventDefault();
            clearDisplay();
            highlightButton('Escape');
        } else if (key === 'Backspace') {
            e.preventDefault();
            deleteLast();
            highlightButton('Backspace');
        } else if (key === '.' || key === ',') {
            e.preventDefault();
            appendDecimal();
            highlightButton('.');
        } else if (key === '%') {
            e.preventDefault();
            calculatePercent();
            highlightButton('%');
        }
    });
}

function highlightButton(dataKey) {
    const containers = currentMode === 'scientific' ? scientificButtons : standardButtons;
    const btn = containers.querySelector(`button[data-key="${dataKey}"]`);
    if (btn) {
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 150);
    }
}

// ---- Preferences (Local Storage) ----
function savePreferences() {
    try {
        const prefs = {
            theme: currentTheme,
            rupiah: toggleRupiah.checked,
            idFormat: toggleFormat.checked,
            soundEnabled: soundEnabled,
            soundVolume: soundVolume,
            mode: currentMode,
            history: calculationHistory.slice(0, 20)
        };
        localStorage.setItem('kalkulatorIndonesiaPro', JSON.stringify(prefs));
    } catch (e) { /* ignore storage errors */ }
}

function loadPreferences() {
    try {
        const saved = localStorage.getItem('kalkulatorIndonesiaPro');
        if (saved) {
            const prefs = JSON.parse(saved);
            if (prefs.theme) setTheme(prefs.theme);
            if (typeof prefs.rupiah === 'boolean') toggleRupiah.checked = prefs.rupiah;
            if (typeof prefs.idFormat === 'boolean') toggleFormat.checked = prefs.idFormat;
            if (typeof prefs.soundEnabled === 'boolean') soundEnabled = prefs.soundEnabled;
            if (typeof prefs.soundVolume === 'number') {
                soundVolume = prefs.soundVolume;
                volumeRange.value = Math.round(soundVolume * 1000);
                volumeValueDisplay.textContent = Math.round(soundVolume * 1000) + '%';
            }
            if (prefs.mode) switchMode(prefs.mode);
            if (Array.isArray(prefs.history)) {
                calculationHistory = prefs.history;
                renderHistory();
            }
        }
        updateCurrencyDisplay();
        updateSoundIndicator();
    } catch (e) { /* ignore storage errors */ }
}

function updateSoundIndicator() {
    if (soundEnabled) {
        soundIndicator.classList.add('active');
        soundIndicator.title = 'Suara: Aktif (klik untuk matikan)';
    } else {
        soundIndicator.classList.remove('active');
        soundIndicator.title = 'Suara: Mati (klik untuk aktifkan)';
    }
}

// ---- Event Listeners ----
function initEventListeners() {
    // Toggle Rupiah
    toggleRupiah.addEventListener('change', () => {
        updateCurrencyDisplay();
        if (rawDisplayValue && rawDisplayValue !== errorMsg && rawDisplayValue !== infinityMsg) {
            updateFormattedDisplay(rawDisplayValue);
        }
    });

    // Toggle ID Format
    toggleFormat.addEventListener('change', () => {
        if (rawDisplayValue && rawDisplayValue !== errorMsg && rawDisplayValue !== infinityMsg) {
            updateFormattedDisplay(rawDisplayValue);
        }
        renderHistory();
        savePreferences();
    });

    // Theme button
    document.getElementById('btnTheme').addEventListener('click', () => {
        themePanel.classList.toggle('open');
        historyPanel.classList.remove('open');
        toolsPanel.classList.remove('open');
        document.getElementById('btnTheme').classList.toggle('active', themePanel.classList.contains('open'));
        document.getElementById('btnHistory').classList.remove('active');
        document.getElementById('btnTools').classList.remove('active');
    });

    // Theme selection
    document.querySelectorAll('.theme-option').forEach(opt => {
        opt.addEventListener('click', () => {
            setTheme(opt.dataset.theme);
        });
    });

    // History button
    document.getElementById('btnHistory').addEventListener('click', () => {
        historyPanel.classList.toggle('open');
        themePanel.classList.remove('open');
        toolsPanel.classList.remove('open');
        document.getElementById('btnHistory').classList.toggle('active', historyPanel.classList.contains('open'));
        document.getElementById('btnTheme').classList.remove('active');
        document.getElementById('btnTools').classList.remove('active');
    });

    // Clear history
    document.getElementById('btnClearHistory').addEventListener('click', clearHistory);

    // Export history
    document.getElementById('btnExportHistory').addEventListener('click', exportHistoryCSV);

    // Copy button
    document.getElementById('btnCopy').addEventListener('click', copyToClipboard);

    // Financial tools button
    document.getElementById('btnTools').addEventListener('click', () => {
        toolsPanel.classList.toggle('open');
        themePanel.classList.remove('open');
        historyPanel.classList.remove('open');
        document.getElementById('btnTools').classList.toggle('active', toolsPanel.classList.contains('open'));
        document.getElementById('btnTheme').classList.remove('active');
        document.getElementById('btnHistory').classList.remove('active');
    });

    // Tool tabs
    document.querySelectorAll('.tool-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.tool-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            document.querySelectorAll('.tool-content').forEach(c => c.classList.remove('active'));
            document.getElementById('tool' + tab.dataset.tool.charAt(0).toUpperCase() + tab.dataset.tool.slice(1)).classList.add('active');
        });
    });

    // Tax type change
    document.getElementById('taxType').addEventListener('change', (e) => {
        document.getElementById('customTaxRow').classList.toggle('hidden', e.target.value !== 'custom');
    });

    // Tool calculate buttons
    document.getElementById('btnCalcTax').addEventListener('click', calculateTax);
    document.getElementById('btnCalcDiscount').addEventListener('click', calculateDiscount);
    document.getElementById('btnCalcLoan').addEventListener('click', calculateLoan);

    // Currency converter
    document.getElementById('btnConvert').addEventListener('click', convertCurrency);
    document.getElementById('btnSwapCurrency').addEventListener('click', swapCurrency);

    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            switchMode(tab.dataset.mode);
        });
    });

    // Minimize
    document.getElementById('btnMinimize').addEventListener('click', minimize);

    // Restore from minimized
    document.getElementById('btnRestore').addEventListener('click', restore);
    minimizedBar.addEventListener('click', restore);

    // Maximize / Restore
    document.getElementById('btnMaxRestore').addEventListener('click', toggleMaximize);

    // Pop out
    document.getElementById('btnPopup').addEventListener('click', popOutWindow);

    // Double-click title bar to maximize
    titleBar.addEventListener('dblclick', (e) => {
        if (!e.target.closest('.title-btn')) {
            toggleMaximize();
        }
    });

    // Sound toggle
    soundIndicator.addEventListener('click', (e) => {
        if (e.shiftKey) {
            volumeSliderContainer.classList.toggle('open');
            return;
        }
        soundEnabled = !soundEnabled;
        updateSoundIndicator();
        savePreferences();
        if (soundEnabled) playClickSound();
    });

    // Volume slider
    volumeRange.addEventListener('input', () => {
        soundVolume = volumeRange.value / 1000;
        volumeValueDisplay.textContent = volumeRange.value + '%';
        savePreferences();
    });

    // Long press on sound indicator to show volume
    let soundPressTimer;
    soundIndicator.addEventListener('mousedown', () => {
        soundPressTimer = setTimeout(() => {
            volumeSliderContainer.classList.toggle('open');
        }, 500);
    });
    soundIndicator.addEventListener('mouseup', () => clearTimeout(soundPressTimer));
    soundIndicator.addEventListener('mouseleave', () => clearTimeout(soundPressTimer));

    // Button ripple animation feedback
    document.querySelectorAll('.buttons button').forEach(btn => {
        btn.addEventListener('mousedown', () => {
            btn.classList.add('pressed');
        });
        btn.addEventListener('mouseup', () => {
            setTimeout(() => btn.classList.remove('pressed'), 100);
        });
        btn.addEventListener('mouseleave', () => {
            btn.classList.remove('pressed');
        });
    });

    // Auto-format tool inputs with dots
    ['taxAmount', 'discountPrice', 'loanAmount', 'convertAmount'].forEach(id => {
        const input = document.getElementById(id);
        input.addEventListener('input', () => {
            let val = input.value.replace(/[^\d]/g, '');
            if (val) {
                input.value = val.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            }
        });
    });
}

// ---- Initialize ----
function init() {
    loadPreferences();
    initDrag();
    initResize();
    initKeyboard();
    initEventListeners();

    // Set initial theme option as active
    document.querySelectorAll('.theme-option').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.theme === currentTheme);
    });
}

// Start
document.addEventListener('DOMContentLoaded', init);
