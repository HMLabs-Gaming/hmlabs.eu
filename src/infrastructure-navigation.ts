import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

export const onRequest = defineRouteMiddleware(({ locals, url }) => {
  const route = locals.starlightRoute;
  const nested = route.sidebar.flatMap(entry =>
    entry.type === "group" && ["Launch", "Mods"].includes(entry.label) ? entry.entries : [],
  );
  const overviewPaths: Record<string, string> = {
    "HugoSMP SDK": "/projects/hsmp-sdk/",
    "HM Launch Docs": "/launch/docs/",
    "HM World Host": "/projects/mods/hm-world-host/",
    "Open Source": "/open-source/contributing/",
  };
  const sections = [...route.sidebar, ...nested].filter(
    (entry) => entry.type === "group" && (entry.label === "Infrastructure" || Object.hasOwn(overviewPaths, entry.label)),
  );
  const infrastructure = sections.find((entry) => entry.label === "Infrastructure");

  for (const section of sections) {
    if (section.type !== "group") continue;
    const groups = section === infrastructure ? section.entries : [section];
    for (const group of groups) {
      if (group.type !== "group") continue;
      const pages = group.entries.filter((entry) => entry.type === "link");
      const index = pages.findIndex((page) => page.href === url.pathname);
      if (index < 0) continue;

      route.sidebar = [
        ...(section.label === "HM Launch Docs" ? nested : route.sidebar).filter((entry) => entry.type === "link" &&
          entry.label === (section.label === "HM Launch Docs" ? "HM Launch" : "Projects")),
        { ...group, collapsed: false },
      ];
      route.pagination = { prev: pages[index - 1], next: pages[index + 1] };
      return;
    }
  }

  for (const section of sections) {
    if (section.type !== "group" || section === infrastructure) continue;
    const overview = section.entries.find(
      (entry) => entry.type === "link" &&
        entry.href === overviewPaths[section.label],
    );
    if (overview?.type === "link") {
      route.sidebar = route.sidebar.map((entry) =>
        entry.label === section.label ? { ...overview, label: section.label } :
        entry.type === "group" && ["Launch", "Mods"].includes(entry.label) ? {
          ...entry,
          entries: entry.entries.map((child) => child.label === section.label ? { ...overview, label: section.label } : child),
        } : entry,
      );
    }
  }

  if (infrastructure?.type !== "group") return;
  const links = infrastructure.entries.flatMap((group) => {
    if (group.type !== "group") return [];
    const overview = group.entries.find(
      (entry) => entry.type === "link" && /^\/projects\/infrastructure\/[^/]+\/?$/.test(entry.href),
    );
    return overview?.type === "link" ? [{ ...overview, label: group.label }] : [];
  });
  route.sidebar = route.sidebar.map((entry) =>
    entry.label === "Infrastructure" && entry.type === "group" ? { ...infrastructure, entries: links } : entry,
  );
});
