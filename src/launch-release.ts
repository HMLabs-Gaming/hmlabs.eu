export const repository = "https://github.com/HMLabs-Gaming/hm-launch";
export const latestRelease = `${repository}/releases/latest`;

export async function getWindowsDownload() {
  try {
    const response = await fetch(`${latestRelease}/download/latest.json`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return latestRelease;

    const metadata = await response.json();
    const windows = metadata?.platforms?.["windows-x86_64"];
    if (typeof windows?.url !== "string" || !windows.signature?.trim()) return latestRelease;

    const prefix = `${repository}/releases/download/v`;
    if (!windows.url.startsWith(prefix)) return latestRelease;
    const match = /^([0-9]+\.[0-9]+\.[0-9]+-hm\.[0-9]+)\/hm-launch-\1-windows-x64-setup\.exe$/.exec(
      windows.url.slice(prefix.length),
    );
    if (match) return windows.url;
  } catch {
    // Keep the static page usable when GitHub is unavailable during the build.
  }
  return latestRelease;
}
