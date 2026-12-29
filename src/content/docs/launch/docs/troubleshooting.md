---
title: Updates and troubleshooting
description: Resolve common HM Launch installation, account and instance problems.
sidebar:
  order: 8
---

## Update HM Launch

On Windows, HM Launch checks GitHub for updates and verifies them with Tauri’s update signature. Save your game and close running instances before applying an update.

On Linux, download the matching package from [GitHub Releases](https://github.com/HMLabs-Gaming/hm-launch/releases). Check its checksum and follow the [installation guide](/launch/docs/installation/) for your package type. If you use an AppImage, replace the old file and allow execution on the new one.

## The installer does not start

On Windows, see [Windows SmartScreen](/launch/docs/smartscreen/) to check the file and publisher. On Linux, compare the architecture shown by `uname -m` with the package name. For an AppImage, confirm the file has execute permission.

## Sign-in does not finish

Check that your browser is using the Microsoft account that owns Minecraft Java Edition. Complete the browser sign-in and return to HM Launch. Keep the launcher open during the process. If the login expires, start a new sign-in from **Playing as**.

## An instance fails to launch

1. Check the Minecraft version, loader and required dependencies against the modpack or mod page.
2. If the problem started after a change, test the previous configuration on a duplicate. Keep a backup of your worlds.
3. Review the instance log for the first error. Check Java and memory settings against the pack’s requirements.

## Get help

Include your operating system, architecture, HM Launch version, Minecraft version, loader and steps to reproduce the issue. Remove account details, access tokens and private paths from logs before sharing them.

[HMLabs support](/open-source/support/) · [Contact](/contact/) · [Report a security issue privately](/open-source/security/)
