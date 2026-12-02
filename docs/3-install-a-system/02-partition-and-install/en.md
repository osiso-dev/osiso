# Partition and Install

The stick booted. You are in the live environment, looking at a graphical installer. From here to a working system is about twenty minutes, and the only genuinely dangerous part is the one screen where the installer tells you what it is about to do to your disks.

**The generic flow.**

Every mainstream Linux distribution ships a graphical installer that follows the same skeleton. Learn the skeleton once and you can install any of them.

1. *Language and keyboard.* Pick the language for the installer and the keyboard layout for the system. The layout question is separate from the language question: if you type in a non-US layout, set it here or you will spend the rest of the install fighting the keyboard.
2. *Network.* Connect to Wi-Fi or plug in Ethernet. Some installers let you skip this; some demand it, because they fetch updates, translations and the bootloader packages during the install. If you skip it, the system boots with no network and no working package mirror configuration.
3. *Disk setup.* "Erase disk and install" versus "Manual partitioning" — the important choice, discussed below.
4. *User account.* Username, full name, password, and a hostname. The hostname becomes the machine's name on the network; give it something meaningful rather than the default.
5. *The copy.* The installer partitions the disk, copies roughly 3 to 5 GB of files, installs the bootloader, and configures the locale and the init system.

**Watch out**: the disk-setup step usually appears *before* the user account step on Ubuntu and Debian, but on Fedora the order is reversed. Nothing is written to disk until the final confirmation, so a misclick on an earlier screen is recoverable.

**Erase disk, or partition manually?**

"Erase disk and install" wipes the selected disk entirely and lays down a sensible layout: an EFI System Partition, a root filesystem, usually a swap file, and optionally a separate `/home`. It is fast, it is correct for the overwhelming majority of cases, and it takes about a minute.

Manual partitioning gives you control over partition sizes, filesystems, mount points and the boot layout. It is what you want for a dual-boot install, for a machine with an unusual disk layout, or for a deliberate separation of `/` and `/home`.

**Judgment**: manual partitioning is a power tool. If you are installing Linux onto a machine that currently runs Windows, "erase disk and install" is wrong — it will destroy Windows, and you will not get an undo. Use manual partitioning and install Linux alongside. If the machine is a fresh one with no data, "erase disk and install" is the right answer and there is no reason to overthink it.

**The layout, concretely.**

Here is what a sane install looks like on a UEFI machine with a 512 GB SSD.

| Partition | Size | Filesystem | Mount point | Purpose |
|---|---|---|---|---|
| EFI System Partition | 512 MB | FAT32 | `/boot/efi` | The bootloader: GRUB, shim, the kernel images |
| root `/` | 100–200 GB | ext4 or btrfs | `/` | The operating system |
| swap | equal to RAM, or none | (swap file) | — | Overflow for RAM; hibernation |
| `/home` | remaining space | ext4 or btrfs | `/home` | Your files, kept across reinstalls |

The EFI System Partition is the one everybody gets wrong. It is FAT32 — because the UEFI specification says the firmware can only read FAT — 512 MB is plenty, and it must be mounted at `/boot/efi`. Do not format it as ext4. Do not make it larger than you need; the classic failure is a 32 MB ESP that runs out of room when the kernel updates add new EFI binaries.

The root filesystem holds the OS and everything that is not your personal data: `/usr`, `/etc`, `/var`, `/bin`, the package cache. On an SSD, ext4 with default options is fine. btrfs gives you snapshots and checksums and is worth choosing if you want to roll back a bad update, but it is not the default choice to make blindly.

**Swap: the 2020s answer.**

Swap used to be a partition you had to create, sized to match your RAM, because systems genuinely needed it and because hibernation wrote the whole of RAM to disk. Both of those constraints are gone or nearly gone.

If you have 8 GB of RAM and you want to close your laptop lid without losing your session, you need swap equal to or larger than RAM, and it must be a partition, not a file, because `hibernate` writes to a partition and the firmware reads it directly.

If you are not hibernating, and the machine has 16 GB of RAM or more, a swap *file* is fine. The kernel's default on Debian, Ubuntu and Fedora is now a swap file sized to a fraction of RAM, and it is created automatically. You do not need to make a swap partition.

**Judgment**: on any machine with 16 GB of RAM that you do not hibernate, create no swap partition at all and let the installer make a swap file. On an 8 GB machine, or any machine you hibernate, make a swap partition of at least the size of RAM. Chasing the old advice of "swap = 2× RAM" is cargo cult; it was a workaround for a 1990s memory problem, not a requirement.

**UEFI and legacy: the partition table must match.**

This is the single most common way to produce an unbootable install.

If the machine booted in UEFI mode, the target disk needs a **GPT** partition table and an EFI System Partition. If it booted in legacy BIOS mode, the disk needs an **msdos/MBR** partition table and a partition flagged as bootable.

The installer usually gets this right by itself, because it detects the mode the live system booted in. It is wrong only when you forced the wrong mode, or when you are repartitioning a disk by hand.

**Watch out**: a disk with an MBR partition table and no ESP cannot boot in UEFI mode, no matter how correct the rest of the layout is. The symptom is that the installer finishes, the machine reboots, and it drops straight back into the USB stick's live environment or into the firmware's boot menu.

**Read the summary screen.**

Before anything is written, the installer shows a summary of exactly what it is about to do. It lists the disks, the partitions it will create or remove, the mount points, the filesystems, and the bootloader location.

**Judgment**: read it. Every word. It is the last moment before data loss, and the summary is the only place the installer tells you the truth about what it will erase. If the disk list contains a drive you did not expect — a second internal SSD, a mounted NAS, a data disk with your work on it — stop. Go back. In the installer, unmount it first, or choose manual partitioning and do not touch it.

The screen usually looks roughly like this:

```text
The following partitions will be created on /dev/nvme0n1 (512.1 GB):
  nvme0n1p1   512 MB    fat32   EFI System Partition   /boot/efi
  nvme0n1p2   200.0 GB  ext4    root filesystem         /
  nvme0n1p3   280.0 GB  ext4    data                   /home

The following partitions on /dev/sda (931.5 GB) will be deleted:
  sda1        500.0 GB  ntfs
  sda2        431.5 GB  ntfs
```

**Watch out**: the "will be deleted" list is the one that matters. It tells you how many partitions and how big, but not what is on them. The installer does not check whether `sda1` holds your photographs.

**Dual boot: the delicate case.**

Installing Linux alongside Windows is entirely doable, and it is the reason manual partitioning exists.

The rule of thumb about shrinking partitions: **shrinking from Windows is easier; shrinking from Linux is possible but delicate.**

Windows has a built-in disk manager that can shrink a partition, and doing it there is the well-trodden path. Shrink by less than you need, then use the free space to create a second partition, format it as NTFS, and let the Windows installer put it there. The Linux installer can then use that unallocated-or-empty space.

Doing it from Linux is harder. Linux tools cannot shrink an NTFS partition that Windows has open in a hibernated state, and the operation itself — moving a partition's start address — is not natively supported by the standard partitioners. You can do it with `ntfsresize` on an unmounted, unmounted-and-checked NTFS volume, but you are operating on your Windows installation's file system without a safety net.

**Watch out**: never resize a partition that Windows is hibernated into. If Windows was put to sleep rather than shut down, its hibernation file still describes the old layout, and Windows may restore into a mangled state or refuse to boot. Fully shut Windows down — Shift + Shut down, not the sleep button — before touching its partition from Linux.

And the order matters. Shrink Windows first, in Windows, before you boot the Linux installer. Doing it the other way round means running the Linux installer against a partition Windows is still using.

**The BSDs are a different animal.**

OpenBSD and FreeBSD do not ship a graphical installer, and their partitioners are manual by default.

OpenBSD's installer is the `install` script, run as root from the live environment. It offers a numbered menu of sub-installers, of which the relevant ones are `disk` (partition the disk), `bsdinstall` or `install` (install the base system), `hostname` and `network`. Partitioning is done with `diskpart` — an interactive partition editor that reads the disk's existing label and asks for the new one.

FreeBSD's installer is `bsdinstall`. Its default mode is a curses text menu, and it has a scripted mode (`bsdinstall script`) for unattended installs. Partitioning is done with `gpart` and the `gpart` scheme syntax — `gpart add -t freebsd-boot -s 512M -a 1m ada0`, for instance — rather than through a graphical editor.

**Judgment**: the BSD installers are less polished than the Linux ones and ask more of you, but they are also more predictable. Nothing is auto-detected for you: you choose the disk, you lay out the partitions, you select the file sets. The upgrade path is a separate command entirely — on OpenBSD it is `sysupgrade`, on FreeBSD it is `freebsd-update upgrade` followed by a reboot — and it never repartitions or reinstalls the base system. A fresh install and an upgrade are different operations with different commands.

**The first ten minutes after the install.**

Reboot, remove the USB stick, and let the machine boot from its internal disk. Log in with the account you created.

Then, in order: confirm the system booted in the mode you expected (`ls /sys/firmware/efi`); run the package update — `apt update && apt upgrade -y` on Debian and Ubuntu, `dnf update -y` on Fedora; install the proprietary or restricted packages you need (the NVIDIA driver, the codec set, the firmware blobs); and check that the disk is not running on a fallback path, because a live environment happily hides an absent driver. On Debian, `lspci -k | grep -A 3 VGA` tells you which kernel module is actually driving your graphics.

**Takeaway**: the install is over when the machine boots from its own disk, not from the stick, and the network works. Everything after that is housekeeping.

If you want the layout theory first — what a partition table is and why the firmware reads one — go back to [→ what is a system image](../../1-overview/01-what-is-a-system-image/en.md). And if the machine refused to boot the stick in the first place, [→ boot from USB](../../3-install-a-system/01-boot-from-usb/en.md) is where that starts.

| Step | Typical duration | Reversible? |
|---|---|---|
| Language, keyboard, network | 2–3 min | Yes, before the copy starts |
| Disk setup choice | 1 min | Yes, before the copy starts |
| User account | 1 min | Yes, before the copy starts |
| Reading the summary screen | 1 min | — The last safe moment |
| The copy itself | 10–25 min | No |
| First boot and updates | 5–10 min | No |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
