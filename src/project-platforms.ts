type Website = {
  name: "Modrinth" | "CurseForge" | "Hangar";
  href: string;
  variant?: string;
};

const modrinth = (id: string, variant?: string): Website => ({
  name: "Modrinth", href: "https://modrinth.com/project/" + id, variant,
});
const curseforge = (path: string, variant?: string): Website => ({
  name: "CurseForge", href: "https://www.curseforge.com/minecraft/" + path, variant,
});

export const projectWebsites: Record<string, Website[]> = {
  "hm-basic-play": [modrinth("kUYTdD3h"), curseforge("modpacks/hm-basic-play")],
  "hm-lifep": [modrinth("mqGoJZwG")],
  "js-combat-pro": [modrinth("Dzmlr2F5")],
  "js-performance-core": [modrinth("cCaeW13E")],
  "hmt-pack": [curseforge("modpacks/hmt-pack")],
  "attribute-pvp-helper-reforged": [modrinth("dPyoOdaD")],
  "hm-scoreboard-toggle": [curseforge("mc-mods/hm-scoreboard-toggle")],
  "better-ping-display-reforged": [curseforge("mc-mods/better-ping-display-reforged")],
  ecandwbcommand: [curseforge("mc-mods/ec-wb-commands")],
  hmtapi: [
    modrinth("cWKSbCSq"),
    curseforge("bukkit-plugins/hmtapi"),
    { name: "Hangar", href: "https://hangar.papermc.io/HMLabs-Gaming/HMTAPI" },
  ],
  "js-green-ores": [
    modrinth("Y1SwGfzf", "Diamond"),
    curseforge("texture-packs/js-green-diamond-ore", "Diamond"),
    modrinth("iAWlZOx4", "Ancient Debris"),
    modrinth("OGW3adGA", "Redstone"),
    modrinth("5MAxfr8R", "Iron"),
  ],
  "js-cyan-ores": [modrinth("AkG5WZnx")],
  "js-removed-crosshair": [modrinth("lbBrGYD8")],
};
