/**
 * Tiny, dependency-free math expression compiler for Docs graphs.
 * Supports: + - * / ^, parentheses, unary minus, variables, and a small
 * function set. Anything else throws — nothing is ever eval()'d.
 */

const FUNCS: Record<string, (x: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
};

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

type Token = { t: "num" | "id" | "op" | "lp" | "rp"; v: string };

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = src.replace(/\s+/g, "");
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      tokens.push({ t: "num", v: s.slice(i, j) });
      i = j;
    } else if (/[a-zA-Z_]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Z_0-9]/.test(s[j])) j++;
      tokens.push({ t: "id", v: s.slice(i, j) });
      i = j;
    } else if ("+-*/^".includes(c)) {
      tokens.push({ t: "op", v: c });
      i++;
    } else if (c === "(") {
      tokens.push({ t: "lp", v: c });
      i++;
    } else if (c === ")") {
      tokens.push({ t: "rp", v: c });
      i++;
    } else {
      throw new Error(`Noma'lum belgi: ${c}`);
    }
  }
  return tokens;
}

/** Insert implicit multiplication: 2x -> 2*x, 3(x+1) -> 3*(x+1), )x -> )*x */
function insertImplicitMul(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    const prev = out[out.length - 1];
    if (
      prev &&
      (prev.t === "num" || prev.t === "id" || prev.t === "rp") &&
      (cur.t === "num" || cur.t === "id" || cur.t === "lp") &&
      !(prev.t === "id" && cur.t === "lp" && prev.v in FUNCS)
    ) {
      out.push({ t: "op", v: "*" });
    }
    out.push(cur);
  }
  return out;
}

type Node =
  | { k: "num"; v: number }
  | { k: "var"; v: string }
  | { k: "bin"; op: string; l: Node; r: Node }
  | { k: "neg"; a: Node }
  | { k: "call"; f: string; a: Node };

function parse(tokens: Token[]): Node {
  let pos = 0;
  const peek = () => tokens[pos];

  function parseExpr(minPrec = 0): Node {
    let left = parseUnary();
    while (true) {
      const tk = peek();
      if (!tk || tk.t !== "op") break;
      const prec = tk.v === "+" || tk.v === "-" ? 1 : tk.v === "*" || tk.v === "/" ? 2 : 3;
      if (prec < minPrec) break;
      pos++;
      const right = parseExpr(tk.v === "^" ? prec : prec + 1);
      left = { k: "bin", op: tk.v, l: left, r: right };
    }
    return left;
  }

  function parseUnary(): Node {
    const tk = peek();
    if (tk && tk.t === "op" && (tk.v === "-" || tk.v === "+")) {
      pos++;
      const a = parseUnary();
      return tk.v === "-" ? { k: "neg", a } : a;
    }
    return parseAtom();
  }

  function parseAtom(): Node {
    const tk = peek();
    if (!tk) throw new Error("Ifoda tugallanmagan");
    if (tk.t === "num") {
      pos++;
      const n = Number(tk.v);
      if (!Number.isFinite(n)) throw new Error("Noto'g'ri son");
      return { k: "num", v: n };
    }
    if (tk.t === "id") {
      pos++;
      const name = tk.v.toLowerCase();
      if (name in FUNCS && peek()?.t === "lp") {
        pos++;
        const arg = parseExpr();
        if (peek()?.t !== "rp") throw new Error("Qavs yopilmagan");
        pos++;
        return { k: "call", f: name, a: arg };
      }
      if (name in CONSTS) return { k: "num", v: CONSTS[name] };
      return { k: "var", v: tk.v };
    }
    if (tk.t === "lp") {
      pos++;
      const inner = parseExpr();
      if (peek()?.t !== "rp") throw new Error("Qavs yopilmagan");
      pos++;
      return inner;
    }
    throw new Error("Kutilmagan belgi");
  }

  const node = parseExpr();
  if (pos !== tokens.length) throw new Error("Ifodada ortiqcha belgi bor");
  return node;
}

function evalNode(n: Node, scope: Record<string, number>): number {
  switch (n.k) {
    case "num":
      return n.v;
    case "var": {
      const v = scope[n.v];
      return typeof v === "number" ? v : NaN;
    }
    case "neg":
      return -evalNode(n.a, scope);
    case "call":
      return FUNCS[n.f](evalNode(n.a, scope));
    case "bin": {
      const a = evalNode(n.l, scope);
      const b = evalNode(n.r, scope);
      switch (n.op) {
        case "+": return a + b;
        case "-": return a - b;
        case "*": return a * b;
        case "/": return a / b;
        case "^": return Math.pow(a, b);
        default: return NaN;
      }
    }
  }
}

export type CompiledExpr = (scope: Record<string, number>) => number;

/** Compiles an expression once; returns null when it can't be parsed. */
export function compileExpr(src: string): CompiledExpr | null {
  try {
    const ast = parse(insertImplicitMul(tokenize(src)));
    return (scope) => evalNode(ast, scope);
  } catch {
    return null;
  }
}
