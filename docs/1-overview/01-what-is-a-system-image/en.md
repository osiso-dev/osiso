# What Is a System Image?

You downloaded a file called `ubuntu-24.04.1-desktop-amd64.iso`. It is 5.9 GB. Now what? The honest answer: that file is not a bootable disk. It is a *container* that holds a bootable disk. You have to unpack that container onto a USB stick, and the act of unpacking it is called *writing an image*.

This page explains what is actually inside the file, and why dragging it onto a USB stick with a file manager gives you a stick that does nothing when you plug it in.

**The file is a filesystem, not a disk.**

A `.iso` file is, most of the time, a single filesystem image in the ISO 9660 format — the same format optical discs used, inherited by CD-ROM and DVD. ISO 9660 has a fixed directory structure and a fixed block size, which is why every CD-ROM drive could read every CD-ROM. Modern desktop images often add a UDF filesystem layer on top, so that a DVD player can show a menu and Windows can show a slightly less ugly file listing.

But ISO 9660 is not how a computer boots. Here is the part that trips people up.

When you power on a machine, the firmware — UEFI on anything made in the last fifteen years, BIOS on older hardware — does not open a filesystem at all. It reads a *boot sector* from a specific device: either the 512-byte MBR partition table, or the GPT header plus its protective MBR. From there it finds a partition, finds an EFI System Partition or a boot partition, finds a bootloader inside it, and hands control over.

**Judgment**: the firmware reads a disk layout, not a filesystem. ISO 9660 is a filesystem. A USB stick formatted as exFAT is a filesystem with a partition table, but the partition table points at a data partition, and that partition contains `ubuntu.iso` as a *file*, not a boot sector. There is nothing for the firmware to execute. The stick will appear in the file manager and, if you are lucky, a manual bootloader might even be installed by accident. Usually you just get a blinking cursor or a "no bootable device" screen.

**What the image really contains.**

A system image is a *snapshot of an entire disk*, not a folder of files. It contains:

- A partition table (MBR or GPT).
- One or more partitions. Usually an EFI System Partition with the bootloader, plus a partition with the actual operating system.
- A bootloader — GRUB on most Linux distributions, or the shim + GRUB chain that satisfies Secure Boot.
- A filesystem on each partition holding the OS: usually ext4 for Linux.
- Sometimes a second copy of the ISO's contents, so the stick can boot both as a live system and as an installer.

That last point is where "hybrid" comes from, and it is worth understanding because it explains why the same file behaves differently depending on how you write it. Some images are *hybrid*: they carry an ISO 9660 filesystem *and* an MBR/GPT partition table, so they can be burned to a DVD and still be booted from a USB stick. Others are *pure ISO*: they are just a filesystem with no disk structure at all, and the writer tool has to synthesize the partition table for you. The details matter when the stick refuses to boot, and there is a whole page on that: [→ ISO and hybrid images](../../2-write-an-image/01-iso-and-hybrid/en.md).

**Sizes, and what you need.**

A modern desktop image runs 2 to 7 GB. Ubuntu Server is smaller, roughly 2 to 3 GB. Arch and Debian netinst are around 1 to 2 GB. Add headroom: your USB stick should be at least 8 GB for a desktop image, and 16 GB is a more comfortable choice.

**Watch out**: size is not the only constraint. A 4 GB stick physically cannot hold a 5.9 GB image, and some cheap 8 GB sticks are formatted with a 4 GB partition table layout that limits them further. Check the actual capacity before you start.

**Two operations that people confuse.**

*Writing an image* is the act of putting the contents of the `.iso` file onto a USB stick, bit for bit, so the stick becomes a bootable disk. It destroys whatever was on the stick.

*Installing a system* is what happens after you boot from that stick: the installer copies the operating system onto your internal disk, repartitions it, and sets up a bootloader for it. That is a separate operation performed by a separate program, and it is the one that touches your internal drive.

The next page walks the whole path from file to bootable stick, step by step: [→ How to write an image](../../1-overview/02-how-to-write-an-image/en.md).

**Three things you need.**

**Takeaway**: before anything else, line up these three. Nothing else matters until all three are true.

- The image file itself, verified against its published checksum.
- A USB stick large enough to hold it — 8 GB minimum for a desktop image.
- A way to write it: a command-line tool, a GUI tool, or a built-in utility. See [→ the tools](../../2-write-an-image/02-the-tools/en.md).

Pick your distribution from the catalog first: [→ image catalog](/osiso/images/).

| Thing | What it is | Typical size | What breaks if you skip it |
|---|---|---|---|
| Image file | ISO 9660 (+ often UDF) filesystem snapshot of a disk | 1–7 GB | Nothing to write |
| Checksum | SHA-256 published by the vendor | 32 bytes of text | A corrupt or tampered image |
| USB stick | The write target, becomes a bootable disk | 8–16 GB | No bootable device |
| Writer | The tool that copies the image to the stick | — | Still no bootable device |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
