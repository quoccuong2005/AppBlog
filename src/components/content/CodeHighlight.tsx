// Tô màu khối code theo bảng màu Xcode (nền sáng) cho các ngôn ngữ hay gặp
// trong bài: JavaScript/TypeScript, JSON, SQL, Bash, Python. Ngôn ngữ khác
// hiển thị chữ thường. Chỉ tô màu, không đổi nội dung.
import React, { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors } from '../../theme';

/** Màu chữ >= 4.5:1 trên nền khối code (#F2F2F7). */
export const CODE_COLORS = {
  keyword: '#9B2393',
  string: '#C41A16',
  number: '#1C00CF',
  comment: '#5D6C79',
  key: '#0B4F79',
} as const;

type Kind = keyof typeof CODE_COLORS;

const JS_KEYWORDS =
  'const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|from|export|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|interface|type|enum|implements|public|private|protected|readonly|static|this|super|null|undefined|true|false|void|as|yield';
const SQL_KEYWORDS =
  'select|from|where|and|or|not|insert|into|values|update|set|delete|create|table|drop|alter|add|join|left|right|inner|outer|full|on|group|by|order|having|limit|offset|as|distinct|count|sum|avg|min|max|asc|desc|null|is|in|like|between|primary|key|foreign|references|index|union|all|case|when|then|else|end|returning|default';
const BASH_KEYWORDS =
  'if|then|else|elif|fi|for|in|do|done|while|case|esac|function|return|export|local|echo|cd|npm|npx|yarn|git|sudo|cat|ls|rm|mkdir|cp|mv|curl|node|pod';
const PY_KEYWORDS =
  'def|return|if|elif|else|for|while|in|import|from|as|class|try|except|finally|raise|with|lambda|yield|pass|break|continue|and|or|not|is|None|True|False|self|async|await|print';

interface Grammar {
  pattern: RegExp;
  kinds: Kind[];
}

function grammar(comment: string, keywords: string, flags = 'g'): Grammar {
  return {
    pattern: new RegExp(
      `(${comment})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${keywords})\\b`,
      flags,
    ),
    kinds: ['comment', 'string', 'number', 'keyword'],
  };
}

const GRAMMARS: Record<string, Grammar> = {
  js: grammar('\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', JS_KEYWORDS),
  sql: grammar('--[^\\n]*', SQL_KEYWORDS, 'gi'),
  bash: grammar('#[^\\n]*', BASH_KEYWORDS),
  python: grammar('#[^\\n]*', PY_KEYWORDS),
  json: {
    pattern:
      /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g,
    kinds: ['string', 'key', 'number', 'keyword'],
  },
};

const ALIASES: Record<string, string> = {
  js: 'js',
  javascript: 'js',
  jsx: 'js',
  ts: 'js',
  typescript: 'js',
  tsx: 'js',
  mjs: 'js',
  sql: 'sql',
  postgresql: 'sql',
  mysql: 'sql',
  bash: 'bash',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  console: 'bash',
  python: 'python',
  py: 'python',
  json: 'json',
  jsonc: 'json',
};

export function highlightLanguage(lang: string | undefined) {
  return lang ? ALIASES[lang.toLowerCase()] : undefined;
}

interface Part {
  value: string;
  kind?: Kind;
}

export function tokenize(code: string, language: string): Part[] {
  const rule = GRAMMARS[language];
  if (!rule) {
    return [{ value: code }];
  }
  const parts: Part[] = [];
  let last = 0;
  for (const match of code.matchAll(
    new RegExp(rule.pattern.source, rule.pattern.flags),
  )) {
    const start = match.index ?? 0;
    if (start > last) {
      parts.push({ value: code.slice(last, start) });
    }
    if (language === 'json') {
      if (match[1]) {
        parts.push({ value: match[1], kind: match[2] ? 'key' : 'string' });
        if (match[2]) {
          parts.push({ value: match[2] });
        }
      } else {
        parts.push({ value: match[0], kind: match[3] ? 'number' : 'keyword' });
      }
    } else {
      const group = [1, 2, 3, 4].find(index => match[index] !== undefined) ?? 1;
      parts.push({ value: match[0], kind: rule.kinds[group - 1] });
    }
    last = start + match[0].length;
  }
  if (last < code.length) {
    parts.push({ value: code.slice(last) });
  }
  return parts;
}

export function CodeHighlight({
  code,
  language,
}: {
  code: string;
  language: string;
}) {
  const parts = useMemo(() => tokenize(code, language), [code, language]);
  return (
    <Text style={styles.code}>
      {parts.map((part, index) =>
        part.kind ? (
          <Text
            key={index}
            style={[
              { color: CODE_COLORS[part.kind] },
              part.kind === 'comment' && styles.comment,
            ]}
          >
            {part.value}
          </Text>
        ) : (
          part.value
        ),
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  code: {
    fontFamily: 'Menlo',
    fontSize: 13,
    lineHeight: 20,
    color: colors.ink,
  },
  comment: { fontStyle: 'italic' },
});
