import { mkdir, rm } from "node:fs/promises";
import { relative, resolve } from "node:path";
import tailwind from "bun-plugin-tailwind";
import { SELF_HOSTED_FONTS } from "./fonts";

const outdir = "./dist";
const fontsOutdir = resolve(outdir, "fonts");
const ogCoverSrc = resolve("public/og-cover.png");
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
  plugins: [tailwind],
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

await mkdir(fontsOutdir, { recursive: true });
let totalFontBytes = 0;
await Promise.all(
  Array.from(SELF_HOSTED_FONTS.entries(), async ([name, srcPath]) => {
    const srcFile = Bun.file(srcPath);
    const bytes = await Bun.write(resolve(fontsOutdir, name), srcFile);
    totalFontBytes += bytes;
  }),
);

const ogCoverBytes = await Bun.write(
  resolve(outdir, "og-cover.png"),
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
  `  ${"dist/og-cover.png".padEnd(40)} ${(ogCoverBytes / 1024).toFixed(2).padStart(7)} kB`,
);
console.log(
  `  ${`dist/fonts/ (${SELF_HOSTED_FONTS.size} .woff2 files)`.padEnd(40)} ${(totalFontBytes / 1024).toFixed(2).padStart(7)} kB`,
);
console.log(
  `Built ${result.outputs.length + SELF_HOSTED_FONTS.size + 1} assets in ${elapsedMs}ms`,
);
