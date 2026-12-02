# Boot from USB

You have a written stick. The machine is in front of you. Now make it boot the stick instead of the disk it shipped with. This is the step that most guides describe in one sentence and most people get wrong in three minutes.

**The one-time boot menu.**

Every modern laptop has a firmware boot menu: hold a key during power-on, and a list of bootable devices appears. You pick the USB stick from that list, the machine boots it, and you are done. This does not change any setting. The next time you power on, it boots the internal disk again, exactly as before.

The key is different for every vendor. Memorise the one that matches your machine and press it repeatedly from the moment you press the power button.

| Vendor | Boot menu key | Enter firmware setup (BIOS/UEFI) |
|---|---|---|
| Dell | F12 | F2 |
| HP | F9 | F10 |
| Lenovo | F12 | F1 or F2 |
| ASUS | F8 | F2 or Del |
| Acer | F12 | F2 or Del |
| MSI | F11 | Del |
| Gigabyte | F12 | Del |
| HP / Compaq | F10 | F10 |
| Toshiba | F12 | F2 |
| IBM | F12 | F1 |
| Apple (Intel) | hold Option | — |

**Watch out**: F10 on HP laptops is the boot menu, but F10 on HP desktops is the setup key. Same brand, opposite action. Press the key five or six times in a row, starting before the screen lights up. A single tap that lands after the POST has finished does nothing at all.

**If you do not know the vendor.** Look at the machine. The logo on the lid is the vendor for a laptop. For a desktop, the front panel or the model sticker on the back is. If it is a used machine with no branding, most likely candidates are Dell, HP, Lenovo or ASUS. Beyond that, there is no guessing method that always works — the only reliable move is to try F12, then F8, then F11, then F9, then Esc, then Del, and watch what happens at power-on.

**Watch out**: Esc and Del are the two most-reached-for keys in firmware and they mean different things on different machines. On many brands, F12 opens the boot menu but Del or F2 opens the setup, where you can set a permanent boot order. Entering setup by accident and then booting the internal disk again is a common way to lose five minutes.

**On macOS**: hold the Option (Alt) key at power-on for an Intel Mac. That opens the boot picker with a list of volumes. Apple Silicon Macs behave completely differently — they have no boot menu key, and they cannot boot x86_64 images at all. See the architecture note below.

**Making the boot order permanent.**

If you want the machine to boot the stick every time without pressing anything, change the boot order in firmware setup. Power on, press the setup key (Del or F2 on most machines, F1 on IBM and some Lenovo), and you land in the UEFI setup utility. Find the boot configuration section. Its name varies — `Boot`, `Boot Option #1`, `Boot Override`, `Startup` — but the shape is the same: a list of devices with a priority order.

Move the USB entry above the internal drive. Save and exit. Most firmware utilities use F10 for "Save and Exit", and some use Esc to discard changes.

**Judgment**: the boot menu key is the right tool for a one-shot install. The permanent boot order is the right tool for a machine you will reinstall often, or a stick that keeps falling to second place because an internal NVMe drive enumerates first. On modern machines, the internal NVMe drive almost always wins the race by enumeration order, and the one-time boot menu is the only reliable way around it.

**What success looks like.**

When the stick boots, you get the distribution's own boot menu, not a file browser.

On Ubuntu, Debian and Fedora you get GRUB — usually the purple or black GRUB menu with `Try or Install Ubuntu`, `Try or Install Debian GNU/Linux`, `Install Fedora` and similar entries, plus an "Advanced options" line. This is a menu of *what to boot*, and selecting the default entry starts the live environment.

On FreeBSD and OpenBSD you get the BSD boot menu — a plain textual menu listing the kernel and loader options, usually with a countdown.

**Watch out**: if you see your own disk's bootloader instead — Windows Boot Manager, or the internal drive's GRUB — then the firmware never offered the stick, and no keypress will help. The stick was not in the list. Go back and read the next two sections.

**UEFI or legacy: which mode am I in?**

This matters more than it looks, because the mode decides how the disk must be partitioned later. If you install a legacy-boot system onto a GPT disk, or a UEFI-boot system with no EFI System Partition, the result is a machine that boots once and then not at all.

On Linux, one command tells you:

```sh
ls /sys/firmware/efi
```

If the machine booted in UEFI mode, this prints a directory listing — typically `efivars`. If it booted in legacy BIOS mode, the path does not exist and you get nothing back.

On Windows, open `msinfo32` (System Information) and look for the "BIOS Mode" field. It reads "UEFI" or "Legacy".

```text
Linux:  ls /sys/firmware/efi  ->  efivars        (UEFI)
Linux:  ls /sys/firmware/efi  ->  (empty)        (Legacy BIOS)
Windows: msinfo32 -> System Summary -> BIOS Mode: UEFI
```

**Judgment**: UEFI is the mode to be in. Every machine manufactured in the last decade supports it, and it is what a fresh install will use by default. Legacy BIOS mode exists for 32-bit systems, for some very old hardware, and for the occasional installer bug. If you are installing to a machine that has a Windows 11 sticker, UEFI is mandatory.

**When the machine refuses to boot from USB at all.**

Two causes account for nearly every failure.

*Secure Boot.* Most modern firmware has Secure Boot on by default. It verifies the signature chain of the bootloader before executing it. A distribution image signed by a known vendor key boots. An unsigned image, a self-built image, or an image signed with a key that is not in the firmware's trust store does not — you get a screen saying "Secure Boot violated" or "Image failed to verify". The fix is to disable Secure Boot in firmware setup, in the `Security` or `Boot` section, and note that this is a deliberate lowering of a security control, so turn it back on afterwards.

*USB boot disabled in firmware.* Some firmware setups have an option literally labelled "Allow Boot from USB", "Boot from USB Devices", or "USB Boot" set to Disabled. It is usually under `Security` or `Advanced` in the setup utility. Enable it, save, and retry.

**Watch out**: a third possibility is a stick that was never written correctly, or a stick whose image does not support the machine's boot mode. If the write step is suspect, redo it: [→ the tools](../../2-write-an-image/02-the-tools/en.md). If the image itself is the problem, [→ when it does not boot](../../2-write-an-image/03-when-it-does-not-boot/en.md) covers the failure modes.

**Architecture: the mistake that has no fix.**

A stick written from an amd64 image boots amd64 machines. A stick written from an arm64 image boots arm64 machines. That part is fine and expected.

The confusion is between *writing* and *booting*. Writing an amd64 image onto a stick with `dd` on a Mac does not produce a Mac-bootable stick. It produces an amd64 stick. You can write it on a Mac, but it will only boot a PC.

**Watch out**: Apple Silicon Macs (M1 and later) cannot boot x86_64 images at all. There is no BIOS mode, no compatibility layer and no firmware setting that changes this. The architecture is different, the boot loader is different, and the images are not interchangeable. An arm64 ISO on Apple Silicon is a different file from the amd64 ISO of the same distribution, and you need the arm64 one.

Similarly, a Raspberry Pi 4 and a Raspberry Pi 5 need `arm64` or `armhf` images respectively, not `amd64`. The image name tells you this: `ubuntu-24.04.1-desktop-amd64.iso` and `ubuntu-24.04.1-desktop-arm64.iso` are two different downloads.

```sh
uname -m
```

Run that on the machine you are installing *to* and compare the output with the image filename. `x86_64` means amd64; `aarch64` means arm64. If they disagree, stop and download the other image.

**The whole path so far.**

You started with a file and turned it into a bootable disk: [→ how to write an image](../../1-overview/02-how-to-write-an-image/en.md). That article also explains the hybrid-ISO trick that makes one file work as both a live system and an installer. The next article picks up the moment the boot menu appears: [→ partition and install](../../3-install-a-system/02-partition-and-install/en.md).

**Checklist.**

**Takeaway**: before pressing the power button, confirm three things. The stick is plugged into the machine you are installing *to*, not into the machine you wrote it on. The architecture matches. And you know whether the target boots UEFI or legacy, because the installer will ask you to match it.

| Symptom | Likely cause | Fix |
|---|---|---|
| No boot menu appears | Wrong key, or key pressed too late | Tap the key repeatedly from power-on |
| Machine boots internal disk | Stick not offered by firmware | Enable USB boot; check USB port |
| "Secure Boot violated" | Image not signed by a trusted key | Disable Secure Boot, reinstall later with signing |
| "No bootable device" | Stick not written, or image cannot boot this mode | Rewrite the image; check UEFI vs legacy |
| Boot menu appears, entry missing | USB boot disabled in setup | Enable "Allow Boot from USB" |
| Live system works, internal disk does not | Architecture mismatch | Compare `uname -m` with the image name |

**Note**: verified on Ubuntu 24.04, Debian 13 and Fedora 45; commands shown for macOS and Linux unless stated.
