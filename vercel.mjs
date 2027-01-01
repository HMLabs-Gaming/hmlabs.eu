import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";

const docs = fileURLToPath(new URL("./src/content/docs/", import.meta.url));
const redirects = new Map([
  ["/hsmp-sdk", "/projects/hsmp-sdk/"],
  ["/projects/launch", "/launch/"],
  ["/js-green-diamond-ore", "/projects/resourcepacks/js-green-ores/"],
  ["/js-green-ancient-debris-ore", "/projects/resourcepacks/js-green-ores/"],
  ["/js-green-redstone-ore", "/projects/resourcepacks/js-green-ores/"],
  ["/js-green-iron-ore", "/projects/resourcepacks/js-green-ores/"],
  ["/js-cyan-diamond-ore", "/projects/resourcepacks/js-cyan-ores/"],
]);

// Only project entry pages get a short URL. Nested guides keep their full paths.
for (const file of globSync("projects/*/*/index.{md,mdx}", { cwd: docs }).sort()) {
  const [section, category, slug] = file.split(/[\\/]/);
  const source = `/${slug}`;
  const destination = `/${section}/${category}/${slug}/`;
  if (redirects.has(source) && redirects.get(source) !== destination) {
    throw new Error(`Conflicting project redirects for ${source}`);
  }
  redirects.set(source, destination);
  if (["modpacks", "resourcepacks", "plugins"].includes(category)) {
    redirects.set(destination + "installation", "/projects/installation/?project=" + slug);
  }
  if (category === "modpacks") {
    redirects.set(destination + "included-projects", destination);
  }
}

export const config = {
  headers: [{
    source: "/api/world-host/relays.json",
    headers: [
      { key: "Content-Type", value: "application/json" },
      { key: "Cache-Control", value: "public, max-age=300, s-maxage=300" },
    ],
  }],
  redirects: Array.from(redirects, ([source, destination]) => ({
    source,
    destination,
    permanent: true,
  })),
};
