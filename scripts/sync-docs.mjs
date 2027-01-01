import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fromMarkdown } from "mdast-util-from-markdown";
import yaml from "js-yaml";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const destination = "src/content/docs";
const relayPath = "infrastructure/website/api/world-host/relays.json";
const relayRepo = "hm-world-host";
const relayBranch = "rererewrite";
const community = {
  CONTRIBUTING: ["contributing", "Contributing", "How to report issues, suggest features and submit changes."],
  CODE_OF_CONDUCT: ["code-of-conduct", "Code of Conduct", "Community standards and enforcement guidelines."],
  SECURITY: ["security", "Security Policy", "How to report vulnerabilities privately."],
  SUPPORT: ["support", "Support", "Where to get help with HMLabs projects."],
};
const communityFiles = Object.keys(community).map(name => name + ".md");
const sources = [
  {
    repo: relayRepo,
    directory: "projects/mods/hm-world-host",
    required: "index installation hosting access joining privacy troubleshooting faq",
  },
  { repo: ".github", directory: "open-source" },
  {
    repo: "release-workflows",
    directory: "projects/infrastructure/release-workflows",
    required: "index setup naming secrets platform-publishing examples contributing migration troubleshooting",
  },
  {
    repo: "Hangar-Publish",
    directory: "projects/infrastructure/hangar-publish",
    required: "index setup configuration files dependencies examples troubleshooting",
  },
  {
    repo: "icon-generator",
    directory: "projects/infrastructure/icon-generator",
    required: "index setup",
  },
  {
    repo: "hsmp-sdk",
    directory: "projects/hsmp-sdk",
    required: "index setup secrets data auth connections pay afk errors examples testing troubleshooting",
  },
];
const local = process.env.HMLABS_DOCS_ROOT;
const marker = ".hmlabs-generated";
const decoder = new TextDecoder("utf-8", { fatal: true });

function git(cwd, ...args) {
  return execFileSync("git", args, {
    cwd,
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

function eligible(name) {
  if (name === "CONTRIBUTING.md" || name.startsWith("legal/")) return false;
  if (name.split("/").some(part => part.startsWith("."))) return false;
  if (!/\.(md|png|jpe?g|gif|webp|avif)$/i.test(name)) return false;
  if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.[a-z0-9]+$/.test(name) ||
      /(?:^|\/)(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\/|\.)/.test(name)) {
    throw Error("Unsafe documentation path: " + name);
  }
  return true;
}

function validateRelays(bytes) {
  const invalid = () => { throw Error("HM World Host: invalid relay directory"); };
  if (!bytes || bytes.length > 8192 || bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) invalid();
  const text = decoder.decode(bytes);
  const data = JSON.parse(text);
  const keys = (value, names) => value && typeof value === "object" &&
    Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key));
  if (!keys(data, ["version", "relays"]) || data.version !== 1 ||
      !Array.isArray(data.relays) || data.relays.length < 1 || data.relays.length > 4) invalid();
  // JSON.parse collapses duplicate keys. Count the original property tokens too.
  const tokens = text.match(/"(?:\\.|[^"\\])*"(?=\s*:)/g);
  if (tokens?.length !== 2 + 4 * data.relays.length) invalid();
  const ids = new Set();
  for (const relay of data.relays) {
    if (!keys(relay, ["id", "region", "host", "port"]) ||
        typeof relay.id !== "string" || !/^[a-z][a-z0-9]{1,11}$/.test(relay.id) ||
        ids.has(relay.id) || typeof relay.region !== "string" ||
        !/^[A-Za-z0-9][A-Za-z0-9 ,.-]{0,31}$/.test(relay.region) || relay.region.endsWith(" ") ||
        relay.host !== relay.id + ".host.hmlabs.eu" || relay.port !== 25575) invalid();
    ids.add(relay.id);
  }
  if (/[.eE]/.test(text.replace(/"(?:\\.|[^"\\])*"/g, ""))) invalid();
}

async function snapshot(repo, work) {
  const files = new Map();
  const override = repo === relayRepo && process.env.HMLABS_WORLD_HOST_ROOT;
  if (local || override) {
    const checkout = override ? path.resolve(root, override) : path.resolve(root, local, repo);
    if (repo === ".github") {
      if (!(await fs.lstat(checkout)).isDirectory()) throw Error("Invalid community checkout");
      for (const name of communityFiles) {
        const file = path.join(checkout, name);
        if (!(await fs.lstat(file)).isFile()) throw Error("Invalid community file: " + name);
        files.set(name, await fs.readFile(file));
      }
      console.log(repo, "local working tree at", git(checkout, "rev-parse", "HEAD").toString().trim());
      return files;
    }
    const docs = path.join(checkout, "docs");
    if (!(await fs.lstat(docs)).isDirectory()) throw Error("Invalid docs directory");
    async function read(dir = "") {
      for (const entry of await fs.readdir(path.join(docs, dir), { withFileTypes: true })) {
        if (entry.name.startsWith(".")) continue;
        const name = path.posix.join(dir, entry.name);
        if (entry.isDirectory()) await read(name);
        else if (entry.isFile() && eligible(name)) files.set(name, await fs.readFile(path.join(docs, name)));
      }
    }
    await read();
    if (repo === relayRepo) {
      let file = checkout;
      for (const part of relayPath.split("/")) {
        file = path.join(file, part);
        const stat = await fs.lstat(file);
        if (part === "relays.json" ? !stat.isFile() || stat.size > 8192 : !stat.isDirectory()) {
          throw Error("Invalid HM World Host relay source");
        }
      }
      files.set(relayPath, await fs.readFile(file));
      const icon = path.join(checkout, "icon-512.png");
      if (!(await fs.lstat(icon)).isFile()) throw Error("Invalid HM World Host icon");
      files.set("icon-512.png", await fs.readFile(icon));
    }
    if (repo === "icon-generator") {
      const assets = path.join(checkout, "public");
      const mark = path.join(assets, "mark.svg");
      if (!(await fs.lstat(assets)).isDirectory() || !(await fs.lstat(mark)).isFile()) {
        throw Error("Invalid Icon Generator mark");
      }
      files.set("mark.svg", await fs.readFile(mark));
    }
    console.log(repo, "local working tree at", git(checkout, "rev-parse", "HEAD").toString().trim());
  } else {
    // A bare fetch never checks out or executes repository files.
    await fs.mkdir(work);
    git(work, "init", "--bare", "--quiet");
    git(work, "fetch", "--quiet", "--depth=1", "--no-tags",
      "https://github.com/HMLabs-Gaming/" + repo + ".git", "refs/heads/" + (repo === relayRepo ? relayBranch : "main"));
    const sha = git(work, "rev-parse", "FETCH_HEAD").toString().trim();
    console.log(repo, sha);
    const paths = repo === ".github" ? communityFiles : ["docs/"];
    if (repo === "icon-generator") paths.push("public/mark.svg");
    if (repo === relayRepo) paths.push(relayPath, "icon-512.png");
    const entries = git(work, "ls-tree", "-rz", sha, "--", ...paths).toString().split("\0");
    for (const entry of entries) {
      const match = /^100644 blob ([a-f0-9]+)\t(.+)$/.exec(entry);
      if (!match) continue;
      const [, hash, file] = match;
      if (repo === ".github") {
        if (communityFiles.includes(file)) files.set(file, git(work, "cat-file", "blob", hash));
      } else if (repo === "icon-generator" && file === "public/mark.svg") {
        files.set("mark.svg", git(work, "cat-file", "blob", hash));
      } else if (repo === relayRepo && [relayPath, "icon-512.png"].includes(file)) {
        files.set(file, git(work, "cat-file", "blob", hash));
      } else if (file.startsWith("docs/") && eligible(file.slice(5))) {
        files.set(file.slice(5), git(work, "cat-file", "blob", hash));
      }
    }
  }
  if (repo === relayRepo) {
    if (!files.has(relayPath)) throw Error("HM World Host: missing " + relayPath);
    validateRelays(files.get(relayPath));
  }
  return files;
}

function rewrite(body, name, files, repo, assets) {
  const edits = [];
  const base = "https://github.com/HMLabs-Gaming/" + repo;
  const prefix = "/" + sources.find(source => source.repo === repo).directory + "/";
  function visit(node) {
    if (node.type === "html") throw Error("Unsupported Markdown in " + name);
    if (node.type === "code") {
      const lines = body.slice(node.position.start.offset, node.position.end.offset).split("\n");
      const fence = /^(?: {0,3})(```+|~~~+)/.exec(lines[0]);
      const closing = lines.at(-1).trim();
      if (fence && (lines.length < 2 || !closing.startsWith(fence[1]) ||
          closing.split("").some(char => char !== fence[1][0]))) {
        throw Error("Unclosed code block in " + name);
      }
    }
    if (node.url) {
      const url = node.url;
      const [, raw, suffix] = /^([^?#]*)(.*)$/.exec(url);
      let href;
      if (repo === ".github") {
        const file = raw.replace(/^(?:https:\/\/github\.com\/HMLabs-Gaming\/\.github\/blob\/main\/|\.\/)/, "");
        if (communityFiles.includes(file)) {
          href = "/open-source/" + community[file.slice(0, -3)][0] + "/";
        } else if (raw.startsWith("https://hmlabs.eu/")) {
          href = raw.slice("https://hmlabs.eu".length);
        } else if (/^\/(?!\/)/.test(raw)) return;
      }
      if (!href && /^(https?:\/\/|mailto:|#)/i.test(url)) return;
      if (/^\/\/|\\|[\x00-\x20]/i.test(url) || (!href && /^[a-z]+:/i.test(url))) {
        throw Error("Unsafe link in " + name);
      }
      if (!href && repo === ".github") throw Error("Unknown community link: " + url);
      if (!href) {
        const target = path.posix.normalize(path.posix.join(
          raw.startsWith("/") ? "docs" : path.posix.dirname("docs/" + name), decodeURIComponent(raw),
        )).replace(/\/$/, "");
        if (target.startsWith("../") || target === "..") throw Error("Link outside repository: " + url);
        if (!target.startsWith("docs/") && target !== "docs") {
          if (repo === relayRepo && target.startsWith("docs-internal/")) throw Error("Internal documentation link");
          const branch = repo === relayRepo ? relayBranch : "main";
          href = base + (raw.endsWith("/") ? "/tree/" : "/blob/") + branch + "/" + target.split("/").map(encodeURIComponent).join("/");
        } else {
          const file = target === "docs" ? "index.md" : target.slice(5);
          const page = [file, file + ".md", file + "/index.md"].find(candidate => candidate.endsWith(".md") && files.has(candidate));
          if (page) {
            href = prefix + page.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "/");
          } else if (files.has(file)) {
            assets.add(file);
            href = "./" + path.posix.relative(path.posix.dirname(name), file);
          } else {
            throw Error("Missing link target in " + name + ": " + url);
          }
        }
      }
      const { start, end } = node.position;
      const source = body.slice(start.offset, end.offset);
      const delimiter = node.type === "definition" ? "]:" : "](";
      const offset = source.indexOf(url, source.lastIndexOf(delimiter) + delimiter.length);
      if (offset < 0) throw Error("Unsupported link syntax in " + name);
      edits.push([start.offset + offset, url.length, href + suffix]);
    }
    node.children?.forEach(visit);
  }
  visit(fromMarkdown(body));
  for (const [offset, length, value] of edits.reverse()) {
    body = body.slice(0, offset) + value + body.slice(offset + length);
  }
  return body;
}

function communityPage(name, bytes) {
  const [slug, label, description] = community[name.slice(0, -3)];
  const order = communityFiles.indexOf(name) + 1;
  const text = decoder.decode(bytes).replaceAll("\r\n", "\n").trim();
  if (!text) throw Error("Empty community file: " + name);
  const heading = /^# (.+)\n/.exec(text);
  if (!heading) throw Error("Missing title in " + name);
  const title = heading[1];
  const editUrl = "https://github.com/HMLabs-Gaming/.github/edit/main/" + name;
  const header = yaml.dump({ title, description, sidebar: { order, label }, editUrl });
  const content = text.slice(heading[0].length).trim();
  if (!content || content.startsWith("---")) throw Error("Invalid community content: " + name);
  const body = rewrite(content, name, new Map(), ".github", new Set());
  return [slug + ".md", "---\n" + header + "---\n" + body + "\n"];
}

async function prepare(source, files, stage) {
  const { repo, required } = source;
  const expected = repo === ".github" ? communityFiles : required.split(" ").map(page => page + ".md");
  for (const file of expected) {
    if (!files.has(file)) throw Error(repo + ": missing " + file);
  }
  const output = path.join(stage, source.directory);
  const assets = new Set();
  const orders = new Set();
  const generated = [];
  async function save(name, content) {
    const dest = path.join(output, name);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, content, { flag: "wx" });
    generated.push(name);
  }
  for (const [name, bytes] of files) {
    if (repo === ".github") {
      await save(...communityPage(name, bytes));
      continue;
    }
    if (!name.endsWith(".md")) continue;
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/.exec(decoder.decode(bytes));
    if (!match) throw Error(repo + ": invalid frontmatter in " + name);
    const meta = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
    const { title, description, sidebar } = meta;
    if (![title, description].every(value => typeof value === "string" && value.trim()) ||
        !Number.isSafeInteger(sidebar?.order) || orders.has(sidebar.order) ||
        !match[2].trim()) throw Error(repo + ": invalid page metadata in " + name);
    orders.add(sidebar.order);
    const branch = repo === relayRepo ? relayBranch : "main";
    const editUrl = "https://github.com/HMLabs-Gaming/" + repo + "/edit/" + branch + "/docs/" + name;
    const header = yaml.dump({ title, description, sidebar: { order: sidebar.order }, editUrl });
    let body = rewrite(match[2].replace(/^\s*# [^\n]+\n/, ""), name, files, repo, assets);
    if (repo === "icon-generator" && name === "index.md") {
      body = body.replace("[Open the Icon Generator]", "[Open Icon Generator]");
    }
    if (!body.trim()) throw Error("Empty page: " + name);
    await save(name, "---\n" + header + "---\n" + body);
  }
  for (const asset of assets) await save(asset, files.get(asset));
  if (repo === relayRepo) {
    const icon = sharp(files.get("icon-512.png"), { limitInputPixels: 512 * 512 });
    const { format, width, height } = await icon.metadata();
    if (format !== "png" || width !== 512 || height !== 512) throw Error("Invalid HM World Host icon");
    await save("icon-512.png", await icon.png().toBuffer());
  }
  if (repo === "icon-generator") {
    // Accept only the standalone, single-path logo without scripts or external references.
    const mark = decoder.decode(files.get("mark.svg")).trim();
    if (!/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 32 32"><path fill="#[a-fA-F0-9]{6}" d="[MmLlHhVvZz0-9. ,+-]+"\/><\/svg>$/.test(mark)) {
      throw Error("Unexpected Icon Generator mark");
    }
    await save("mark.svg", mark);
  }
  await fs.writeFile(path.join(output, marker), JSON.stringify(generated));
}

async function checkExisting(dir) {
  const stat = await fs.lstat(dir).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!stat) return false;
  if (!stat.isDirectory() || !(await fs.lstat(path.join(dir, marker))).isFile()) {
    throw Error("Refusing to replace unmanaged directory: " + dir);
  }
  const files = new Set(JSON.parse(await fs.readFile(path.join(dir, marker), "utf8")));
  for (const entry of await fs.readdir(dir, { recursive: true, withFileTypes: true })) {
    const name = path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/");
    if (entry.isDirectory() && [...files].some(file => file.startsWith(name + "/"))) continue;
    if (!entry.isFile() || (name !== marker && !files.has(name))) throw Error("Unexpected file: " + name);
  }
  return true;
}

async function ensureDirectory(relative) {
  let dir = root;
  for (const part of relative.split("/")) {
    dir = path.join(dir, part);
    await fs.mkdir(dir).catch(error => { if (error.code !== "EEXIST") throw error; });
    if (!(await fs.lstat(dir)).isDirectory()) throw Error("Unsafe destination: " + dir);
  }
  return dir;
}
const parent = await ensureDirectory(destination);
await ensureDirectory(destination + "/projects/infrastructure");
await ensureDirectory(destination + "/projects/mods");
const stage = await fs.mkdtemp(path.join(parent, ".sync-"));
const installed = [];
let preserve = false;
try {
  const snapshots = [];
  for (const { repo } of sources) {
    snapshots.push(await snapshot(repo, path.join(stage, repo + ".git")));
  }
  for (const [index, source] of sources.entries()) {
    await prepare(source, snapshots[index], stage);
  }
  const relayDir = await ensureDirectory("public/api/world-host");
  const relayDest = path.join(relayDir, "relays.json");
  const relayOutput = path.join(stage, "relays.json");
  await fs.writeFile(relayOutput, snapshots[sources.findIndex(source => source.repo === relayRepo)].get(relayPath), { flag: "wx" });
  const existing = await fs.lstat(relayDest).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (existing && !existing.isFile()) throw Error("Unsafe relay destination");
  for (const { directory } of sources) {
    const dest = path.join(parent, directory);
    const output = path.join(stage, directory);
    const backup = output + ".backup";
    const exists = await checkExisting(dest);
    if (exists) await fs.rename(dest, backup);
    installed.push({ dest, output, backup, exists });
    await fs.rename(output, dest);
  }
  await fs.rename(relayOutput, relayDest);
} catch (error) {
  preserve = true;
  for (const { dest, output, backup, exists } of installed.reverse()) {
    await fs.rename(dest, output).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
    if (exists) await fs.rename(backup, dest);
  }
  preserve = false;
  throw error;
} finally {
  if (!preserve) await fs.rm(stage, { recursive: true, force: true });
}
