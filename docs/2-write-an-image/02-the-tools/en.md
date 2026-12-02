# The Tools

Six tools, honestly compared. Three of them are GUIs that do the same job with different amounts of hand-holding; one is a bootloader installer that changes the model entirely; two are command-line primitives that will do exactly what you tell them and nothing more.

**balenaEtcher: the one that just works.**

Cross-platform, one window, no configuration. You pick an image file, you pick a target drive, you press Flash. It validates the image before writing, writes in a single pass, and shows a progress bar and a verification stage afterwards. It refuses to write to what it believes is your system disk — it shows a scary warning with the model and size and asks you to confirm.

**Takeaway**: for a single image on a machine you do not know well, Etcher is the right answer. Its one real weakness is that it will not let you write to a drive it is sure is your system disk, and on some machines it hides USB ports it does not like.

**Rufus: the Windows one that can also fix an image.**

Windows only, small, fast, and it does one thing Etcher does not: it will create a bootloader for an ISO that lacks one. Open Rufus, choose the ISO, and the *Write mode* dropdown offers "ISO Image mode" and "DD Image mode". ISO Image mode writes the image as a UDF filesystem that Windows can read directly after flashing — convenient, but it only boots on UEFI. DD Image mode writes the image byte for byte, like `dd`, which is what you want for a real install.

Rufus also has a non-interactive mode, which matters if you script image preparation:

```text
rufus.exe --in --iso /path/to/ubuntu-24.04.1-desktop-amd64.iso --drive 1
```

**Watch out**: Rufus in ISO Image mode produces a stick that will not boot on a legacy BIOS machine. If you need both, use DD Image mode.

**Ventoy: a different model entirely.**

Ventoy does not write images. You install it once onto a USB stick, and it installs a bootloader that shows a menu of ISO files at boot. After that you copy `.iso` files onto the stick — usually a large exFAT partition — and the menu lists them. One stick, many images.

This is a genuine tradeoff, not a free upgrade. You lose: direct boot of the ISO (Ventoy boots it through its own loader, which occasionally trips Secure Boot or unusual hardware), and a clean "this is a bootable disk" story. You gain: one stick for twelve installers, and you can add or remove images by copying a file.

**Judgment**: if you install systems for a living, or you keep a laptop in your bag with six different ISOs on it, Ventoy is worth the setup. If you are doing this once, it is extra machinery.

**dd: the honest primitive.**

On Linux and macOS, `dd` writes a block device with no opinions. The command:

```text
sudo dd if=image.iso of=/dev/sdX bs=4M status=progress conv=fsync
```

Four parts. `if=image.iso` is the input file. `of=/dev/sdX` is the output device. `bs=4M` is the block size. `status=progress` makes `dd` print a counter instead of sitting silent. `conv=fsync` flushes the buffers to the physical device before the command exits.

**Watch out**: two mistakes account for most of the broken sticks people report.

First, `of=/dev/sdX1` instead of `of=/dev/sdX`. The `1` suffix means "first partition of that disk". You want the whole disk. Writing to the partition destroys the partition, not the partition table, and the machine may then boot the *old* bootloader that was already on the stick — a genuinely confusing failure.

Second, forgetting `conv=fsync`. Without it `dd` exits before the OS has flushed its buffer cache to the USB controller. Pull the stick out at that moment and you get a truncated image that boots halfway and then dies. On macOS the same problem shows up as "resource busy" if the stick is still mounted.

Find the right device name first. On Linux:

```text
lsblk -d -o NAME,SIZE,MODEL
```

On macOS:

```text
diskutil list
```

**diskutil: the macOS native path.**

macOS has its own `dd`, and it is better. The `r` variants bypass the buffer cache and talk to the raw device, which is several times faster:

```text
diskutil unmountDisk /dev/disk2
diskutil dd if=image.iso of=/dev/rdisk2 bs=4m
```

Note the lowercase `m` in `bs=4m` — macOS `dd` wants `m` for megabytes where Linux wants `M`. This is a real difference and `bs=4M` on macOS means 4 blocks of 4 bytes.

`diskutil unmountDisk` first, because the stick is probably mounted and the write will fail with "resource busy" otherwise.

**PowerShell on Windows: the escape hatch.**

Windows has no `dd`, but it has a raw device path. `\\.\PhysicalDriveN` addresses the whole disk; `\\.\PhysicalDriveN` with a partition number addresses one partition:

```text
Get-Disk | Format-Table Number,FriendlyName,Size
$image = Get-Content -Path .\ubuntu-24.04.1-desktop-amd64.iso -AsByteStream -ReadCount 0
$stream = [System.IO.File]::Open("\\.\PhysicalDrive2", [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
$stream.Write($image, 0, $image.Length)
$stream.Close()
```

The PowerShell `dd` alias is a joke — it is `Get-Content`, not a device writer. Do not use it.

**The comparison.**

| Tool | OS | Needs admin | Writes bootloader | Verifies after write | Speed |
|---|---|---|---|---|---|
| balenaEtcher | Windows, macOS, Linux | No on Linux with udisks | Yes, for non-hybrid ISOs | Yes, built-in | Fast |
| Rufus | Windows only | Yes | Yes, DD or ISO mode | Yes, built-in | Fast |
| Ventoy | Windows, macOS, Linux | Yes to install | Once, at install time | No | n/a, nothing written per image |
| `dd` | Linux, macOS | Yes (`sudo`) | No | No | Fast, `bs=4M` |
| `diskutil dd` | macOS only | Yes | No | No | Faster than `dd`, `r` variant |
| PowerShell | Windows only | Yes | No | No | Slow, byte at a time |

**What to actually use.**

GUI if you want it to work and do not care what happens underneath. `dd` or `diskutil dd` if you want to see exactly what is happening and can name your own device. Ventoy if you carry several images and want one stick for all of them.

The next page covers what to do when the stick does not boot: [→ when it does not boot](../../2-write-an-image/03-when-it-does-not-boot/en.md). For the format details behind all of this, see [→ ISO and hybrid images](../../2-write-an-image/01-iso-and-hybrid/en.md). And the overall procedure is in [→ how to write an image](../../1-overview/02-how-to-write-an-image/en.md). Pick your image from [→ image catalog](/osiso/images/).

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
