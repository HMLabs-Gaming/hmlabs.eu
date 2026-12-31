import { z } from "zod";

const name = z.string().regex(/^[\w.-]+\/[\w.-]+$/);
const file = z.string().regex(/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[^\x00-\x1f\\]+$/);
const url = z.url({ protocol: /^https$/, hostname: /^(github\.com|modrinth\.com|www\.curseforge\.com|www\.npmjs\.com|crates\.io|central\.sonatype\.com|pkg\.go\.dev|www\.hugosmp\.net)$/ })
  .refine(value => !new URL(value).username && !new URL(value).password);
const strings = z.array(z.string());
const repo = z.strictObject({
  name, branch: z.string(), sha: z.string().regex(/^[a-f0-9]{40}$/),
  archived: z.boolean(), template: z.boolean(), fork: z.boolean(),
  licenses: strings, copyrights: strings,
  documents: z.array(z.strictObject({ name: file, href: url })),
  chain: z.array(name).max(12), incomplete: z.boolean(), source: name.optional(),
});
const project = repo.extend({
  origins: z.array(z.strictObject({
    name: z.string(), href: url, evidence: url, author: z.string().optional(), note: z.string().optional(),
    authors: strings.optional(), title: z.string().optional(), kind: z.string().optional(), license: z.string().nullish(),
  })),
  dependencies: z.array(z.strictObject({
    name: z.string(), type: z.enum(["npm","Cargo","Maven","Go"]), version: z.string(), scopes: strings,
    evidence: z.array(file), href: url.optional(), license: z.string().optional(),
  })),
  pack: z.array(z.strictObject({
    name: z.string(), filename: z.string().optional(), evidence: z.array(file), provider: z.enum(["Modrinth","CurseForge","External"]),
    id: z.string().optional(), version: z.string().optional(), kind: z.string().optional(), optional: z.boolean().optional(),
    side: z.string().optional(), pack: z.string().optional(), distributions: strings, href: url.optional(),
    license: z.string().nullish(), title: z.string().optional(), authors: strings.optional(),
  })),
});
export const catalog = z.strictObject({
  projects: z.array(project).min(1), upstreams: z.array(repo),
}).refine(data => {
  const names = new Set([...data.projects, ...data.upstreams].map(repo => repo.name));
  return names.size === data.projects.length + data.upstreams.length &&
    data.projects.every(repo => repo.name.startsWith("HMLabs-Gaming/") && repo.chain.every(name => names.has(name)));
});
