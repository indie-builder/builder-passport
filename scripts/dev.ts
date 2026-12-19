import { resolve } from "node:path";
import indexHtml from "../index.html";
import { SELF_HOSTED_FONTS } from "./fonts";

const hostname = Bun.env.HOST ?? "127.0.0.1";
const port = Number(Bun.env.PORT ?? 5173);
const ogCoverPath = resolve(process.cwd(), "public/og-cover.jpg");

const server = Bun.serve({
  hostname,
  port,
  routes: {
    "/": indexHtml,
    "/og-cover.jpg": () =>
      new Response(Bun.file(ogCoverPath), {
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=3600",
        },
      }),
    "/fonts/:file": (req) => {
      const fontPath = SELF_HOSTED_FONTS.get(req.params.file);
      if (!fontPath) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(Bun.file(fontPath), {
        headers: {
          "Content-Type": "font/woff2",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    },
    "/*": indexHtml,
  },
  development: {
    hmr: true,
    console: true,
  },
});

const publicUrl = Bun.env.PORTLESS_URL;
console.log(
  publicUrl
    ? `Builder Passport dev server running at ${publicUrl} (upstream ${server.url})`
    : `Builder Passport dev server running at ${server.url}`,
);
