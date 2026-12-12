// Parses public/notes/<id>.txt into one cheat sheet. Source format:
//   # 01 | Title | one-line summary | short name      the sheet (one per file)
//   ### Part title                                     a part: groups the cards that follow
//   ## Card title                                      a card (numbered across the sheet)
//   > lead      the plain-English answer you say first (shown large)
//   - bullet    depth: how it works, why, trade-offs
//   ? Question → answer      a follow-up an interviewer asks, and the one-line answer
//   ! hook      "Remember": an analogy or mnemonic
//   | a | b |   a table (first row is the header; a |---|---| row is optional)
//   ```lang [title] ... ```  a code or diagram block
// Inline: `code` and **keyword** (bold).

export type Ask = { q: string; a: string; text: string };
export type Block =
  | { k: 'ul'; items: string[] }
  | { k: 'lead'; html: string }
  | { k: 'tip'; html: string }
  | { k: 'asks'; items: Ask[] }
  | { k: 'table'; head: string[]; rows: string[][] }
  | { k: 'code'; lang: string; file: string; text: string; html: string };
export type Card = { title: string; blocks: Block[]; num: number; part: number; text: string };
export type Part = { title: string; cards: Card[] };
export type Sheet = { title: string; sub: string; short: string; parts: Part[]; cards: Card[]; minutes: number };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const plain = (s: string) => s.replace(/\*\*|`/g, '');

export function inline(s: string): string {
  const codes: string[] = [];
  s = esc(s).replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(c) - 1}\u0000`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<mark>$1</mark>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${codes[+i]}</code>`);
}

const cells = (line: string) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

export function parse(raw: string): Sheet {
  const sheet: Sheet = { title: '', sub: '', short: '', parts: [], cards: [], minutes: 1 };
  let part: Part | undefined;
  let card: Card | undefined;
  let code: Extract<Block, { k: 'code' }> | undefined;
  let lines: string[] = [];
  let words = 0;
  const text: string[] = [];
  const closeCard = () => { if (card) card.text = text.join(' ').replace(/\s+/g, ' ').toLowerCase(); text.length = 0; };
  const add = (b: Block) => {
    const last = card!.blocks.at(-1);
    if (b.k === 'ul' && last?.k === 'ul') last.items.push(...b.items);
    else if (b.k === 'asks' && last?.k === 'asks') last.items.push(...b.items);
    else card!.blocks.push(b);
  };

  for (const line of raw.split('\n')) {
    if (code) {
      if (line.startsWith('```')) { code.text = lines.join('\n'); code = undefined; }
      else { lines.push(line); words += line.split(/\s+/).length; }
      continue;
    }
    if (line.startsWith('# ')) {
      const [, title = '', sub = '', short = title] = line.slice(2).split('|').map(s => s.trim());
      Object.assign(sheet, { title, sub, short });
      continue;
    }
    if (line.startsWith('### ')) {
      closeCard(); card = undefined;
      part = { title: line.slice(4).trim(), cards: [] };
      sheet.parts.push(part);
      continue;
    }
    if (line.startsWith('## ')) {
      closeCard();
      if (!part) { part = { title: '', cards: [] }; sheet.parts.push(part); }
      card = { title: line.slice(3).split('|')[0].trim(), blocks: [], num: sheet.cards.length + 1, part: sheet.parts.length - 1, text: '' };
      text.push(card.title);
      part.cards.push(card);
      sheet.cards.push(card);
      continue;
    }
    if (!card || !line.trim()) continue;
    if (line.startsWith('```')) {
      const [lang = 'text', file = ''] = line.slice(3).trim().split(/\s+/);
      let h: string | undefined;   // highlighted lazily, on first render
      code = { k: 'code', lang: lang || 'text', file, text: '', get html() { return h ??= highlight(this.text, this.lang); } };
      lines = [];
      card.blocks.push(code);
      continue;
    }
    if (line.startsWith('|')) {
      const row = cells(line).map(inline);
      const last = card.blocks.at(-1);
      if (row.every(c => /^:?-{2,}:?$/.test(c))) continue;        // the |---|---| divider
      if (last?.k === 'table') last.rows.push(row); else card.blocks.push({ k: 'table', head: row, rows: [] });
      words += row.join(' ').split(/\s+/).length; text.push(plain(row.join(' ')));
      continue;
    }
    const body = line.slice(2);
    words += body.split(/\s+/).length;
    text.push(plain(body));
    if (line.startsWith('- ')) add({ k: 'ul', items: [inline(body)] });
    else if (line.startsWith('> ')) add({ k: 'lead', html: inline(body) });
    else if (line.startsWith('! ')) add({ k: 'tip', html: inline(body) });
    else if (line.startsWith('? ')) {
      const i = body.indexOf(' → ');
      const q = i < 0 ? body : body.slice(0, i), a = i < 0 ? '' : body.slice(i + 3);
      add({ k: 'asks', items: [{ q: inline(q), a: inline(a), text: plain(q) }] });
    }
  }
  closeCard();
  sheet.minutes = Math.max(1, Math.round(words / 200));
  return sheet;
}

const cache = new Map<string, Promise<Sheet>>();
export function loadSheet(id: string): Promise<Sheet> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`notes/${id}.txt`).then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.text();
    }).then(parse);
    p.catch(() => cache.delete(id));        // allow a retry after a failed load
    cache.set(id, p);
  }
  return p;
}

// Syntax highlighting: comments, strings, keywords, numbers, Types, calls(). Plain text stays plain.
const KW = 'abstract|and|any|as|assert|asserts|async|await|bigint|boolean|break|byte|case|catch|char|class|const|constructor|continue|declare|def|default|del|do|double|elif|else|enum|except|export|extends|false|final|finally|float|for|from|function|get|global|if|implements|import|in|infer|instanceof|int|interface|is|keyof|lambda|let|long|module|namespace|native|never|new|nonlocal|not|null|number|object|of|or|override|package|pass|permits|private|protected|public|raise|readonly|record|return|satisfies|sealed|self|set|short|static|string|super|switch|symbol|synchronized|this|throw|throws|transient|true|try|type|typeof|undefined|unique|unknown|using|var|void|volatile|when|while|with|yield|None|True|False';
const STRING = String.raw`'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|` + '`(?:\\\\.|[^`\\\\])*`';
const CLS = ['tc', 'ts', 'tk', 'tn', 'tt', 'tf'];
const reCache = new Map<string, RegExp>();

function tokenRe(lang: string): RegExp {
  let re = reCache.get(lang);
  if (!re) {
    const hash = /^(python|py|bash|sh|yaml|yml|toml|properties|dockerfile|hcl)$/.test(lang);
    const lite = /^(html|xml|json|bash|sh|nginx|toml|yaml|yml|http|markdown|md)$/.test(lang);
    const sql = lang === 'sql';
    const comment = sql ? String.raw`--[^\n]*|\/\*[\s\S]*?\*\/`
      : [hash ? '#[^\\n]*' : String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`, lang === 'html' || lang === 'xml' ? '<!--[\\s\\S]*?-->' : ''].filter(Boolean).join('|');
    const parts = [comment, STRING];
    // in SQL every UPPERCASE word is a keyword; the notes write identifiers in lowercase
    if (sql) parts.push(String.raw`\b[A-Z][A-Z0-9_]*\b`, String.raw`\b\d+(?:\.\d+)?\b`);
    else if (!lite) parts.push(`\\b(?:${KW})\\b`, String.raw`\b\d[\d_]*(?:\.\d+)?[nLf]?\b`, String.raw`\b[A-Z][A-Za-z0-9_]*\b`, String.raw`\b[a-zA-Z_][\w$]*(?=\()`);
    re = new RegExp(parts.map(p => `(${p})`).join('|'), 'g');
    reCache.set(lang, re);
  }
  return re;
}

export function highlight(text: string, lang: string): string {
  if (lang === 'text') return esc(text);
  const re = tokenRe(lang);
  let out = '', last = 0, m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(text))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const g = m.findIndex((v, i) => i > 0 && v !== undefined);
    out += esc(text.slice(last, m.index)) + `<span class="${CLS[g - 1]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}

// Progress lives in localStorage: "rev:<sheet>:01" = "1" (revised) and "conf:<sheet>:01" = "<level>|<date>".
// The keys match the old multi-sheet topics, so ratings you already made are kept.
export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* blocked: progress is best-effort */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
