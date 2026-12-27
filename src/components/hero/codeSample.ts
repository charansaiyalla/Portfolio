/**
 * The decorative snippet shown in the hero editor, pre-split into
 * syntax-highlighted tokens. It is display-only and never executed.
 */

export type TokenKind = 'keyword' | 'type' | 'property' | 'string' | 'function' | 'variable' | 'punctuation' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

export const CODE_FILE_NAME = 'profile.ts';
export const CODE_LANGUAGE = 'TypeScript';

const SOURCE = `interface Engineer {
  name: string;
  role: string;
  specialization: string[];
}

const charan: Engineer = {
  name: "Charan Sai Yalla",
  role: "Software Developer",
  specialization: [
    "Java & Spring Boot",
    "System Design",
    "Distributed Systems",
    "C++"
  ]
};

renderProfile(charan);`;

const KEYWORDS = new Set(['interface', 'const']);
const TYPES = new Set(['Engineer', 'string']);
const PROPERTIES = new Set(['name', 'role', 'specialization']);
const FUNCTIONS = new Set(['renderProfile']);
const VARIABLES = new Set(['charan']);

const TOKEN_PATTERN = /("[^"]*")|([A-Za-z_]\w*)|(\s+)|([^\w\s])/g;

function classify(word: string): TokenKind {
  if (KEYWORDS.has(word)) return 'keyword';
  if (TYPES.has(word)) return 'type';
  if (PROPERTIES.has(word)) return 'property';
  if (FUNCTIONS.has(word)) return 'function';
  if (VARIABLES.has(word)) return 'variable';
  return 'plain';
}

function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  for (const [, str, word, space, punctuation] of line.matchAll(TOKEN_PATTERN)) {
    if (str) tokens.push({ kind: 'string', text: str });
    else if (word) tokens.push({ kind: classify(word), text: word });
    else if (space) tokens.push({ kind: 'plain', text: space });
    else if (punctuation) tokens.push({ kind: 'punctuation', text: punctuation });
  }
  return tokens;
}

/** One token list per source line. */
export const CODE_LINES: readonly Token[][] = SOURCE.split('\n').map(tokenize);
