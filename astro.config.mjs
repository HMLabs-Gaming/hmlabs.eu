// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { config as vercel } from "./vercel.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://hmlabs.eu",
  redirects: {
    ...Object.fromEntries(
      vercel.redirects.map(({ source, destination }) => [source, { destination, status: 308 }]),
    ),
    "/links": "/",
    "/contribute": "/open-source/contributing/",
    "/open-source": "/open-source/contributing/",
    "/imprint": "https://henrymeyer.de/legal/imprint/",
    "/legal/imprint": "https://henrymeyer.de/legal/imprint/",
    "/code-of-conduct": "https://henrymeyer.de/code-of-conduct/",
  },
  integrations: [
    starlight({
      title: "HMLabs",
      customCss: ["./src/styles/brand.css"],
      editLink: { baseUrl: "https://github.com/HMLabs-Gaming/hmlabs.eu/edit/main/" },
      routeMiddleware: ["./src/infrastructure-navigation.ts"],
      favicon: "/favicon.ico",
      components: {
        Footer: "./src/components/Footer.astro",
        Head: "./src/components/Head.astro",
        PageTitle: "./src/components/PageTitle.astro",
        SocialIcons: "./src/components/SocialIcons.astro",
        TableOfContents: "./src/components/TableOfContents.astro",
      },
      social: [
        {
          icon: "discord",
          label: "Discord",
          href: "https://discord.gg/fuAx3waeHp",
        },
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/HMLabs-Gaming",
        },
        {
          icon: "link",
          label: "Links",
          href: "/",
        },
      ],
      sidebar: [
        {
          label: "Projects",
          slug: "projects",
        },
        { label: "Installation", slug: "projects/installation" },
        {
          label: "Launch",
          items: [
            { label: "HM Launch", link: "/launch/" },
            {
              label: "HM Launch Docs",
              items: [{ autogenerate: { directory: "launch/docs" } }],
            },
          ],
        },
        {
          label: "Modpacks",
          items: [
            { label: "HM Basic Play", slug: "projects/modpacks/hm-basic-play" },
            { label: "JS Combat Pro", slug: "projects/modpacks/js-combat-pro" },
            { label: "HM Life+", slug: "projects/modpacks/hm-lifep" },
            { label: "JS Performance Core", slug: "projects/modpacks/js-performance-core" },
            { label: "HMT Pack", slug: "projects/modpacks/hmt-pack" },
          ],
        },
        {
          label: "Resource Packs",
          items: [
            { label: "JS Green Ores", slug: "projects/resourcepacks/js-green-ores" },
            { label: "JS Cyan Ores", slug: "projects/resourcepacks/js-cyan-ores" },
            { label: "JS Removed Crosshair", slug: "projects/resourcepacks/js-removed-crosshair" },
          ],
        },
        {
          label: "Mods",
          items: [
            {
              label: "HM Scoreboard Toggle",
              slug: "projects/mods/hm-scoreboard-toggle",
            },
            {
              label: "HM Inventory Key",
              slug: "projects/mods/hm-inventory-key",
            },
            {
              label: "HM World Host",
              collapsed: true,
              items: [{ autogenerate: { directory: "projects/mods/hm-world-host" } }],
            },
            {
              label: "Attribute PVP Helper Reforged",
              slug: "projects/mods/attribute-pvp-helper-reforged",
            },
            {
              label: "Better Ping Display Reforged",
              slug: "projects/mods/better-ping-display-reforged",
            },
            {
              label: "No Void Damage",
              slug: "projects/mods/no-void-damage",
            },
            {
              label: "Villager Trade Analyzer",
              slug: "projects/mods/villager-trade-analyzer",
            },
            {
              label: "Ec & Wb Command",
              slug: "projects/mods/ecandwbcommand",
            },
          ],
        },
        {
          label: "Plugins",
          items: [
            {
              label: "HMTAPI",
              collapsed: true,
              items: [
                {
                  label: "Overview",
                  slug: "projects/plugins/hmtapi",
                },
                {
                  label: "Configuration",
                  slug: "projects/plugins/hmtapi/configuration",
                },
                {
                  label: "Endpoints",
                  slug: "projects/plugins/hmtapi/endpoints",
                },
                {
                  label: "Placeholders",
                  slug: "projects/plugins/hmtapi/placeholders",
                },
                {
                  label: "Commands",
                  slug: "projects/plugins/hmtapi/commands",
                },
                {
                  label: "Status codes",
                  slug: "projects/plugins/hmtapi/status-codes",
                },
                {
                  label: "Security",
                  slug: "projects/plugins/hmtapi/security",
                },
                {
                  label: "Performance",
                  slug: "projects/plugins/hmtapi/performance",
                },
                {
                  label: "Troubleshooting",
                  slug: "projects/plugins/hmtapi/troubleshooting",
                },
              ],
            },
          ],
        },
        {
          label: "HugoSMP SDK",
          collapsed: true,
          items: [{ autogenerate: { directory: "projects/hsmp-sdk" } }],
        },
        {
          label: "Infrastructure",
          items: [
            {
              label: "Release Workflows",
              collapsed: true,
              items: [{ autogenerate: { directory: "projects/infrastructure/release-workflows" } }],
            },
            {
              label: "Hangar Publish",
              collapsed: true,
              items: [{ autogenerate: { directory: "projects/infrastructure/hangar-publish" } }],
            },
            {
              label: "Icon Generator",
              collapsed: true,
              items: [{ autogenerate: { directory: "projects/infrastructure/icon-generator" } }],
            },
          ],
        },
        {
          label: "Open Source",
          collapsed: true,
          items: [
            { autogenerate: { directory: "open-source" } },
            { label: "Licenses & Attributions", link: "/open-source/licenses/" },
          ],
        },
      ],
    }),
  ],
});
