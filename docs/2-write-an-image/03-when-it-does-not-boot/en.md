# When It Does Not Boot

You wrote the image, you put the stick in the machine, you rebooted, and the machine did something other than boot it. This page is ordered by how often each cause is the actual answer. Work through it in order; do not skip ahead.

**1. The stick booted the wrong thing.**

This is the most common case by a wide margin, and it is not a fault in the image. Your machine has an internal disk with its own bootloader, and the firmware booted that instead. The stick is fine. The disk order is wrong.

The fix is to interrupt the boot and pick the USB device explicitly. The key differs by vendor:

| Vendor | One-time boot menu key |
|---|---|
| ASUS, Acer, Dell, HP, Lenovo | F12 |
| MSI, Gigabyte, ASUS (some) | F11 |
| Toshiba, Samsung, various | Esc |
| Apple | Option (⌥) |

**Watch out**: on a UEFI machine the one-time menu often lists the USB stick by its *model name*, not by "USB". Look for the brand and size of your stick in the list. On macOS, hold Option (⌥) and the stick appears as a separate volume in the boot picker.

If the stick does not appear in the menu at all, it is not a boot-order problem. Move on to the next cause.

**2. Legacy BIOS versus UEFI.**

An image built only with an EFI bootloader will not boot on a legacy BIOS machine. The firmware never finds the file it wants. The symptom is a screen that says "no bootable device", or a black screen with a cursor, or nothing at all.

**Takeaway**: check which firmware you are on before you blame the image. On Linux, `ls /sys/firmware/efi`. If that directory exists, you booted UEFI. If it does not, you booted legacy BIOS.

If the machine is legacy BIOS and the image has no MBR boot code, you need an image that has one. A USB written by Rufus in DD Image mode can be made BIOS-bootable, because Rufus can add the missing boot sectors. `dd` cannot do this — it copies the image and nothing else. See [→ ISO and hybrid images](../../2-write-an-image/01-iso-and-hybrid/en.md) for why.

**3. Secure Boot.**

Secure Boot refuses to run a bootloader that is not signed by a key the firmware trusts. Most distributions ship a signed *shim* — a small signed program that loads the real bootloader — precisely so their official images boot with Secure Boot on. Self-built kernels and custom bootloader builds do not have this, so they will be rejected with a message like "Verification failed" or "Security Violation".

Check whether Secure Boot is on. On Linux, `mokutil --sb-state`. To turn it off on most machines, you have to enter firmware setup (usually Del or F2 at power-on) and find the option.

**Judgment**: turning Secure Boot off is a legitimate fix, not a hack. It is the documented procedure in the Linux Foundation's own instructions. But it is also a real reduction in security, so if you are installing something you trust, prefer a signed image that works with Secure Boot on.

**4. The image was truncated, or the write was interrupted.**

A write that was interrupted — you pulled the stick out, the machine suspended, the USB controller glitched — leaves a partial image on the stick. The symptom is usually a boot that starts and then dies partway through, with a message about a missing file.

Verify by reading the stick back and comparing checksums. On Linux:

```text
sudo dd if=/dev/sdX bs=4M status=progress | sha256sum
```

Compare the result against the checksum published for the image. If they differ, rewrite the stick.

**Watch out**: the checksum on the distribution's website is for the `.iso` *file*, not for the stick. If you wrote the stick correctly, reading it back gives you the same bytes and therefore the same hash. If the hashes differ, the write was bad. See [→ the tools](../../2-write-an-image/02-the-tools/en.md) for how to write it properly, including why `conv=fsync` matters.

**5. The USB port, or a hub.**

Some cheap sticks negotiate poorly and fail on hubs, on front-panel ports, or on ports that are shared with another controller. Try a different port. A direct port on the back of a desktop, or the port on the laptop itself, is the most reliable.

**Takeaway**: if the stick works on one machine and not another, suspect the port before the image. Move the stick, do not rewrite it.

**6. The stick is too small, or the image grew.**

An image that was 3.9 GB last month and is 4.1 GB now will not fit on a stick that used to hold it. And a stick advertised as 8 GB often has a 4 GB partition table limit or a filesystem that stops at 2 GB.

Check the real capacity, not the label:

```text
lsblk -d -o NAME,SIZE,MODEL
```

**7. On macOS, the hardware may simply not be able to run the image.**

An Apple Silicon Mac cannot boot x86_64 Linux images at all. There is no BIOS compatibility layer to make it work. You need an arm64 image — the official Ubuntu images ship both `amd64` and `arm64` builds, and Apple Silicon Macs need the `arm64` one.

Intel Macs are a different problem: they have legacy BIOS firmware, and many of them have very limited EFI support. Some older Intel Mac models will not boot a modern Linux ISO at all without a boot loader that has been compiled for them.

**Judgment**: check the architecture before you debug anything else on a Mac. `uname -m` tells you what the running system is; you need the matching architecture in the image name.

**The diagnostic order.**

Work down this list and stop at the first thing that changes the behaviour:

1. Plug the stick into a different USB port, directly, not through a hub.
2. Open the one-time boot menu and select the stick explicitly by name.
3. Determine whether the machine is UEFI or legacy BIOS.
4. Check whether Secure Boot is on, and whether the image has a signed bootloader.
5. Read the stick back and compare its SHA-256 against the published checksum.
6. Check the stick's real capacity against the image size.

**Takeaway**: most "the stick does not boot" reports are solved at step 2 or step 3. Reach for the checksum only after ruling out the simple ones.

**What to paste into a forum.**

A good question includes these, and nothing else:

```text
Distribution and version:
Image file name and architecture:
Writer used and exact mode (ISO mode, DD mode, dd, Ventoy):
USB stick model and capacity:
Machine model:
Firmware mode (UEFI or legacy BIOS):
Secure Boot on or off:
Exact error message or what you see on screen:
```

**Watch out**: "it doesn't boot" is not a bug report. "Dell XPS 13 9310, UEFI, Secure Boot off, wrote Ubuntu 24.04.1 desktop amd64 with balenaEtcher to a SanDisk 32 GB stick, machine shows 'No bootable device', stick appears in the F12 menu but selecting it does the same" is a bug report, and it is answerable in one round trip.

If you get further along and the machine does boot the stick, the next step is [→ boot from USB](../../3-install-a-system/01-boot-from-usb/en.md). If the image format itself is confusing you, start at [→ what is a system image](../../1-overview/01-what-is-a-system-image/en.md).

| Symptom | Most likely cause | First thing to try |
|---|---|---|
| Boots the internal disk | Boot order | One-time boot menu, select the stick by model name |
| "No bootable device" | Legacy BIOS with a UEFI-only image | Check `ls /sys/firmware/efi`; rewrite with Rufus in DD mode |
| "Security Violation" | Secure Boot rejecting an unsigned bootloader | `mokutil --sb-state`; use a signed image or disable Secure Boot |
| Boots then dies midway | Truncated write | Read the stick back, compare SHA-256 |
| Not listed in the boot menu | Port, hub, or a dead stick | Try a direct port on a different machine |
| "No space left" or write error | Stick too small, or 4 GB limit | `lsblk -d -o NAME,SIZE,MODEL` |
| Nothing on an Apple Silicon Mac | Wrong architecture | Use the `arm64` image, not `amd64` |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
