# ISO and Hybrid Images

Copying `ubuntu.iso` onto a USB stick with a file manager gives you a stick the firmware cannot boot. The file sits there as a 5.9 GB blob inside a data partition. Nothing was lost, but nothing was set up either. Understanding *why* requires three layers, from the outside in.

**Layer 1: ISO 9660, a read-only CD-ROM filesystem.**

ISO 9660 was standardized in 1988 as the filesystem for optical discs. It is deliberately dull: fixed 2048-byte logical blocks, a static directory hierarchy, uppercase-only 8.3 filenames, and no write support at all. That dullness was the point — every CD-ROM drive in the world could read every CD-ROM. Modern desktop images usually add a UDF layer on top so a DVD player can render a menu and Windows can show a nicer listing, but the ISO 9660 skeleton is still underneath.

**Layer 2: El Torito, the CD boot specification.**

El Torito (1995) defines how a bootable CD-ROM is put together: the image gets a reserved area at the very end of the file, holding a boot catalog and one or more *boot images*. When a CD-ROM drive sees that structure, it loads the boot image and runs it. El Torito only knows about CDs. It has nothing to say about partition tables, USB mass storage, or UEFI.

**Layer 3: the hybrid layout.**

A *hybrid* image is an ISO 9660 filesystem that also carries a disk structure: an MBR or GPT partition table at the start, an EFI System Partition, and a bootloader. The bootloader is either appended to the end of the ISO or embedded in an embedded-EFI partition. The result is one file that boots two ways: burned to a DVD it is an ordinary El Torito disc, and written raw to a USB stick it is an ordinary bootable disk.

**Judgment**: hybrid is the format you want. It is what every major distribution ships now, and it is what makes the same file work on a 2009 laptop with legacy BIOS and a 2024 desktop with Secure Boot.

**What the firmware actually reads.**

For a UEFI machine the sequence is short. The firmware reads the MBR at LBA 0. The protective MBR points at the GPT header, which lists partitions. The firmware looks for the EFI System Partition — a FAT32 partition, typically 512 MB to 2 GB — and reads the file `\EFI\BOOT\BOOTX64.EFI` inside it. That file is the fallback bootloader; the name and the location are fixed by the UEFI specification, not by the distribution.

For a legacy BIOS machine the sequence is different. The BIOS reads the 512-byte MBR at LBA 0 and executes the boot code in it, which chains-load the boot loader of the first partition. El Torito plays no part here. If the image has no MBR boot code, a legacy BIOS machine will simply say there is no bootable device.

**Watch out**: "the image boots on my laptop" tells you almost nothing unless you know which firmware you booted it with. Check once, and remember: on Linux, `ls /sys/firmware/efi` — if that directory exists, you booted UEFI; if it does not, you booted legacy BIOS.

**Rock Ridge and Joliet.**

Plain ISO 9660 is too primitive for a modern operating system: no long filenames, no POSIX permissions, no symbolic links, no device nodes. Two extension schemes patch this.

*Rock Ridge* (1994) adds Unix-style metadata to the ISO 9660 structures: long names up to 255 characters, a POSIX mode with permission bits, ownership, and device numbers. Linux and BSD mount ISO 9660 with Rock Ridge enabled by default.

*Joliet* (Microsoft's extension, same era) stores long filenames and UTF-16 names in a parallel directory tree. Windows and macOS prefer Joliet.

**Takeaway**: this is why mounting the same image looks different on different systems. On Linux, `mount -o loop image.iso /mnt/iso` gives you long names, symlinks, and `0755` permissions, because Rock Ridge is used. On macOS, `hdiutil attach image.iso` mounts a Joliet tree, and you get long names but no Unix permissions — the disk image is mounted through the legacy HFS layer, which has no place to put a mode bit. The files are the same. The filesystem underneath is the same. Only the metadata source differs.

**What a non-hybrid image means for you.**

A pure ISO has no partition table, no EFI System Partition, and no boot code in the MBR. You can still boot it — the writer tool synthesizes the missing layers. Rufus and balenaEtcher both add the boot sectors themselves: Rufus offers a "Create bootable disk" mode that writes a bootloader for images that lack one, and Etcher relies on the bundled UEFI shell and boot files. A plain `cp` cannot, because `cp` writes bytes and knows nothing about boot sectors.

**Watch out**: the difference shows up in exactly one place — the tool's ability to boot an ISO that was not built as hybrid. If your image is non-hybrid, use Rufus or Etcher, not `dd`.

**The one-line summary.**

*ISO 9660* is the filesystem. *El Torito* is the CD boot rule. *Hybrid* adds a disk structure — partition table, EFI System Partition, boot code — so the same file boots as a disc and as a stick. If you want the details on which tool handles which case, see [→ the tools](../../2-write-an-image/02-the-tools/en.md). If you want to know what to press when the stick refuses to boot, read [→ when it does not boot](../../2-write-an-image/03-when-it-does-not-boot/en.md).

Start with the image itself: [→ image catalog](/osiso/images/). And for the background on what an image is, go back to [→ what is a system image](../../1-overview/01-what-is-a-system-image/en.md).

| Layer | Year | What it adds | Who needs it |
|---|---|---|---|
| ISO 9660 | 1988 | Read-only filesystem, 2048-byte blocks | Everything |
| UDF | 1996 | Second filesystem, DVD menu, long names | DVD playback |
| El Torito | 1995 | Boot catalog and boot image at the end of the file | CD-ROM booting |
| Rock Ridge | 1994 | Long names, POSIX permissions, symlinks | Linux, BSD |
| Joliet | 1995 | Long names, UTF-16, parallel tree | Windows, macOS |
| Hybrid | — | MBR/GPT, EFI System Partition, boot code | USB booting, UEFI |
| EFI System Partition | — | FAT32, 512 MB–2 GB, holds `\EFI\BOOT\BOOTX64.EFI` | UEFI firmware |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
