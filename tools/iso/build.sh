#!/usr/bin/env bash
# FreeStation OS: baut ein startfähiges Abbild (.iso, BIOS und UEFI), das direkt FreeStation im Vollbild startet.
# Aufruf (in einem Debian-bookworm-Container mit --privileged): bash tools/iso/build.sh <ordner-mit-freestation.deb> <ausgabe-ordner>
set -euo pipefail
SRC="$(cd "$1" && pwd)"; OUT="$(mkdir -p "$2" && cd "$2" && pwd)"; HERE="$(cd "$(dirname "$0")" && pwd)"
DEB="$(ls "$SRC"/*.deb | head -1)"; [ -f "$DEB" ] || { echo "keine .deb in $SRC"; exit 1; }
VERSION="$(node -p "require('$HERE/../../package.json').version" 2>/dev/null || echo dev)"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends live-build debootstrap squashfs-tools xorriso mtools dosfstools syslinux syslinux-utils isolinux \
  grub-pc-bin grub-efi-amd64-bin grub-common ca-certificates debian-archive-keyring gnupg cpio rsync nodejs

WORK="$(mktemp -d)"; cd "$WORK"
lb config noauto \
  --distribution bookworm --architectures amd64 --binary-images iso-hybrid \
  --bootloaders "syslinux,grub-efi" \
  --archive-areas "main contrib non-free non-free-firmware" \
  --apt-recommends false --debian-installer none --memtest none --apt-indices false \
  --iso-application "FreeStation OS" --iso-volume "FreeStationOS" --iso-publisher "FreeStation" \
  --bootappend-live "boot=live components quiet splash username=freestation hostname=freestation" \
  --chroot-squashfs-compression-type xz --security true --updates true

mkdir -p config/package-lists config/packages.chroot config/includes.chroot/etc/skel config/includes.chroot/etc/systemd/system/getty@tty1.service.d
cp "$DEB" config/packages.chroot/freestation.deb
cp "$HERE/packages.list" config/package-lists/freestation.list.chroot
cp "$HERE/bash_profile" config/includes.chroot/etc/skel/.bash_profile
cp "$HERE/xinitrc" config/includes.chroot/etc/skel/.xinitrc
cp "$HERE/autologin.conf" config/includes.chroot/etc/systemd/system/getty@tty1.service.d/autologin.conf

lb build 2>&1 | tail -n 200
ISO="$(ls -1 *.iso | head -1)"; [ -f "$ISO" ] || { echo "ISO fehlt"; ls -la; exit 1; }
NAME="FreeStation-OS-$VERSION-amd64.iso"; mv "$ISO" "$OUT/$NAME"
ls -la "$OUT"; SIZE=$(stat -c %s "$OUT/$NAME"); echo "ISO-Größe: $SIZE Bytes"
[ "$SIZE" -lt 2000000000 ] || { echo "ISO ist größer als 2 GB (GitHub-Grenze)"; exit 1; }
