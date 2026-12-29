---
title: Installation
description: Choose the correct HM Launch package and install it on Windows or Linux.
sidebar:
  order: 2
---

Open [HM Launch](/launch/) and use the arrow next to **Download** to choose your operating system and processor. The main button uses the information your browser supplies. If you are unsure, check your system before downloading.

| Architecture | Most common names |
| --- | --- |
| x64 | Intel or AMD 64-bit, x86_64, amd64 |
| ARM64 | ARM 64-bit, aarch64 |

macOS and Flathub releases are planned. Use the [official GitHub releases](https://github.com/HMLabs-Gaming/hm-launch/releases) to find earlier versions and matching checksums.

## Windows

1. Open **Settings → System → About** and check **System type**. Use **x64** for an x64-based processor or **ARM64** for an ARM-based processor.
2. Choose **Windows** and download the corresponding **Setup** file. The installer ends in `-setup.exe`.
3. [Verify the installer](/launch/docs/smartscreen/) before opening it. Windows may show a SmartScreen warning because the installer lacks an Authenticode signature.
4. Follow the setup wizard and open **HM Launch** from the Start menu.

## Linux

Run `uname -m` in a terminal to identify your architecture. Choose **Linux** and select the package for your system. Check the file against the matching release's `SHA256SUMS.txt` with `sha256sum` before installing it.

### AppImage

Use the AppImage if you want to run the launcher from a file. In your file manager, open its properties and allow execution. Alternatively, open a terminal in the download folder and replace the example filename with the exact name you downloaded.

```bash
chmod +x ./hm-launch-0.25.1-hm.3-linux-x64.AppImage
./hm-launch-0.25.1-hm.3-linux-x64.AppImage
```

### DEB and RPM

On Debian or Ubuntu, use the DEB package. On Fedora, use the RPM package. Open the file with your distribution's package manager or install it from the download folder. Substitute your actual filename.

```bash
# Debian or Ubuntu
sudo apt install ./hm-launch-0.25.1-hm.3-linux-x64.deb

# Fedora
sudo dnf install ./hm-launch-0.25.1-hm.3-linux-x64.rpm
```

Open HM Launch from your applications menu. Continue with [your first instance](/launch/docs/instances/).
