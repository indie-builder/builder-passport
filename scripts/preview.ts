import { resolve, sep } from "node:path";

const distDir = resolve(process.cwd(), "dist");
const hostname = Bun.env.HOST ?? "127.0.0.1";
const port = Number(Bun.env.PORT ?? 4173);

const server = Bun.serve({
  hostname,
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
    const candidate = resolve(distDir, `.${pathname}`);

    if (candidate !== distDir && !candidate.startsWith(`${distDir}${sep}`)) {
      return new Response("Forbidden", { status: 403 });
    }

    const file = Bun.file(candidate);
    if (await file.exists()) {
      const isHtml = pathname.endsWith(".html");
      return new Response(file, {
        headers: {
          "Cache-Control": isHtml
            ? "no-cache"
            : "public, max-age=31536000, immutable",
        },
      });
    }

    const fallback = Bun.file(resolve(distDir, "index.html"));
    if (await fallback.exists()) {
      return new Response(fallback, {
        headers: { "Cache-Control": "no-cache" },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
});

const publicUrl = Bun.env.PORTLESS_URL;
console.log(
  publicUrl
    ? `Builder Passport preview server running at ${publicUrl} (upstream ${server.url})`
    : `Builder Passport preview server running at ${server.url}`,
);
