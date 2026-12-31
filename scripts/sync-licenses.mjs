import { catalog } from "./license-schema.mjs";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { parse } from "smol-toml";

const org = "HMLabs-Gaming";
const api = "https://api.github.com";
const file = "data/licenses.generated.json";
const manual = JSON.parse(fs.readFileSync("data/attributions.json", "utf8"));
const cache = new Map();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function get(url) {
  if (cache.has(url)) return cache.get(url);
  const headers = { "User-Agent": "HMLabs-license-index" };
  if (url.startsWith(api + "/") && process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000), redirect: "error" }).catch(() => null);
    if (response?.ok) {
      const data = await response.json();
      cache.set(url, data);
      return data;
    }
    if (response?.status === 404) return null;
    if (response && ![403, 429, 500, 502, 503, 504].includes(response.status)) break;
    const wait = Number(response?.headers.get("retry-after")) || 2 ** attempt;
    if (wait > 90 || response?.headers.get("x-ratelimit-remaining") === "0") break;
    await delay(wait * 1000);
  }
  throw Error("Unavailable: " + url);
}

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" }, stdio: ["ignore", "pipe", "pipe"] });
}
const safe = name => /^[\w.-]+\/[\w.-]+$/.test(name) && !name.split("/").some(part => [".",".."].includes(part));
const source = (repo, sha, name) => "https://github.com/" + repo + "/blob/" + sha + "/" + name.split("/").map(encodeURIComponent).join("/");
const relevant = /(?:^|\/)(?:licen[cs]e[^/]*|copying[^/]*|notice[^/]*|copyright[^/]*|readme(?:\.md)?|pack\.toml|index\.toml|[^/]+\.pw\.toml|modrinth\.index\.json|manifest\.json|package(?:-lock)?\.json|cargo\.(?:lock|toml)|[^/]+\.gradle(?:\.kts)?|gradle\.properties|libs\.versions\.toml|pom\.xml|go\.mod|go\.sum|pnpm-lock\.yaml|yarn\.lock|bun\.lock)$/i;
const legalDocument = /(?:^|\/)(?:licen[cs]e(?:[-_.][a-z0-9-]+)?|copying|notice|copyright)(?:\.(?:md|txt|rst))?$/i;

// Keep the last real website revision when a refresh only changed the catalog.
function websiteRevision(dir, sha) {
  const revisions = git(dir, "rev-list", "--first-parent", sha).trim().split("\n");
  for (const [index, revision] of revisions.entries()) {
    const parent = revisions[index + 1];
    if (!parent || git(dir, "diff", "--name-only", parent, revision).trim() !== file) {
      return revision;
    }
  }
}

function snapshot(repo, ref = "refs/heads/" + repo.default_branch) {
  const name = repo.full_name;
  if (!safe(name) || repo.private || repo.visibility !== "public") throw Error("Invalid public repository");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hmlabs-license-"));
  try {
    git(dir, "init", "--bare", "-q");
    const website = name === org + "/hmlabs.eu";
    git(dir, "fetch", "--quiet", website ? "--depth=8" : "--depth=1", "--no-tags", "https://github.com/" + name + ".git", ref);
    const head = git(dir, "rev-parse", "FETCH_HEAD").trim();
    const sha = website ? websiteRevision(dir, head) : head;
    const files = {};
    const blobs = [];
    for (const entry of git(dir, "ls-tree", "-rlz", sha).split("\0")) {
      const match = /^100644 blob ([a-f0-9]{40}) +(\d+)\t(.+)$/.exec(entry);
      if (!match || match[3] === file || !relevant.test(match[3]) || match[3].includes("\\") || match[3].split("/").includes("..")) continue;
      if (+match[2] > 16000000) throw Error("Oversized metadata file");
      blobs.push([match[1], match[3]]);
    }
    const raw = execFileSync("git", ["cat-file", "--batch"], { cwd: dir, input: blobs.map(([id]) => id + "\n").join(""), maxBuffer: 64 * 1024 * 1024 });
    let offset = 0;
    for (const [id, name] of blobs) {
      const end = raw.indexOf(10, offset);
      const [hash, type, size] = raw.toString("utf8", offset, end).split(" ");
      if (hash !== id || type !== "blob" || !/^\d+$/.test(size)) throw Error("Invalid blob");
      offset = end + 1;
      files[name] = raw.toString("utf8", offset, offset + Number(size));
      offset += Number(size) + 1;
    }
    return { sha, files };
  } finally { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 4 }); }
}
async function collect() {
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await get(api + "/orgs/" + org + "/repos?type=public&per_page=100&page=" + page);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const snapshots = {};
  async function visit(repo, chain = []) {
    if (!repo || repo.private || repo.visibility !== "public" || !safe(repo.full_name) || chain.length >= 12 || chain.includes(repo.full_name)) return;
    if (snapshots[repo.full_name]) return;
    if (repo.fork) repo = await get(api + "/repos/" + repo.full_name);
    if (!repo) throw Error("Missing public fork metadata");
    if (repo.private || repo.visibility !== "public") return;
    const {full_name, default_branch, fork, archived, is_template, license, owner, parent, source: upstream} = repo;
    console.log(full_name);
    snapshots[full_name] = { full_name, default_branch, fork, archived, is_template, license: license?.spdx_id,
      owner: owner.login, ...snapshot(repo) };
    for (const [key, next] of [["parent",parent],["source",upstream]]) {
      if (!next || next.private || next.visibility !== "public" || !safe(next.full_name)) continue;
      await visit(next, [...chain, full_name]);
      if (snapshots[next.full_name]) snapshots[full_name][key] = next.full_name;
    }
  }
  for (const repo of repos) await visit(repo);
  return snapshots;
}


const unique = values => [...new Set(values.filter(Boolean))].sort();
function licenses(repo) {
  const documents = [];
  const copyrights = new Set();
  for (const [name, text] of Object.entries(repo.files)) {
    if (!legalDocument.test(name)) continue;
    documents.push({ name, href: source(repo.full_name, repo.sha, name) });
    for (const line of text.split(/\r?\n/)) {
      if (/^\s*(copyright\s*(?:\(c\)|©|\d)|©)/i.test(line) && line.length < 400) copyrights.add(line.trim());
    }
  }
  const spdx = repo.license && repo.license !== "NOASSERTION" ? repo.license : null;
  const scoped = documents.some(doc => doc.name.includes("/"));
  return { documents, copyrights: [...copyrights].sort(), spdx, scoped };
}

function lineage(repo, snapshots) {
  const chain = [];
  const seen = new Set([repo.full_name]);
  let cursor = repo;
  while (cursor.fork && chain.length < 12) {
    const next = snapshots[cursor.parent];
    if (!next || seen.has(next.full_name)) break;
    seen.add(next.full_name);
    chain.push(next.full_name);
    cursor = next;
  }
  const incomplete = cursor.fork || Boolean(repo.source && !seen.has(repo.source));
  return { chain, incomplete, source: repo.source };
}

function packEntries(repo) {
  const entries = [];

  for (const [name, text] of Object.entries(repo.files)) {
    if (!/(^|\/)pack\.toml$/.test(name)) continue;
    const pack = parse(text);
    const dir = path.posix.dirname(name);
    const index = path.posix.join(dir, pack.index?.file ?? "index.toml");
    if (!repo.files[index]) throw Error("Missing pack index: " + name);
    for (const item of parse(repo.files[index]).files ?? []) {
      const file = path.posix.join(dir, item.file);
      if (!file.endsWith(".pw.toml")) {
        if (/\.(jar|zip|mrpack)$/i.test(file)) entries.push({name: item.file, provider:"External", evidence:index});
        continue;
      }
      if (!repo.files[file]) throw Error("Missing pack entry: " + file);

      const data = parse(repo.files[file]);
      const mr = data.update?.modrinth;
      const cf = data.update?.curseforge;
      entries.push({ name: data.name || data.filename, filename: data.filename, evidence:file,
        provider: mr ? "Modrinth" : cf ? "CurseForge" : "External",
        id: String(mr?.["mod-id"] ?? cf?.["project-id"] ?? ""),
        version: String(mr?.version ?? cf?.["file-id"] ?? ""),
        kind: item.file.split("/")[0], optional: data.option?.optional === true,
        side: data.side, pack: pack.version, distribution: dir.includes("curseforge") ? "CurseForge" : dir.includes("modrinth") ? "Modrinth" : "Packwiz" });
    }
  }
  for (const [name, text] of Object.entries(repo.files)) {
    if (name.endsWith("modrinth.index.json")) {
      for (const item of JSON.parse(text).files ?? []) {
        const match = item.downloads?.[0]?.match(/^https:\/\/cdn\.modrinth\.com\/data\/([\w]+)\/versions\/([\w]+)\//);
        entries.push({name:item.path, provider:match ? "Modrinth" : "External", id:match?.[1],version:match?.[2], evidence:name, optional:item.env?.client === "optional"});
      }
    }
    if (name.endsWith("manifest.json")) {
      const manifest = JSON.parse(text);
      if (manifest.manifestType === "minecraftModpack") for (const item of manifest.files) {
        entries.push({name:"Project " + item.projectID, provider:"CurseForge", id:String(item.projectID),version:String(item.fileID),evidence:name,optional:item.required === false});
      }
    }
  }
  return entries;
}

function dependencies(repo) {
  const list = new Map();
  const add = (type, name, version, scope, evidence) => {
    if (!name || typeof name !== "string" || name.length > 220 || typeof version !== "string") return;
    const key = JSON.stringify([type, name, version]);
    const entry = list.get(key) ?? {type, name, version, scopes: [], evidence: []};
    entry.scopes = unique([...entry.scopes, scope]);
    entry.evidence = unique([...entry.evidence, evidence]);
    list.set(key, entry);
  };
  for (const [file, text] of Object.entries(repo.files)) {
    const base = path.posix.basename(file);
    if (base === "go.mod") {
      for (const match of text.matchAll(/^\s*(?:require\s+)?([\w./-]+)\s+(v[^\s]+)(.*)$/gm)) add("Go",match[1],match[2],match[3].includes("indirect") ? "indirect" : "require",file);
    }
    if (base === "package.json") {
      const manifest = JSON.parse(text);
      for (const section of ["dependencies","devDependencies","optionalDependencies","peerDependencies"]) {
        for (const [name, version] of Object.entries(manifest[section] ?? {})) add("npm", name, version, section, file);
      }
    } else if (base === "package-lock.json") {
      for (const [key, pkg] of Object.entries(JSON.parse(text).packages ?? {})) {
        if (key.includes("node_modules/")) add("npm",key.split("node_modules/").at(-1),pkg.version,pkg.dev ? "locked dev" : "locked",file);
      }
    } else if (base === "pnpm-lock.yaml") {
      const section = text.split(/\npackages:\s*\n/)[1]?.split(/\n\S/)[0] ?? "";
      for (const match of section.matchAll(/^  ['"]?(@?[^'"\s]+?)@([^'"\s:()]+)(?:\([^:]+)?['"]?:/gm)) add("npm",match[1],match[2],"locked",file);
    } else if (base === "Cargo.lock") {
      for (const pkg of parse(text).package ?? []) if (pkg.source) add("Cargo",pkg.name,pkg.version,"locked",file);
    } else if (base === "Cargo.toml") {
      const manifest = parse(text);
      for (const section of ["dependencies","dev-dependencies","build-dependencies"]) {
        for (const [key, value] of Object.entries(manifest[section] ?? {})) {
          if (value.path || value.workspace) continue;
          add("Cargo", value.package ?? key, typeof value === "string" ? value : value.version ?? value.git ?? "unknown",section,file);
        }
      }
    } else if (/\.gradle(?:\.kts)?$/.test(file)) {
      for (const match of text.matchAll(/^\s*(\w+)\s*\(?\s*["']([\w.-]+:[\w.-]+):([^"']+)["']/gm)) {
        const version = match[3].replace(/\$\{(?:project\.)?(\w+)\}/g, (original, key) =>
          repo.files["gradle.properties"]?.split(/\r?\n/).find(line => line.startsWith(key + "="))?.slice(key.length+1) ?? original);
        add("Maven",match[2],version,match[1],file);
      }
    } else if (base === "pom.xml") {
      for (const match of text.matchAll(/<dependency>([\s\S]*?)<\/dependency>/g)) {
        const value = key => match[1].match(new RegExp("<"+key+">([^<]+)</"+key+">"))?.[1];
        if (value("groupId") && value("artifactId")) add("Maven",value("groupId")+":"+value("artifactId"),value("version") ?? "unknown",value("scope") ?? "compile",file);
      }
    }
  }
  return [...list.values()].sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b),"en"));
}

async function modrinth(ids) {
  const projects = new Map();
  const teams = new Map();
  const base = "https://api.modrinth.com/v2/";
  async function batches(endpoint, keys, write) {
    for (let i = 0; i < keys.length; i += 50) {
      const url = base + endpoint + "?ids=" + encodeURIComponent(JSON.stringify(keys.slice(i, i + 50)));
      for (const data of await get(url)) write(data);
    }
  }
  await batches("projects", ids, data => projects.set(data.id, data));
  await batches("teams", unique([...projects.values()].map(item => item.team)), members => {
    if (members.length) teams.set(members[0].team_id, members.map(member => member.user.username).sort());
  });
  return id => {
    const data = projects.get(id);
    return { href: "https://modrinth.com/project/" + id, license: data?.license?.id ?? null,
      authors: teams.get(data?.team) ?? [], title: data?.title, kind: data?.project_type };
  };
}

function licenseLabels(repo, info) {
  const root = repo.files.LICENSE ?? repo.files.license ?? "";
  if (root.includes("multi-license model") && root.includes("CC BY 4.0")) return ["MIT · code", "CC BY 4.0 · written content", "All rights reserved · branding and assets"];
  if (repo.files["LICENSE-CC0.txt"] && repo.files["LICENSE-MIT.txt"] && repo.files["README.md"]?.includes("CC0 1.0")) return ["CC0 1.0 · original visual assets", "MIT · metadata and workflows"];
  if (/All Rights Reserved/i.test(root) && root.length < 200) return ["All rights reserved"];
  if (repo.files["apps/app/Cargo.toml"] && parse(repo.files["apps/app/Cargo.toml"]).package?.license === "GPL-3.0-only") return ["GPL-3.0-only · launcher", "Package-specific licenses"];
  if (repo.full_name === org + "/hm-launch" && repo.files["README.md"]?.includes("licensed under GPL-3.0-only")) return ["GPL-3.0-only · launcher", "Separately licensed assets"];
  if (info.spdx) return [info.spdx];
  if (/^The MIT License \(MIT\)/.test(root)) return ["MIT"];
  if (/GNU GENERAL PUBLIC LICENSE\s+Version 3,/.test(root)) return ["GPL v3 · see terms"];
  return [];
}

function packageLink(dep) {
  if (dep.type === "npm" && /^(@[\w.-]+\/)?[\w.-]+$/.test(dep.name)) return "https://www.npmjs.com/package/" + dep.name;
  if (dep.type === "Cargo" && /^[\w-]+$/.test(dep.name)) return "https://crates.io/crates/" + dep.name;
  if (dep.type === "Go" && /^[\w./-]+$/.test(dep.name)) return "https://pkg.go.dev/" + dep.name;
  if (dep.type === "Maven" && /^[\w.-]+:[\w.-]+$/.test(dep.name)) return "https://central.sonatype.com/artifact/" + dep.name.replace(":", "/");
}
async function resolvePackages(projects) {
  const queue = new Map();
  for (const project of projects) {
    const direct = new Set(project.dependencies.filter(dep => dep.scopes.some(scope => !scope.startsWith("locked"))).map(dep => dep.name));
    for (const dep of project.dependencies) {
    dep.href = packageLink(dep);
    if (!dep.href || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(dep.version) || !direct.has(dep.name)) continue;
    const url = dep.type === "npm" ? "https://registry.npmjs.org/" + encodeURIComponent(dep.name) + "/" + dep.version :
      dep.type === "Cargo" ? "https://crates.io/api/v1/crates/" + dep.name + "/" + dep.version : null;
    if (!url) continue;
    if (!queue.has(url)) queue.set(url, []);
    queue.get(url).push(dep);
  }
  }
  console.log("Direct package lookups:", queue.size);
  const items = [...queue];
  async function worker() {
    while (items.length) {
      const [url, deps] = items.pop();
      const data = await get(url);
      const license = data?.version?.license ?? data?.license;
      for (const dep of deps) if (typeof license === "string") dep.license = license;
    }
  }
  await Promise.all(Array.from({length: 4}, worker));
}

async function generate(snapshots) {
  const projects = [];
  const upstreams = [];
  const ids = [];
  for (const repo of Object.values(snapshots).sort((a,b) => a.full_name.localeCompare(b.full_name,"en"))) {
    const name = repo.full_name.split("/")[1];
    const info = licenses(repo);
    const record = { name: repo.full_name, branch: repo.default_branch, sha: repo.sha,
      archived: repo.archived, template: repo.is_template, fork: repo.fork,
      licenses: licenseLabels(repo, info), documents: info.documents, copyrights: info.copyrights,
      ...lineage(repo, snapshots) };
    if (!repo.full_name.startsWith(org + "/")) {
      upstreams.push(record);
      continue;
    }
    if (name === "hm-launch") record.documents.push({name:"README.md · License and credits",href:source(repo.full_name,repo.sha,"README.md")});
    record.origins = (manual[name] ?? []).map(({evidence, match, ...origin}) => {
      if (!repo.files[evidence]?.includes(match) || !repo.files[evidence].includes(origin.href)) throw Error("Missing attribution evidence: " + name);
      return {...origin, evidence: source(repo.full_name,repo.sha,evidence)};
    });
    record.dependencies = dependencies(repo);
    record.pack = packEntries(repo);
    for (const entry of record.pack) if (entry.provider === "Modrinth") ids.push(entry.id);
    for (const item of record.origins) if (item.href.startsWith("https://modrinth.com/project/")) ids.push(item.href.split("/").at(-1));
    projects.push(record);
  }
  const lookup = await modrinth(unique(ids));
  for (const project of projects) {
    for (const item of project.origins) if (item.href.startsWith("https://modrinth.com/project/")) Object.assign(item,lookup(item.href.split("/").at(-1)));
    const seen = new Map();
    project.pack = project.pack.filter(entry => {
      const key = [entry.provider,entry.id || entry.name,entry.version,entry.optional].join(":");
      if (seen.has(key)) {
        const first = seen.get(key);
        first.distributions = unique([...first.distributions, entry.distribution]);
        first.evidence = unique([...first.evidence, entry.evidence]);
        return false;
      }
      entry.distributions = unique([entry.distribution]);
      delete entry.distribution;
      entry.evidence = [entry.evidence];
      seen.set(key, entry);
      if (entry.provider === "Modrinth") Object.assign(entry,lookup(entry.id));
      if (entry.provider === "CurseForge" && /^\d+$/.test(entry.id)) entry.href = "https://www.curseforge.com/minecraft/search?search=" + encodeURIComponent(entry.name);
      return true;
    });
  }
  await resolvePackages(projects);
  return {projects, upstreams};
}

const snapshots = await collect();
const data = catalog.parse(await generate(snapshots));
if (fs.existsSync(file)) {
  const previous = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const old of previous.projects) {
    const current = data.projects.find(project => project.name === old.name);
    if (!current || current.pack.length < old.pack.length * 0.8 ||
        current.dependencies.length < old.dependencies.length * 0.8 ||
        current.dependencies.filter(entry => entry.license).length < old.dependencies.filter(entry => entry.license).length * 0.8 ||
        (old.licenses.length && !current.licenses.length) ||
        current.chain.length < old.chain.length ||
        current.pack.filter(entry => entry.license).length < old.pack.filter(entry => entry.license).length * 0.8) {
      throw Error("Review coverage change before replacing snapshot: " + old.name);
    }
  }
}
const output = JSON.stringify(data,null,2) + "\n";
if (!fs.existsSync(file) || fs.readFileSync(file,"utf8") !== output) {
  fs.writeFileSync(file + ".tmp", output, {flag:"wx"});
  fs.renameSync(file + ".tmp",file);
}
