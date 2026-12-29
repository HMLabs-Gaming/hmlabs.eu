export const repository = "https://github.com/HMLabs-Gaming/hm-launch";
export const latestRelease = `${repository}/releases/latest`;
export const architectures = ["x64", "arm64"] as const;
export const formats = {
  Windows: { Setup: "setup.exe" },
  Linux: { AppImage: "AppImage", DEB: "deb", RPM: "rpm" },
};

export async function getLaunchDownloads() {
  const downloads = new Map<string, string>();
  try {
    const response = await fetch("https://api.github.com/repos/HMLabs-Gaming/hm-launch/releases/latest", {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return downloads;

    const release = await response.json();
    const tag = release.tag_name;
    if (typeof tag !== "string" || !/^v\d+\.\d+\.\d+-hm\.\d+$/.test(tag) ||
        !Array.isArray(release.assets) || release.draft || release.prerelease) return downloads;

    for (const [platform, packages] of Object.entries(formats)) {
      for (const arch of architectures) {
        for (const [format, suffix] of Object.entries(packages)) {
          const separator = platform === "Windows" ? "-" : ".";
          const name = `hm-launch-${tag.slice(1)}-${platform.toLowerCase()}-${arch}${separator}${suffix}`;
          const url = `${repository}/releases/download/${tag}/${name}`;
          if (release.assets.some((asset: { name: string; browser_download_url: string; state: string }) =>
            asset?.name === name && asset.browser_download_url === url && asset.state === "uploaded"
          )) {
            downloads.set(`${platform}-${arch}-${format}`, url);
          }
        }
      }
    }
  } catch {
    // The download picker still links to the latest release when GitHub is unavailable.
  }
  return downloads;
}
