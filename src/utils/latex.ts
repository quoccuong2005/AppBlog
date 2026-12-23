// Đổi công thức LaTeX thường gặp thành HTML đọc được (chữ Unicode, chỉ số
// trên/dưới), không cần thư viện. Hỗ trợ: \frac, \sqrt, ^, _, chữ Hy Lạp, toán
// tử (± × ÷ ≤ ≥ ≠ ≈ ∞ ∑ ∫ → …), \text, \sin \log…, \vec \hat \bar. Lệnh không
// biết được giữ nguyên (bỏ dấu \) để người đọc vẫn thấy nội dung.

const SYMBOLS: Record<string, string> = {
  pm: '±',
  mp: '∓',
  times: '×',
  div: '÷',
  cdot: '·',
  ast: '∗',
  star: '⋆',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  approx: '≈',
  equiv: '≡',
  sim: '∼',
  simeq: '≃',
  cong: '≅',
  propto: '∝',
  ll: '≪',
  gg: '≫',
  infty: '∞',
  sum: '∑',
  prod: '∏',
  int: '∫',
  iint: '∬',
  oint: '∮',
  partial: '∂',
  nabla: '∇',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  Leftrightarrow: '⇔',
  leftrightarrow: '↔',
  implies: '⟹',
  iff: '⟺',
  mapsto: '↦',
  in: '∈',
  notin: '∉',
  ni: '∋',
  subset: '⊂',
  subseteq: '⊆',
  supset: '⊃',
  supseteq: '⊇',
  cup: '∪',
  cap: '∩',
  setminus: '∖',
  forall: '∀',
  exists: '∃',
  emptyset: '∅',
  varnothing: '∅',
  neg: '¬',
  land: '∧',
  lor: '∨',
  wedge: '∧',
  vee: '∨',
  angle: '∠',
  perp: '⊥',
  parallel: '∥',
  degree: '°',
  circ: '∘',
  ldots: '…',
  cdots: '⋯',
  dots: '…',
  vdots: '⋮',
  prime: '′',
  langle: '⟨',
  rangle: '⟩',
  lfloor: '⌊',
  rfloor: '⌋',
  lceil: '⌈',
  rceil: '⌉',
  mid: '∣',
  vert: '|',
  backslash: '\\',
  triangle: '△',
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'ϑ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  varpi: 'ϖ',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Upsilon: 'Υ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
};
/** Tên hàm viết đứng, không nghiêng. */
const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'lg',
  'exp',
  'lim',
  'max',
  'min',
  'sup',
  'inf',
  'det',
  'gcd',
  'deg',
  'dim',
  'mod',
]);
const TEXT_COMMANDS = new Set([
  'text',
  'mathrm',
  'mathbf',
  'mathit',
  'mathsf',
  'mathtt',
  'operatorname',
  'textbf',
  'textit',
  'mbox',
  'boldsymbol',
  'mathbb',
  'mathcal',
]);
const ACCENTS: Record<string, string> = {
  vec: '\u20D7',
  hat: '\u0302',
  bar: '\u0304',
  overline: '\u0305',
  tilde: '\u0303',
  dot: '\u0307',
  ddot: '\u0308',
};
const SPACES: Record<string, string> = {
  ',': ' ',
  ';': ' ',
  ':': ' ',
  ' ': ' ',
  '!': '',
  quad: '  ',
  qquad: '    ',
};
const DROP = new Set([
  'left',
  'right',
  'displaystyle',
  'textstyle',
  'limits',
  'nolimits',
  'big',
  'Big',
  'bigg',
  'Bigg',
]);

const SUP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '−': '⁻',
  '-': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  n: 'ⁿ',
  i: 'ⁱ',
  x: 'ˣ',
  y: 'ʸ',
  a: 'ᵃ',
  b: 'ᵇ',
  c: 'ᶜ',
  d: 'ᵈ',
  e: 'ᵉ',
  k: 'ᵏ',
  m: 'ᵐ',
  t: 'ᵗ',
  T: 'ᵀ',
  '′': '′',
};
const SUB: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '−': '₋',
  '-': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  o: 'ₒ',
  x: 'ₓ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  n: 'ₙ',
  m: 'ₘ',
  t: 'ₜ',
  r: 'ᵣ',
};

interface Piece {
  /** HTML đã escape. */
  html: string;
  /** Chữ thuần (để thử đổi sang ký tự chỉ số Unicode). */
  plain: string;
}

function escape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function join(pieces: Piece[]): Piece {
  return {
    html: pieces.map(piece => piece.html).join(''),
    plain: pieces.map(piece => piece.plain).join(''),
  };
}

function text(value: string, italic = false): Piece {
  const html = escape(value);
  return { html: italic ? `<i>${html}</i>` : html, plain: value };
}

function script(
  piece: Piece,
  map: Record<string, string>,
  tag: 'sup' | 'sub',
): Piece {
  const chars = Array.from(piece.plain);
  if (chars.length > 0 && chars.every(char => map[char])) {
    const value = chars.map(char => map[char]).join('');
    return { html: value, plain: value };
  }
  return { html: `<${tag}>${piece.html}</${tag}>`, plain: piece.plain };
}

/** Thêm ngoặc khi tử/mẫu dài hơn một ký hiệu, để a+b/c không bị đọc nhầm. */
function grouped(piece: Piece): Piece {
  const plain = piece.plain.trim();
  // Số nhiều chữ số (12, 3.5) không cần ngoặc; "2a", "b+c" thì cần.
  if (
    Array.from(plain).length <= 1 ||
    /^[\d.]+$/.test(plain) ||
    /^\(.*\)$/.test(plain)
  ) {
    return { html: piece.html.trim(), plain };
  }
  return { html: `(${piece.html.trim()})`, plain: `(${plain})` };
}

class Parser {
  private pos = 0;
  constructor(private readonly src: string) {}

  parse(stop?: string): Piece {
    const out: Piece[] = [];
    while (this.pos < this.src.length) {
      const char = this.src[this.pos];
      if (stop && char === stop) {
        return join(out);
      }
      out.push(this.atomWithScripts());
    }
    return join(out);
  }

  private atomWithScripts(): Piece {
    let base = this.atom();
    for (;;) {
      const char = this.src[this.pos];
      if (char === '^') {
        this.pos += 1;
        base = join([base, script(this.argument(), SUP, 'sup')]);
      } else if (char === '_') {
        this.pos += 1;
        base = join([base, script(this.argument(), SUB, 'sub')]);
      } else if (char === "'") {
        this.pos += 1;
        base = join([base, text('′')]);
      } else {
        return base;
      }
    }
  }

  /** Một đối số: {nhóm}, \lệnh hoặc một ký tự. */
  private argument(): Piece {
    this.skipSpaces();
    if (this.src[this.pos] === '{') {
      return this.group();
    }
    return this.atom();
  }

  private group(): Piece {
    this.pos += 1; // {
    const inner = this.parse('}');
    this.pos += 1; // }
    return inner;
  }

  private skipSpaces() {
    while (this.src[this.pos] === ' ') {
      this.pos += 1;
    }
  }

  private atom(): Piece {
    const char = this.src[this.pos];
    if (char === undefined) {
      return text('');
    }
    if (char === '{') {
      return this.group();
    }
    if (char === '}') {
      this.pos += 1;
      return text('');
    }
    if (char === '\\') {
      return this.command();
    }
    this.pos += 1;
    if (/\s/.test(char)) {
      return text(' ');
    }
    if (char === '-') {
      return text('−');
    }
    if (char === '*') {
      return text('∗');
    }
    if (/[A-Za-z]/.test(char)) {
      return text(char, true);
    }
    return text(char);
  }

  private command(): Piece {
    this.pos += 1; // \
    const match = this.src.slice(this.pos).match(/^[A-Za-z]+|^./);
    const name = match ? match[0] : '';
    this.pos += name.length;
    if (name === '\\') {
      return { html: '<br>', plain: ' ' };
    }
    if (name in SPACES) {
      return text(SPACES[name]);
    }
    if (DROP.has(name)) {
      return text('');
    }
    if (
      name === '{' ||
      name === '}' ||
      name === '%' ||
      name === '$' ||
      name === '#' ||
      name === '&' ||
      name === '_'
    ) {
      return text(name);
    }
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
      const top = grouped(this.argument());
      const bottom = grouped(this.argument());
      return {
        html: `${top.html}/${bottom.html}`,
        plain: `${top.plain}/${bottom.plain}`,
      };
    }
    if (name === 'sqrt') {
      let degree: Piece | null = null;
      if (this.src[this.pos] === '[') {
        const end = this.src.indexOf(']', this.pos);
        degree = script(
          new Parser(this.src.slice(this.pos + 1, end)).parse(),
          SUP,
          'sup',
        );
        this.pos = end + 1;
      }
      const body = grouped(this.argument());
      return join([degree ?? text(''), text('√'), body]);
    }
    if (TEXT_COMMANDS.has(name)) {
      const body = this.argument();
      return { html: body.html.replace(/<\/?i>/g, ''), plain: body.plain };
    }
    if (name in ACCENTS) {
      const body = this.argument();
      return {
        html: `${body.html}${ACCENTS[name]}`,
        plain: `${body.plain}${ACCENTS[name]}`,
      };
    }
    if (FUNCTIONS.has(name)) {
      return text(name);
    }
    if (name in SYMBOLS) {
      return text(SYMBOLS[name]);
    }
    return text(name);
  }
}

/** HTML đọc được cho một công thức LaTeX. */
export function latexToHtml(source: string) {
  const html = new Parser(source.trim().replace(/\s+/g, ' ')).parse().html;
  // Khoảng trắng quanh dấu = cho dễ đọc khi người viết không gõ.
  return html
    .replace(/\s*=\s*/g, ' = ')
    .replace(/ {2,}/g, ' ')
    .trim();
}
