import { useState, useEffect, useCallback, useMemo } from "react";

const OPERATORS = ["+", "-", "×", "÷"] as const;
type Operator = (typeof OPERATORS)[number];

function evaluateExpression(expr: string): string {
  if (!expr) return "";

  const cleaned = expr.replace(/[+\-×÷.]+$/, "");
  if (!cleaned) return "";

  const normalized = cleaned
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");

  if (!/[+\-*/()]/.test(normalized)) return "";

  try {
    const tokens = normalized.match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
    if (!tokens) return "";

    let pos = 0;

    const parseExpression = (): number => {
      let left = parseTerm();
      while (tokens[pos] === "+" || tokens[pos] === "-") {
        const op = tokens[pos++];
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parseFactor();
      while (tokens[pos] === "*" || tokens[pos] === "/") {
        const op = tokens[pos++];
        const right = parseFactor();
        if (op === "/" && right === 0) return NaN;
        left = op === "*" ? left * right : left / right;
      }
      return left;
    };

    const parseFactor = (): number => {
      if (tokens[pos] === "(") {
        pos++;
        const val = parseExpression();
        pos++;
        return val;
      }
      if (tokens[pos] === "-") {
        pos++;
        return -parseFactor();
      }
      return parseFloat(tokens[pos++]);
    };

    const result = parseExpression();
    if (Number.isNaN(result) || !Number.isFinite(result)) return "Error";
    return String(Number(result.toFixed(8)));
  } catch {
    return "";
  }
}

export default function App() {
  const [expression, setExpression] = useState<string>("0");
  const [isResultFinal, setIsResultFinal] = useState<boolean>(false);
  const [lastEquation, setLastEquation] = useState<string>("");

  const liveResult = useMemo(() => {
    if (isResultFinal) return "";
    return evaluateExpression(expression);
  }, [expression, isResultFinal]);

  const handleNumber = useCallback(
    (num: string) => {
      setExpression((prev) => {
        if (isResultFinal || prev === "Error") {
          setIsResultFinal(false);
          setLastEquation("");
          return num === "00" ? "0" : num;
        }

        const parts = prev.split(/[+\-×÷]/);
        const currentSegment = parts[parts.length - 1];

        if (currentSegment === "0") {
          if (num === "0" || num === "00") return prev;
          return prev.slice(0, -1) + num;
        }

        if (currentSegment === "" && num === "00") {
          return prev + "0";
        }

        return prev + num;
      });
    },
    [isResultFinal],
  );

  const handleOperator = useCallback(
    (op: Operator) => {
      setExpression((prev) => {
        if (prev === "Error") return "0" + op;

        if (isResultFinal) {
          setIsResultFinal(false);
          setLastEquation("");
          return prev + op;
        }

        const lastChar = prev.slice(-1);
        if (OPERATORS.includes(lastChar as Operator)) {
          return prev.slice(0, -1) + op;
        }
        if (lastChar === ".") {
          return prev.slice(0, -1) + op;
        }
        return prev + op;
      });
    },
    [isResultFinal],
  );

  const handlePercent = useCallback(() => {
    setExpression((prev) => {
      if (prev === "Error" || prev === "0") return prev;
      if (isResultFinal) {
        setIsResultFinal(false);
        setLastEquation("");
      }
      const lastChar = prev.slice(-1);
      if (
        OPERATORS.includes(lastChar as Operator) ||
        lastChar === "%" ||
        lastChar === "."
      ) {
        return prev;
      }
      return prev + "%";
    });
  }, [isResultFinal]);

  const handleDecimal = useCallback(() => {
    setExpression((prev) => {
      if (isResultFinal || prev === "Error") {
        setIsResultFinal(false);
        setLastEquation("");
        return "0.";
      }

      const lastChar = prev.slice(-1);
      if (OPERATORS.includes(lastChar as Operator)) {
        return prev + "0.";
      }

      const parts = prev.split(/[+\-×÷]/);
      const currentSegment = parts[parts.length - 1];
      if (currentSegment.includes(".")) return prev;

      return prev + ".";
    });
  }, [isResultFinal]);

  const handleEquals = useCallback(() => {
    if (isResultFinal || expression === "Error") return;
    const finalAns = evaluateExpression(expression);
    if (!finalAns) return;

    setLastEquation(expression);
    setExpression(finalAns);
    setIsResultFinal(true);
  }, [expression, isResultFinal]);

  const handleClear = useCallback(() => {
    setExpression("0");
    setLastEquation("");
    setIsResultFinal(false);
  }, []);

  const handleDelete = useCallback(() => {
    if (isResultFinal || expression === "Error") {
      handleClear();
      return;
    }
    setExpression((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
  }, [expression, isResultFinal, handleClear]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;

      if (key >= "0" && key <= "9") {
        e.preventDefault();
        handleNumber(key);
      } else if (key === ".") {
        e.preventDefault();
        handleDecimal();
      } else if (key === "+") {
        e.preventDefault();
        handleOperator("+");
      } else if (key === "-") {
        e.preventDefault();
        handleOperator("-");
      } else if (key === "*") {
        e.preventDefault();
        handleOperator("×");
      } else if (key === "/") {
        e.preventDefault();
        handleOperator("÷");
      } else if (key === "%") {
        e.preventDefault();
        handlePercent();
      } else if (key === "Enter" || key === "=") {
        e.preventDefault();
        handleEquals();
      } else if (key === "Backspace") {
        e.preventDefault();
        handleDelete();
      } else if (key === "Escape" || key === "Delete") {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleNumber,
    handleDecimal,
    handleOperator,
    handlePercent,
    handleEquals,
    handleDelete,
    handleClear,
  ]);

  const btnBase =
    "h-14 sm:h-16 rounded-2xl text-xl sm:text-2xl font-medium transition-all duration-150 active:scale-95 flex items-center justify-center cursor-pointer select-none touch-manipulation [-webkit-tap-highlight-color:transparent] border";

  const topLineSize =
    expression.length > 14
      ? "text-2xl sm:text-3xl"
      : expression.length > 10
        ? "text-3xl sm:text-4xl"
        : "text-4xl sm:text-5xl";

  return (
    <div className="relative min-h-dvh bg-[#110d1b] flex flex-col items-center justify-center p-3 sm:p-6 overflow-hidden">
      {/* Soft Ambient Aesthetic Glow Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-rose-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-violet-500/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />

      {/* Frosted Glass Calculator Card */}
      <div className="relative w-full max-w-[340px] sm:max-w-sm bg-white/[0.06] backdrop-blur-2xl border border-white/15 rounded-[2rem] p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
        {/* Two-Line Display Screen */}
        <div className="bg-[#0b0813]/80 rounded-2xl px-4 py-5 mb-5 text-right border border-white/10 min-h-[124px] flex flex-col justify-end overflow-hidden shadow-inner">
          {isResultFinal && lastEquation && (
            <div className="text-rose-200/50 text-sm sm:text-base mb-1 truncate">
              {lastEquation}
            </div>
          )}

          {/* Line 1: Full Problem (Scrollbar Removed) */}
          <div
            className={`text-rose-50 ${topLineSize} font-normal tracking-tight leading-tight overflow-x-auto overflow-y-hidden no-scrollbar whitespace-nowrap`}
          >
            {expression}
          </div>

          {/* Line 2: Live Preview Result */}
          <div className="text-rose-300/75 text-2xl sm:text-3xl font-normal h-9 mt-1 truncate">
            {liveResult}
          </div>
        </div>

        {/* 4x5 Aesthetic Keypad Grid */}
        <div className="grid grid-cols-4 gap-3">
          {/* Top Utility Row: Soft Rose-Pink Tint */}
          <button
            type="button"
            onClick={handleClear}
            className={`${btnBase} bg-rose-500/20 border-rose-400/25 text-rose-200 hover:bg-rose-500/30`}
          >
            AC
          </button>
          <button
            type="button"
            onClick={handlePercent}
            className={`${btnBase} bg-rose-500/20 border-rose-400/25 text-rose-200 hover:bg-rose-500/30`}
          >
            %
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Backspace"
            className={`${btnBase} bg-rose-500/20 border-rose-400/25 text-rose-200 hover:bg-rose-500/30`}
          >
            ⌫
          </button>
          <button
            type="button"
            onClick={() => handleOperator("÷")}
            className={`${btnBase} bg-violet-500/25 border-violet-400/30 text-violet-200 hover:bg-violet-500/35 text-2xl`}
          >
            ÷
          </button>

          {/* Row 2 */}
          {["7", "8", "9"].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => handleNumber(n)}
              className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator("×")}
            className={`${btnBase} bg-violet-500/25 border-violet-400/30 text-violet-200 hover:bg-violet-500/35 text-2xl`}
          >
            ×
          </button>

          {/* Row 3 */}
          {["4", "5", "6"].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => handleNumber(n)}
              className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator("-")}
            className={`${btnBase} bg-violet-500/25 border-violet-400/30 text-violet-200 hover:bg-violet-500/35 text-2xl`}
          >
            −
          </button>

          {/* Row 4 */}
          {["1", "2", "3"].map((n) => (
            <button
              type="button"
              key={n}
              onClick={() => handleNumber(n)}
              className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator("+")}
            className={`${btnBase} bg-violet-500/25 border-violet-400/30 text-violet-200 hover:bg-violet-500/35 text-2xl`}
          >
            +
          </button>

          {/* Row 5 */}
          <button
            type="button"
            onClick={() => handleNumber("00")}
            className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
          >
            00
          </button>
          <button
            type="button"
            onClick={() => handleNumber("0")}
            className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDecimal}
            className={`${btnBase} bg-white/[0.06] border-white/10 text-rose-50 hover:bg-white/[0.12]`}
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className={`${btnBase} bg-gradient-to-br from-rose-400 to-violet-500 border-white/25 text-white shadow-lg shadow-rose-500/25 hover:brightness-110 text-2xl`}
          >
            =
          </button>
        </div>
      </div>

      <p className="hidden md:block text-rose-200/40 text-xs mt-4">
        Keyboard supported: Numbers, +, -, *, /, %, Enter, Backspace, Esc
      </p>
    </div>
  );
}
