export const repository = "https://github.com/HMLabs-Gaming/hm-launch";
export const latestRelease = `${repository}/releases/latest`;
export const architectures = ["x64", "arm64"] as const;
export const formats = {
  Windows: { Setup: "setup.exe" },
  Linux: { AppImage: "AppImage", DEB: "deb", RPM: "rpm" },
};

export type LaunchDownload = { href: string; version: string; size: string };

export async function getLaunchDownloads() {
  const downloads = new Map<string, LaunchDownload>();
  try {
    const response = await fetch("https://api.github.com/repos/HMLabs-Gaming/hm-launch/releases/latest", {
      signal: AbortSignal.timeout(5000),
    }).catch(() => undefined);
    const release = response?.ok ? await response.json() : await getPublicRelease();
    if (!release) return downloads;
    const tag = release.tag_name;
    if (typeof tag !== "string" || !/^v\d+\.\d+\.\d+-hm\.\d+$/.test(tag) ||
        !Array.isArray(release.assets) || release.draft || release.prerelease) return downloads;

    const checks: Promise<void>[] = [];
    for (const [platform, packages] of Object.entries(formats)) {
      for (const arch of architectures) {
        for (const [format, suffix] of Object.entries(packages)) {
          const separator = platform === "Windows" ? "-" : ".";
          const name = `hm-launch-${tag.slice(1)}-${platform.toLowerCase()}-${arch}${separator}${suffix}`;
          const url = `${repository}/releases/download/${tag}/${name}`;
          const asset = release.assets.find((asset: { name: string; browser_download_url: string; state: string }) =>
            asset?.name === name && asset.browser_download_url === url && asset.state === "uploaded"
          );
          if (release.checkFiles) {
            checks.push(checkDownload(url, tag, [platform, arch, format].join("-"), downloads));
          }
          if (asset) {
            const size = Number.isSafeInteger(asset.size) && asset.size > 0
              ? `${(asset.size / 1_000_000).toFixed(1)} MB`
              : "";
            downloads.set(`${platform}-${arch}-${format}`, { href: url, version: tag, size });
          }
        }
      }
    }
    await Promise.allSettled(checks);
  } catch {
    // The download picker still links to the latest release when GitHub is unavailable.
  }
  return downloads;
}

async function getPublicRelease() {
  const response = await fetch(latestRelease, { redirect: "manual", signal: AbortSignal.timeout(5000) });
  const location = response.headers.get("location");
  const prefix = repository + "/releases/tag/";
  if (!location?.startsWith(prefix)) return;
  return { tag_name: location.slice(prefix.length), assets: [], checkFiles: true };
}

async function checkDownload(url: string, version: string, key: string, downloads: Map<string, LaunchDownload>) {
  const file = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10000) });
  if (!file.ok) return;
  const bytes = Number(file.headers.get("content-length"));
  const size = bytes > 0 ? (bytes / 1_000_000).toFixed(1) + " MB" : "";
  downloads.set(key, { href: url, version, size });
}
