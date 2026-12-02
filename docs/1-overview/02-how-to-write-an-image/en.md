# How to Write an Image

This is the whole path, from a file on your disk to a stick you can boot from. Six steps. One of them will destroy data if you get it wrong, so read the third one twice.

**Step 1: Get the image.**

Pick a distribution from the catalog: [→ image catalog](/osiso/images/). Download the `.iso` from the vendor's own site, not from a mirror you found in a search result. An ISO is a filesystem container that has to become a bootable disk, and it will be executed by your firmware — treat the source as part of the security boundary.

While you are there, also download the checksum file. Vendors publish a `SHA256SUMS` file next to the image. It is 200 bytes of text and it is the only thing standing between you and a truncated or tampered download.

**Step 2: Check that it is what you think it is.**

Verify the checksum before you write anything:

```sh
shasum -a 256 ubuntu-24.04.1-desktop-amd64.iso
sha256sum -a 256 ubuntu-24.04.1-desktop-amd64.iso
```

Compare the digest against the one in `SHA256SUMS`. On Linux the command is `sha256sum`; on macOS it is `shasum -a 256`. They are the same program with different names. If the digests differ, delete the file and download it again — do not try to write it anyway.

**Watch out**: on Windows, `certutil -hashfile ubuntu-24.04.1-desktop-amd64.iso SHA256` gives the same digest.

**Step 3: Choose the target device. This is the dangerous step.**

Writing an image overwrites the *entire* target device. Every byte, every partition, every file on it. There is no undo, no recycle bin, no "are you sure". If you point the writer at your internal drive instead of the USB stick, your operating system is gone in about 30 seconds.

**Takeaway**: identify the device by SIZE and MODEL, never by name. Device names get reassigned between reboots and between machines. `/dev/sdb` on the laptop you are reading this on may be `/dev/sda` on the laptop next to you.

On macOS:

```sh
diskutil list
```

You are looking for a line like `4:   disk4` with a size of 8.0 GB or more and a USB-ish name in the `PROTOCOL` or `DEVICE` column. The internal disk usually shows as `disk0`. Read the whole output; do not guess from the tail.

On Linux:

```sh
lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS
```

The `TRAN` column is your friend: `usb` for a USB stick, `nvme` or `sata` for an internal drive. `MOUNTPOINTS` shows what is currently mounted. A drive with `/` or `/home` mounted under it is your system disk — that is the one you must not touch. It should also be unmounted before you write.

On Windows, open *Disk Management* (`diskmgmt.msc`). Every disk appears at the bottom of the window with its size in GB. Right-click each partition row to see the model name, and match it against the USB stick's printed label.

**Watch out**: a multi-card reader looks like several small disks. A 32 GB card in a reader may enumerate as `/dev/sdb` while a second card in the same reader becomes `/dev/sdc`. Insert only the one device you intend to write.

**Step 4: Write it.**

Unmount every partition on the target first, then run the writer. The specifics, and the exact differences between `dd`, `balenaEtcher`, `Rufus` and the built-in utilities, are covered here: [→ the tools](../../2-write-an-image/02-the-tools/en.md).

The shape of the command is always the same: source image, target device, and nothing else in the argument list. `dd` on Linux looks like this:

```sh
sudo umount /dev/sdb1
sudo dd if=ubuntu-24.04.1-desktop-amd64.iso of=/dev/sdb bs=4M status=progress conv=fsync
```

**Step 5: Verify what you wrote.**

Compare the digest of the *device*, not the file. The file was already verified in step 2; now you are checking that the bytes landed correctly:

```sh
sudo dd if=/dev/sdb bs=4M count=1 | sha256sum
```

Simpler and more reliable: re-read the whole device and compare against the file's digest, or just re-read the first 1 MB and compare with the first 1 MB of the source. The important thing is that the read-back size matches the image size. A write that silently stopped at 80 % is more common than you would like, and it produces a stick that boots into a broken environment.

**Step 6: Boot from it.**

Plug the stick into the target machine and enter the boot menu. The key is usually F12 on Dell and Lenovo, F9 on HP, Esc on some ASUS and Gigabyte boards, F11 on some Samsung machines, or hold `opt` on macOS. Alternatively, on UEFI systems, most firmware lets you pick a one-time boot device from the F12 menu, which is safer than changing the boot order permanently.

If the machine boots its internal drive anyway, the boot order still points at the hard disk. See [→ boot from USB](../../3-install-a-system/01-boot-from-usb/en.md) for the details, including what to do when the firmware does not offer a USB option at all (which usually means the stick was written in a way the firmware does not like, or it is a pre-UEFI-era machine).

**The rule that destroys data.**

**Takeaway**: writing an image overwrites the entire target device. A wrong disk selection erases whatever was on it, immediately and completely. Before you type the target device name, re-read the `lsblk` or `diskutil list` output and say the size out loud. If the size you are about to type does not match the size of the USB stick in your hand, stop.

And the same rule applies to "safely eject". **Watch out**: ejecting the stick is not the same as the write being finished. On macOS the OS may let you eject as soon as the writer closes its file handle, while the OS-level caches still hold unflushed blocks. On Linux, `sync` flushes them:

```sh
sudo sync
```

Wait for the tool itself to report completion and for `sync` to return before you pull the stick out. On USB sticks an interrupted final flush means a corrupt tail — a stick that appears to work but fails when it reaches the end of the image.

**Watch out**: writing the same stick twice is fine and idempotent. Writing a *different* image to the same stick is fine too, since the write covers everything. The only irreversible mistake is pointing at the wrong device.

| Step | Action | Tool or command | Irreversible? |
|---|---|---|---|
| 1 | Download image and checksum | Vendor site, catalog | No |
| 2 | Verify checksum | `shasum -a 256` / `sha256sum` / `certutil -hashfile` | No |
| 3 | Identify target device | `diskutil list`, `lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS`, Disk Management | Yes, if wrong |
| 4 | Write image to device | `dd`, Etcher, Rufus, Ventoy | Yes, always |
| 5 | Read back and compare | `dd if=/dev/sdb \| sha256sum` | No |
| 6 | Boot from the stick | F12 / F9 / Esc / `opt` | No |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
