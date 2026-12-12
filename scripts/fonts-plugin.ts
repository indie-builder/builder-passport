import type { BunPlugin } from "bun";

const externalFontsPlugin: BunPlugin = {
  name: "external-self-hosted-fonts",
  setup(build) {
    build.onResolve({ filter: /^\/fonts\/.*\.woff2$/ }, ({ path }) => ({
      path,
      external: true,
    }));
  },
};

export default externalFontsPlugin;
