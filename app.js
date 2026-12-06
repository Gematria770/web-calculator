/**
 * Калькулятор: логика отделена от DOM.
 *
 * Вся арифметика идёт через состояние `state`, а `press(key)` — единственная
 * точка входа, которую вызывают и кнопки, и клавиатура. Поэтому поведение
 * одинаковое для мыши, тапа и клавиш, и его удобно проверять тестами.
 */
(function () {
  'use strict';

  const MAX_DIGITS = 15;
  const ERROR_TEXT = 'Ошибка';

  const state = {
    current: '0', // то, что сейчас на экране: строка, чтобы не терять "0." и хвостовые нули
    previous: null, // левый операнд, число
    operator: null, // '+', '-', '*', '/'
    overwrite: true, // следующий ввод заменяет текущее значение
    memory: 0,
    error: false,
    repeatOp: null, // для повторного нажатия "="
    repeatOperand: null,
  };

  /* ---------- Математика ---------- */

  /** Убирает хвост плавающей точки: 0.1 + 0.2 -> 0.3, а не 0.30000000000000004. */
  function normalize(value) {
    if (!Number.isFinite(value)) return value;
    const rounded = Number(value.toPrecision(12));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /** Возвращает число или null, если операция невозможна (деление на ноль). */
  function calculate(left, operator, right) {
    let result;
    switch (operator) {
      case '+':
        result = left + right;
        break;
      case '-':
        result = left - right;
        break;
      case '*':
        result = left * right;
        break;
      case '/':
        if (right === 0) return null;
        result = left / right;
        break;
      default:
        return null;
    }
    if (!Number.isFinite(result)) return null;
    return normalize(result);
  }

  /* ---------- Действия ---------- */

  function clearAll() {
    state.current = '0';
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    state.error = false;
    state.repeatOp = null;
    state.repeatOperand = null;
  }

  function setError() {
    state.error = true;
    state.current = '0';
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    state.repeatOp = null;
    state.repeatOperand = null;
  }

  function inputDigit(digit) {
    if (state.error) clearAll();

    if (state.overwrite) {
      state.current = digit;
      state.overwrite = false;
    } else if (state.current === '0') {
      state.current = digit;
    } else if (countDigits(state.current) < MAX_DIGITS) {
      state.current += digit;
    }
    state.repeatOp = null;
  }

  function inputDot() {
    if (state.error) clearAll();

    if (state.overwrite) {
      state.current = '0.';
      state.overwrite = false;
    } else if (!state.current.includes('.')) {
      state.current += '.';
    }
  }

  function countDigits(str) {
    return str.replace(/[-.]/g, '').length;
  }

  function backspace() {
    if (state.error) {
      clearAll();
      return;
    }
    if (state.overwrite) return; // на результате стирать нечего
    const trimmed = state.current.slice(0, -1);
    state.current = trimmed === '' || trimmed === '-' ? '0' : trimmed;
  }

  function toggleSign() {
    if (state.error) return;
    if (state.current === '0') return;
    state.current = state.current.startsWith('-')
      ? state.current.slice(1)
      : '-' + state.current;
    state.overwrite = false;
  }

  /**
   * Процент по логике карманного калькулятора:
   *   200 + 10 %  -> 10% от 200 = 20,  после "=" получится 220
   *   50  × 10 %  -> 10% = 0.1,        после "=" получится 5
   *   50 %        -> 0.5
   */
  function applyPercent() {
    if (state.error) return;
    const current = Number(state.current);
    let value = current / 100;

    if (state.operator !== null && state.previous !== null) {
      if (state.operator === '+' || state.operator === '-') {
        value = (state.previous * current) / 100;
      }
    }

    state.current = String(normalize(value));
    state.overwrite = true;
    state.repeatOp = null;
  }

  function setOperator(operator) {
    if (state.error) return;

    if (state.operator !== null && !state.overwrite) {
      // Цепочка вида 2 + 3 + : сначала считаем промежуточный результат.
      const result = calculate(state.previous, state.operator, Number(state.current));
      if (result === null) {
        setError();
        return;
      }
      state.previous = result;
      state.current = String(result);
    } else if (state.previous === null) {
      state.previous = Number(state.current);
    }

    state.operator = operator;
    state.overwrite = true;
    state.repeatOp = null;
    state.repeatOperand = null;
  }

  function equals() {
    if (state.error) return;

    if (state.operator === null) {
      if (state.repeatOp !== null) {
        const repeated = calculate(Number(state.current), state.repeatOp, state.repeatOperand);
        if (repeated === null) {
          setError();
          return;
        }
        state.current = String(repeated);
        state.overwrite = true;
      }
      return;
    }

    const operand = Number(state.current);
    const result = calculate(state.previous, state.operator, operand);
    if (result === null) {
      setError();
      return;
    }

    state.repeatOp = state.operator;
    state.repeatOperand = operand;
    state.current = String(result);
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
  }

  function memoryAdd(sign) {
    if (state.error) return;
    state.memory = normalize(state.memory + sign * Number(state.current));
    if (Object.is(state.memory, -0)) state.memory = 0;
    // Как в карманных калькуляторах: после M+/M− следующая цифра начинает новое число.
    state.overwrite = true;
    state.repeatOp = null;
  }

  function memoryRecall() {
    state.current = String(state.memory);
    state.overwrite = true;
    state.error = false;
    state.repeatOp = null;
  }

  function memoryClear() {
    state.memory = 0;
  }

  /* ---------- Диспетчер ---------- */

  function press(key) {
    if (/^[0-9]$/.test(key)) return inputDigit(key);

    switch (key) {
      case '.':
        return inputDot();
      case 'C':
        return clearAll();
      case 'back':
        return backspace();
      case 'neg':
        return toggleSign();
      case '%':
        return applyPercent();
      case '+':
      case '-':
      case '*':
      case '/':
        return setOperator(key);
      case '=':
        return equals();
      case 'M+':
        return memoryAdd(1);
      case 'M-':
        return memoryAdd(-1);
      case 'MR':
        return memoryRecall();
      case 'MC':
        return memoryClear();
      default:
        return undefined;
    }
  }

  /* ---------- Отрисовка ---------- */

  const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  /** Добавляет пробелы между разрядами и сохраняет «хвост» из цифр после точки. */
  function pretty(raw) {
    if (raw === '') return '0';
    const negative = raw.startsWith('-');
    const body = negative ? raw.slice(1) : raw;

    if (/[eE]/.test(body)) return (negative ? '-' : '') + body;

    const dot = body.indexOf('.');
    const integer = dot === -1 ? body : body.slice(0, dot);
    const fraction = dot === -1 ? '' : body.slice(dot);
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    return (negative ? '-' : '') + grouped + fraction;
  }

  const elements = {};

  function render() {
    const display = elements.display;
    const expression = elements.expression;

    display.textContent = state.error ? ERROR_TEXT : pretty(state.current);
    display.dataset.value = state.error ? 'Error' : state.current;
    display.classList.toggle('is-error', state.error);

    expression.textContent =
      !state.error && state.operator !== null && state.previous !== null
        ? `${pretty(String(state.previous))} ${symbols[state.operator]}`
        : '';

    elements.memoryBadge.classList.toggle('is-visible', state.memory !== 0);

    const noMemory = state.memory === 0;
    elements.memoryClear.disabled = noMemory;
    elements.memoryRecall.disabled = noMemory;

    elements.operatorKeys.forEach((button) => {
      button.classList.toggle(
        'is-active',
        !state.overwrite && state.operator === button.dataset.key,
      );
    });
  }

  /* ---------- Ввод ---------- */

  const keyboardMap = {
    Enter: '=',
    '=': '=',
    Escape: 'C',
    Delete: 'C',
    Backspace: 'back',
    '%': '%',
    '+': '+',
    '-': '-',
    '*': '*',
    x: '*',
    X: '*',
    '/': '/',
    '.': '.',
    ',': '.',
  };

  function bindEvents() {
    elements.keys.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-key]');
      if (!button) return;
      press(button.dataset.key);
      render();
    });

    document.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = keyboardMap[event.key] ?? (/^[0-9]$/.test(event.key) ? event.key : null);
      if (key === null) return;

      event.preventDefault();
      press(key);
      render();
    });
  }

  function init() {
    elements.display = document.getElementById('display');
    elements.expression = document.getElementById('expression');
    elements.memoryBadge = document.getElementById('memory-indicator');
    elements.keys = document.getElementById('keys');
    elements.memoryClear = document.querySelector('[data-key="MC"]');
    elements.memoryRecall = document.querySelector('[data-key="MR"]');
    elements.operatorKeys = Array.from(document.querySelectorAll('[data-key="+"], [data-key="-"], [data-key="*"], [data-key="/"]'));

    bindEvents();
    render();
  }

  // Для отладки из консоли: window.calculator.press('5') сразу обновляет экран.
  window.calculator = {
    state,
    press: (key) => {
      press(key);
      render();
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
