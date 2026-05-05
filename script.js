/* ============================================
   Kalkulator Indonesia Pro - JavaScript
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

let operatorPressed = false;
let decimalPressedInCurrentNumber = false;
let rawDisplayValue = '';
let lastExpression = '';
let memoryValue = 0;
let calculationHistory = [];
let currentTheme = 'default';
let soundEnabled = true;
let isMaximized = false;
let isDragging = false;
let isResizing = false;
let dragOffset = { x: 0, y: 0 };

const errorMsg = 'Error';
const infinityMsg = 'Infinity';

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
        gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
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
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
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
    if (value === errorMsg || value === infinityMsg || value === 'Neg \u221a Error') return value;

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
    if (display.value === errorMsg || display.value === infinityMsg || display.value === 'Neg \u221a Error') {
        clearDisplay();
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
}

function deleteLast() {
    playClickSound();
    const currentValue = rawDisplayValue;
    if (currentValue === errorMsg || currentValue === infinityMsg || currentValue === 'Neg \u221a Error') {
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
        else if (currentValue < 0) { updateDisplay('Neg \u221a Error'); }
        else {
            const result = parseFloat(Math.sqrt(currentValue).toPrecision(12));
            const expr = '\u221a(' + formatResultForDisplay(String(currentValue)) + ')';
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
        .replace(/\*/g, ' \u00d7 ')
        .replace(/\//g, ' \u00f7 ')
        .replace(/\+/g, ' + ')
        .replace(/-/g, ' \u2212 ')
        .replace(/^\s*\u2212\s*/, '-');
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

function showCopyToast() {
    copyToast.classList.add('show');
    setTimeout(() => copyToast.classList.remove('show'), 1500);
}

// ---- Pop Out Window ----
function popOutWindow() {
    const width = 380;
    const height = 650;
    const left = (screen.width - width) / 2;
    const top = (screen.height - height) / 2;
    const popup = window.open(
        window.location.href,
        'KalkulatorIndonesiaPro',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,menubar=no,toolbar=no,location=no,status=no`
    );
    if (popup) popup.focus();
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

        // Ignore keyboard input when typing in other inputs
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
    const btn = document.querySelector(`button[data-key="${dataKey}"]`);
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
        document.getElementById('btnTheme').classList.toggle('active', themePanel.classList.contains('open'));
        document.getElementById('btnHistory').classList.remove('active');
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
        document.getElementById('btnHistory').classList.toggle('active', historyPanel.classList.contains('open'));
        document.getElementById('btnTheme').classList.remove('active');
    });

    // Clear history
    document.getElementById('btnClearHistory').addEventListener('click', clearHistory);

    // Copy button
    document.getElementById('btnCopy').addEventListener('click', copyToClipboard);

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
    soundIndicator.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        updateSoundIndicator();
        savePreferences();
        if (soundEnabled) playClickSound();
    });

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
