import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

export const onRequest = defineRouteMiddleware(({ locals, url }) => {
  const route = locals.starlightRoute;
  const launch = route.sidebar.find((entry) => entry.type === "group" && entry.label === "Launch");
  const sections = [...route.sidebar, ...(launch?.type === "group" ? launch.entries : [])].filter(
    (entry) => entry.type === "group" && ["Open Source", "Infrastructure", "HM Launch Docs", "HugoSMP SDK"].includes(entry.label),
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
        ...(section.label === "HM Launch Docs" && launch?.type === "group" ? launch.entries : route.sidebar).filter((entry) => entry.type === "link" &&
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
        entry.href === (section.label === "HugoSMP SDK" ? "/projects/hsmp-sdk/" : section.label === "HM Launch Docs" ? "/launch/docs/" : "/open-source/contributing/"),
    );
    if (overview?.type === "link") {
      route.sidebar = route.sidebar.map((entry) =>
        entry.label === section.label ? { ...overview, label: section.label } :
        entry.label === "Launch" && entry.type === "group" ? {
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
