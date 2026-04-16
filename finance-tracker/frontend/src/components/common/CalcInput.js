/**
 * CalcInput.js — поле ввода со встроенным калькулятором
 *
 * При вводе выражений типа 100*3+50, 1000/4, (500+200)*2
 * показывает живой результат и применяет его по Enter или клику =
 *
 * Props:
 *   value        — текущее значение (string или number)
 *   onChange     — fn(newValue: string) — вызывается с вычисленным числом или raw строкой
 *   placeholder  — placeholder
 *   className    — CSS класс (по умолчанию "form-input")
 *   style        — доп. стили
 *   min          — минимум (default: 0)
 *   disabled     — заблокировать
 */

import React, { useState, useRef, useEffect } from 'react';
import { Calculator, Check, X } from 'lucide-react';

// Безопасное вычисление математического выражения
function safeEval(expr) {
  if (!expr || typeof expr !== 'string') return null;
  const cleaned = expr
    .replace(/\s/g, '')
    .replace(/,/g, '.')    // запятая как десятичный разделитель
    .replace(/[×x]/g, '*') // ×, x → *
    .replace(/÷/g, '/')    // ÷ → /
    .replace(/−/g, '-');   // минус-тире → минус

  // Проверяем что строка содержит только цифры и операторы
  if (!/^[\d\s\+\-\*\/\.\(\)]+$/.test(cleaned)) return null;
  // Должен содержать хотя бы один оператор чтобы считаться выражением
  if (!/[\+\-\*\/\(\)]/.test(cleaned)) return null;

  try {
    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + cleaned + ')')();
    if (typeof result !== 'number' || !isFinite(result) || result < 0) return null;
    return Math.round(result * 100) / 100; // округляем до 2 знаков
  } catch {
    return null;
  }
}

// Форматирует результат красиво
function formatResult(val) {
  if (val === null) return null;
  return val % 1 === 0 ? val.toString() : val.toFixed(2);
}

export default function CalcInput({
  value = '',
  onChange,
  placeholder = '0.00',
  className = 'form-input',
  style = {},
  min = 0,
  disabled = false,
  ...rest
}) {
  const [rawInput, setRawInput] = useState(String(value || ''));
  const [isCalcMode, setIsCalcMode] = useState(false);
  const [calcResult, setCalcResult] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const inputRef = useRef(null);

  // Синхронизируем внешнее value → rawInput (только при смене через пропс)
  useEffect(() => {
    const ext = String(value || '');
    if (ext !== rawInput && !isCalcMode) {
      setRawInput(ext);
    }
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value;
    setRawInput(raw);
    setAccepted(false);

    // Пробуем вычислить
    const result = safeEval(raw);
    if (result !== null) {
      setIsCalcMode(true);
      setCalcResult(result);
      // Передаём сырую строку пока не нажат Enter/=
      onChange && onChange(raw);
    } else {
      setIsCalcMode(false);
      setCalcResult(null);
      onChange && onChange(raw);
    }
  };

  const applyResult = () => {
    if (calcResult !== null) {
      const val = formatResult(calcResult);
      setRawInput(val);
      setIsCalcMode(false);
      setCalcResult(null);
      setAccepted(true);
      onChange && onChange(val);
      setTimeout(() => setAccepted(false), 1200);
    }
  };

  const cancelCalc = () => {
    setIsCalcMode(false);
    setCalcResult(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && isCalcMode && calcResult !== null) {
      e.preventDefault();
      applyResult();
    }
    if (e.key === 'Escape' && isCalcMode) {
      cancelCalc();
    }
  };

  const borderColor = isCalcMode
    ? 'var(--accent)'
    : accepted
    ? 'var(--green)'
    : undefined;

  const boxShadow = isCalcMode
    ? '0 0 0 2px var(--accent-light)'
    : accepted
    ? '0 0 0 2px var(--green-light)'
    : undefined;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {/* Иконка калькулятора слева */}
      <div style={{
        position: 'absolute', left: 10, top: '50%',
        transform: isCalcMode ? 'translateY(-50%) scale(1.1)' : 'translateY(-50%)',
        color: isCalcMode ? 'var(--accent)' : accepted ? 'var(--green)' : 'var(--text-muted)',
        transition: 'all 0.2s ease',
        pointerEvents: 'none', zIndex: 1,
      }}>
        {accepted
          ? <Check size={13} />
          : <Calculator size={13} />}
      </div>

      <input
        ref={inputRef}
        value={rawInput}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={className}
        disabled={disabled}
        style={{
          paddingLeft: 32,
          paddingRight: isCalcMode ? 100 : 10,
          borderColor,
          boxShadow,
          transition: 'border-color 0.2s, box-shadow 0.2s',
          fontFamily: isCalcMode ? 'DM Mono, monospace' : undefined,
          ...style,
        }}
        {...rest}
      />

      {/* Панель результата */}
      {isCalcMode && calcResult !== null && (
        <div style={{
          position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
          display: 'flex', alignItems: 'center', gap: 4,
          animation: 'calc-pop 0.15s ease',
        }}>
          {/* Результат */}
          <div style={{
            background: 'var(--accent)', color: 'white',
            borderRadius: 6, padding: '2px 7px',
            fontSize: 11, fontFamily: 'DM Mono, monospace', fontWeight: 700,
            cursor: 'pointer', userSelect: 'none',
            whiteSpace: 'nowrap',
          }}
            onClick={applyResult}
            title="Нажмите чтобы применить (или Enter)"
          >
            = {formatResult(calcResult)}
          </div>
          {/* Отмена */}
          <button
            type="button"
            onClick={cancelCalc}
            style={{
              background: 'var(--bg-overlay)', border: 'none', borderRadius: 5,
              color: 'var(--text-muted)', cursor: 'pointer', padding: '2px 4px',
              display: 'flex', alignItems: 'center',
            }}
          >
            <X size={10} />
          </button>
        </div>
      )}

      {/* Подсказка под полем когда в режиме калькулятора */}
      {isCalcMode && (
        <div style={{
          position: 'absolute', left: 0, top: '100%', marginTop: 4,
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '5px 10px',
          fontSize: 11, color: 'var(--text-muted)',
          whiteSpace: 'nowrap', zIndex: 10,
          boxShadow: 'var(--shadow-md)',
          animation: 'calc-pop 0.15s ease',
        }}>
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>↵ Enter</span> или нажми на результат чтобы применить · <span style={{ color: 'var(--text-muted)' }}>Esc — отмена</span>
        </div>
      )}

      <style>{`
        @keyframes calc-pop {
          from { opacity: 0; transform: translateY(-50%) scale(0.9); }
          to   { opacity: 1; transform: translateY(-50%) scale(1); }
        }
      `}</style>
    </div>
  );
}