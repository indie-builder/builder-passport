import { rm } from "node:fs/promises";
import { relative, resolve } from "node:path";
import tailwind from "bun-plugin-tailwind";
import externalFontsPlugin from "./fonts-plugin";
import { SELF_HOSTED_FONTS } from "./fonts";

const outdir = "./dist";
const fontsOutdir = resolve(outdir, "fonts");
const ogCoverSrc = resolve("public/og-cover.jpg");
const siteUrl = Bun.env.SITE_URL?.trim().replace(/\/+$/, "");
const startedAt = performance.now();

await rm(outdir, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ["./index.html"],
  outdir,
  target: "browser",
  splitting: true,
  minify: true,
  sourcemap: "none",
  external: ["/fonts/*"],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  plugins: [tailwind, externalFontsPlugin],
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

const htmlPath = resolve(outdir, "index.html");
let html = await Bun.file(htmlPath).text();
const fontPreloads = [
  '<link rel="preload" href="/fonts/oswald-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin />',
  '<link rel="preload" href="/fonts/jetbrains-mono-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin />',
].join("\n    ");
html = html.replace(
  '<meta name="theme-color" content="#4B8158" />',
  `<meta name="theme-color" content="#4B8158" />\n    ${fontPreloads}`,
);
if (siteUrl) {
  html = html
    .replaceAll('content="/og-cover.jpg"', `content="${siteUrl}/og-cover.jpg"`)
    .replace(
      '<meta property="og:type" content="website" />',
      `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${siteUrl}/" />`,
    );
}
await Bun.write(htmlPath, html);

let totalFontBytes = 0;
await Promise.all(
  Array.from(SELF_HOSTED_FONTS.entries(), async ([name, srcPath]) => {
    const srcFile = Bun.file(srcPath);
    const bytes = await Bun.write(resolve(fontsOutdir, name), srcFile);
    totalFontBytes += bytes;
  }),
);

const ogCoverBytes = await Bun.write(
  resolve(outdir, "og-cover.jpg"),
  Bun.file(ogCoverSrc),
);

const elapsedMs = Math.round(performance.now() - startedAt);
const cwd = process.cwd();
for (const output of result.outputs) {
  const relPath = relative(cwd, output.path);
  const sizeKb = (output.size / 1024).toFixed(2);
  console.log(`  ${relPath.padEnd(40)} ${sizeKb.padStart(7)} kB`);
}
console.log(
  `  ${"dist/og-cover.jpg".padEnd(40)} ${(ogCoverBytes / 1024).toFixed(2).padStart(7)} kB`,
);
console.log(
  `  ${`dist/fonts/ (${SELF_HOSTED_FONTS.size} .woff2 files)`.padEnd(40)} ${(totalFontBytes / 1024).toFixed(2).padStart(7)} kB`,
);
console.log(
  `Built ${result.outputs.length + SELF_HOSTED_FONTS.size + 1} assets in ${elapsedMs}ms`,
);
