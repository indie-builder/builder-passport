import { resolve } from "node:path";

const root = process.cwd();

const FONT_ENTRIES: readonly (readonly [string, string])[] = [
  ["oswald-latin-500-normal.woff2", "node_modules/@fontsource/oswald/files/oswald-latin-500-normal.woff2"],
  ["oswald-latin-600-normal.woff2", "node_modules/@fontsource/oswald/files/oswald-latin-600-normal.woff2"],
  ["oswald-latin-700-normal.woff2", "node_modules/@fontsource/oswald/files/oswald-latin-700-normal.woff2"],
  ["newsreader-latin-400-normal.woff2", "node_modules/@fontsource/newsreader/files/newsreader-latin-400-normal.woff2"],
  ["newsreader-latin-400-italic.woff2", "node_modules/@fontsource/newsreader/files/newsreader-latin-400-italic.woff2"],
  ["newsreader-latin-500-normal.woff2", "node_modules/@fontsource/newsreader/files/newsreader-latin-500-normal.woff2"],
  ["newsreader-latin-600-normal.woff2", "node_modules/@fontsource/newsreader/files/newsreader-latin-600-normal.woff2"],
  ["jetbrains-mono-latin-400-normal.woff2", "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2"],
  ["jetbrains-mono-latin-500-normal.woff2", "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2"],
  ["jetbrains-mono-latin-600-normal.woff2", "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2"],
  ["caveat-latin-600-normal.woff2", "node_modules/@fontsource/caveat/files/caveat-latin-600-normal.woff2"],
  ["caveat-latin-700-normal.woff2", "node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2"],
];

export const SELF_HOSTED_FONTS = new Map<string, string>(
  FONT_ENTRIES.map(([name, relPath]) => [name, resolve(root, relPath)]),
);
