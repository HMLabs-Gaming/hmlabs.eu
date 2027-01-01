# HMLabs Website

HMLabs is an independent collection of open-source Minecraft mods, plugins, modpacks, resource packs, and software tools.
The documentation is published at [hmlabs.eu](https://hmlabs.eu/). It is built with [Astro](https://astro.build)
and [Starlight](https://starlight.astro.build).

The site currently documents:

- Modpacks
- Resource packs
- Mods
- Plugins

## Requirements

- Node.js LTS
- npm

## Development

Install dependencies and start the development server from this directory:

```bash
npm install
npm run dev
```

The site is available at [http://localhost:4321](http://localhost:4321). Astro watches the
source files and reloads the page as you work.

## Commands

| Command           | Description                        |
| ----------------- | ---------------------------------- |
| `npm run dev`     | Start the development server       |
| `npm run build`   | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run start`   | Alias for the development server   |
| `npm run astro`   | Run the Astro CLI                  |

The production build is the project's automated validation check. There is currently no
separate lint or test script.

## Project structure

```text
public/                  Files served directly, including browser scripts
src/assets/              Project artwork and badges
src/components/          Custom Astro and Starlight components
src/content/docs/        Markdown and MDX documentation pages
src/content.config.ts    Content collection configuration
astro.config.mjs         Site metadata, redirects, integrations, and sidebar
vercel.mjs               Automatic project shortcuts and legacy aliases
```

Documentation pages are created below `src/content/docs/`. Their paths become site URLs;
for example, `src/content/docs/projects/modpacks/hmt-pack/index.mdx` is available at
`/projects/modpacks/hmt-pack/`. Add pages to the sidebar in
`astro.config.mjs` when they should appear in site navigation.

## License catalog

Run `npm run sync:licenses` with Node 24 and Git to update `data/licenses.generated.json`.
The website reads this snapshot at build time. The daily workflow collects public
default-branch snapshots and commits only changed catalog data on main. A Git-connected
Vercel project can build that commit automatically. Check branch protection and
GitHub Actions write permissions before enabling the workflow.

Add documented origins to `data/attributions.json` with the original URL and a matching
repository evidence file. Review any coverage reduction before replacing a snapshot.
The catalog covers indexed pack files and statically readable dependency declarations.
CurseForge IDs lack verified author and license metadata. Dynamic Gradle expressions,
bundled files, release-only assets, unindexed overrides and transitive licenses may
require separate review. Check the original distribution notices for each release.

## Synced documentation

`npm run dev` and `npm run build` first run `npm run sync:docs`. Git fetches a
shallow snapshot of each public `main` branch, except HM World Host on `rererewrite`.
The generated directories under
`src/content/docs/projects/infrastructure/` and `src/content/docs/open-source/`
are ignored by Git. Edit pages in
the source repositories and rerun the sync to refresh them. Each guide needs
`title`, `description` and a unique integer `sidebar.order`. The standalone
privacy and contributor documents stay in their source repositories.

Open Source imports the four community files listed in `scripts/sync-docs.mjs`
from [HMLabs-Gaming/.github](https://github.com/HMLabs-Gaming/.github).
The sync generates page metadata from the source headings.

To preview unpublished changes, point `HMLABS_DOCS_ROOT` at the directory
containing the `release-workflows`, `Hangar-Publish`, `icon-generator`, `hsmp-sdk` and `.github` checkouts. For sibling
checkouts in PowerShell, run `$env:HMLABS_DOCS_ROOT = '..'` before the npm command.
Remove the variable to use GitHub again. Leave it unset on Vercel.

HM World Host uses the same snapshot for its public guides, project icon and relay
directory. The sync validates the source and copies it byte for byte to
`public/api/world-host/relays.json`. To test only that repository from a local
working tree, set `$env:HMLABS_WORLD_HOST_ROOT = '../hm-world-host'` before
`npm run build`. Leave this variable unset on Vercel.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for writing guidance, navigation updates, asset
conventions, validation steps, and pull request expectations. For a local production check,
run:

```bash
npm run build
```

The site does not require environment variables. Do not commit secrets, local environment
files, or generated `dist/` output.

## Deployment

Astro generates a static site in `dist/`. The canonical URL is configured in
`astro.config.mjs`. Each project with an `index.md` or `index.mdx` under
`src/content/docs/projects/<category>/<slug>/` automatically gets a short
`/<slug>` URL. Astro and Vercel share the redirect rules in `vercel.mjs`.
Only aliases that differ from the project slug need an explicit entry.

## Links

- [Live site](https://hmlabs.eu/)
- [GitHub organization](https://github.com/HMLabs-Gaming)
- [Discord community](https://discord.gg/fuAx3waeHp)
- [Modrinth organization](https://modrinth.com/organization/9zYhowm8)
- [CurseForge projects](https://www.curseforge.com/members/henrymmey/projects)

## License

This repository uses a multi-license model. Source code, configuration, and scripts are
licensed under [MIT](./LICENSE); written documentation is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/);
and logos, icons, project artwork, and other branding assets are All Rights Reserved. See
[LICENSE](./LICENSE) for the complete terms.
