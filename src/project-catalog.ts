import { featuredProjects } from "./featured-projects";

export const categories = {
  mods: "Mods",
  modpacks: "Modpacks",
  "resource-packs": "Resource Packs",
  plugins: "Plugins",
  launcher: "Launcher",
  infrastructure: "Infrastructure",
  sdk: "SDK",
};

export type Download = {
  label: string;
  href: string;
  loader?: string;
  archive?: string;
  versions: string[];
};

export type Project = {
  title: string;
  description: string;
  href: string;
  category: keyof typeof categories;
  side?: "Client" | "Server" | "Client & server";
  downloads?: Download[];
  action?: { label: string; href: string };
};

const github = "https://github.com/HMLabs-Gaming";
const releases = (repo: string, file: string, tags: string[], loader = "Fabric", label = "Download") =>
  tags.map(tag => ({
    label,
    loader,
    versions: [tag.replace(/^v/, "").split("-")[0]],
    href: `${github}/${repo}/releases/download/${tag}/${file}`,
  }));

const pack = (slug: string, tags: string[], hasZip = false) =>
  releases(slug, slug + ".mrpack", tags).map(file => ({
    ...file,
    archive: hasZip ? file.href.replace(/\.mrpack$/, ".zip") : undefined,
  }));

const oreVersions = [
  "26.4.1", "26.4", "26.3", "26.2", "26.1.2", "26.1.1", "26.1",
  ...Array.from({ length: 12 }, (_, i) => i ? `1.21.${i}` : "1.21"),
  ...Array.from({ length: 7 }, (_, i) => i ? `1.20.${i}` : "1.20"),
  "1.19.4", "1.19.3", "1.19.2", "1.19.1", "1.19", "1.18.2", "1.18.1", "1.18",
  "1.17.1", "1.17", "1.16.5", "1.16.4", "1.16.3", "1.16.2", "1.16.1", "1.16",
  "1.15.2", "1.15.1", "1.15", "1.14.4", "1.14.3", "1.14.2", "1.14.1", "1.14",
  "1.13.2", "1.13.1", "1.13",
];

const resource = (slug: string, label = "Download", versions = oreVersions) => ({
  label,
  versions,
  href: `${github}/${slug}/releases/latest/download/${slug}.zip`,
});

export const catalog: Project[] = [
  {
    ...featuredProjects.launch,
    category: "launcher",
    action: { label: "Download HM Launch", href: "/launch/#all-downloads" },
  },
  {
    ...featuredProjects.basicPlay,
    category: "modpacks",
    downloads: [
      ...pack("hm-basic-play", ["26.4.1-1.0.0", "26.4-1.0.0", "26.3-1.1.1"], true),
      ...releases("hm-basic-play", "release.mrpack", ["26.2-2.1.3"]).map(file => ({
        ...file, archive: file.href.replace("release.mrpack", "release-curseforge.zip"),
      })),
    ],
  },
  {
    title: "JS Combat Pro",
    category: "modpacks",
    href: "/projects/modpacks/js-combat-pro/",
    description: "A lightweight, optimized PvP modpack.",
    downloads: pack("js-combat-pro", ["26.4.1-1.0.0", "26.4-1.0.0", "26.3-1.2.0"], true),
  },
  {
    title: "HM Life+",
    category: "modpacks",
    href: "/projects/modpacks/hm-lifep/",
    description: "A survival modpack with a minimap, world map and Freecam.",
    downloads: pack("hm-lifep", ["26.4.1-1.0.0", "26.4-1.0.0", "26.3-1.0.1", "26.2-2.0.2"]),
  },
  {
    title: "JS Performance Core",
    category: "modpacks",
    href: "/projects/modpacks/js-performance-core/",
    description: "A lightweight performance modpack for lower-end computers.",
    downloads: [
      ["26.3", "BfSpijMM/JS%20Performance%20Core%2026.3-1.0.0.mrpack"],
      ["26.2", "q9TpdtVY/JS%20Performance%20Core%2026.2-1.0.0.mrpack"],
      ["1.21.11", "xR2Uz6XQ/1.21.11-1.1.0.mrpack"],
    ].map(([version, file]) => ({
      label: "Download", loader: "Fabric", versions: [version],
      href: "https://cdn.modrinth.com/data/cCaeW13E/versions/" + file,
    })),
  },
  {
    title: "HMT Pack",
    category: "modpacks",
    href: "/projects/modpacks/hmt-pack/",
    description: "A Fabric pack with inventory shortcuts for server commands, Freecam and Iris shaders.",
    downloads: pack("hmt-pack", ["26.2-2.1.2"], true),
  },
  {
    title: "HM World Host",
    category: "mods",
    href: "/projects/mods/hm-world-host/",
    description: "Invite friends into a Minecraft Java Edition world from the pause menu. Hosting is currently restricted to approved test networks.",
    action: { label: "View on GitHub", href: "https://github.com/HMLabs-Gaming/hm-world-host" },
  },
  {
    title: "HM Inventory Key",
    category: "mods",
    side: "Client",
    href: "/projects/mods/hm-inventory-key/",
    description: "Restore hotbar swaps when a key also controls inventory navigation.",
    downloads: releases("hm-inventory-key", "hm-inventory-key-fabric.jar", ["26.4.1-1.2.0", "26.4-1.0.0"]),
  },
  {
    ...featuredProjects.tradeAnalyzer,
    category: "mods",
    side: "Client",
    downloads: releases("Villager-Trade-Analyzer", "villager-trade-analyzer-fabric.jar", ["26.4.1-1.1.1", "26.3-1.1.1"]),
  },
  {
    title: "HM Scoreboard Toggle",
    category: "mods",
    side: "Client",
    href: "/projects/mods/hm-scoreboard-toggle/",
    description: "Hide or show the vanilla scoreboard with a configurable keybind.",
    downloads: releases("hm-scoreboard-toggle", "hm-scoreboard-toggle-fabric.jar", ["26.4.1-1.1.0", "26.4-1.0.0", "26.2-1.0.1"]),
  },
  {
    title: "Attribute PVP Helper Reforged",
    category: "mods",
    side: "Client",
    href: "/projects/mods/attribute-pvp-helper-reforged/",
    description: "See PvP combat feedback directly in the action bar.",
    downloads: releases("attribute-pvp-helper", "attribute-pvp-helper-reforged-fabric.jar", ["26.4.1-1.1.0", "26.4-1.0.0", "26.2-1.0.0"]),
  },
  {
    title: "Better Ping Display Reforged",
    category: "mods",
    side: "Client",
    href: "/projects/mods/better-ping-display-reforged/",
    description: "Show each player's latency as a number in the player list.",
    downloads: releases("better-ping-display-reforged", "better-ping-display-reforged-fabric.jar", ["26.4.1-1.1.0", "26.4-1.0.0", "26.3-2.0.0", "26.2-1.0.0"]),
  },
  {
    title: "No Void Damage",
    category: "mods",
    side: "Server",
    href: "/projects/mods/no-void-damage/",
    description: "Let server operators prevent players from taking void damage.",
    downloads: [
      ...releases("no-void-damage", "no-void-damage-fabric.jar", ["26.4.1-1.3.0", "v26.4-1.0.0", "v26.3-1.0.0"], "Fabric", "Fabric"),
      ...releases("no-void-damage", "no-void-damage-neoforge.jar", ["26.4.1-1.3.0"], "NeoForge", "NeoForge"),
      ...releases("no-void-damage", "no-void-damage-bukkit.jar", ["26.4.1-1.3.0"], "Bukkit", "Bukkit"),
    ],
  },
  {
    title: "Ec & Wb Command",
    category: "mods",
    side: "Client & server",
    href: "/projects/mods/ecandwbcommand/",
    description: "Open your Ender Chest with /ec and a Crafting Table with /wb.",
    downloads: releases("EcAndWbCommand", "ec-and-wb-command-fabric.jar", ["26.4.1-1.0.2"]),
  },
  {
    title: "JS Green Ores",
    category: "resource-packs",
    href: "/projects/resourcepacks/js-green-ores/",
    description: "Replace the texture of your chosen ore with a fully green version.",
    downloads: [
      resource("js-green-diamond-ore", "Diamond"),
      resource("js-green-ancient-debris-ore", "Ancient Debris"),
      resource("js-green-redstone-ore", "Redstone"),
      resource("js-green-iron-ore", "Iron"),
    ],
  },
  {
    title: "JS Cyan Ores",
    category: "resource-packs",
    href: "/projects/resourcepacks/js-cyan-ores/",
    description: "Make diamond ore blocks stand out in cyan.",
    downloads: [resource("js-cyan-diamond-ore")],
  },
  {
    title: "JS Removed Crosshair",
    category: "resource-packs",
    href: "/projects/resourcepacks/js-removed-crosshair/",
    description: "Remove the crosshair from your Minecraft HUD.",
    downloads: [resource("js-removed-crosshair", "Download", oreVersions.slice(0, 24))],
  },
  {
    title: "HMTAPI",
    category: "plugins",
    side: "Server",
    href: "/projects/plugins/hmtapi/",
    description: "Serve live PlaceholderAPI data as plain HTTP and JSON from a Paper server.",
    downloads: releases("HMTAPI", "hmtapi.jar", ["26.4.1-2.0.0", "26.4-1.0.0", "26.3-1.0.1"], "Paper"),
  },
  {
    title: "Release Workflows",
    category: "infrastructure",
    href: "/projects/infrastructure/release-workflows/",
    description: "Build and publish Minecraft projects with reusable GitHub Actions workflows.",
    action: { label: "View on GitHub", href: github + "/release-workflows" },
  },
  {
    title: "Hangar Publish",
    category: "infrastructure",
    href: "/projects/infrastructure/hangar-publish/",
    description: "Publish plugins to Hangar for Paper, Velocity and Waterfall.",
    action: { label: "View on Marketplace", href: "https://github.com/marketplace/actions/hm-hangar-publish" },
  },
  {
    title: "Icon Generator",
    category: "infrastructure",
    href: "/projects/infrastructure/icon-generator/",
    description: "Create HMLabs project icons in your browser.",
    action: { label: "Open Icon Generator", href: "https://icon-generator.hmlabs.eu/" },
  },
  {
    title: "HugoSMP SDK",
    category: "sdk",
    href: "/projects/hsmp-sdk/",
    description: "An unofficial TypeScript SDK for HugoSMP’s Data API, HugoAuth, HugoPay and HugoAFK on Node.js.",
    action: { label: "View on npm", href: "https://www.npmjs.com/package/@hmlabs-gaming/hsmp-sdk" },
  },
];
