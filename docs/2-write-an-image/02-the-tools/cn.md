# 工具

六款工具，摊开来说。三款 GUI 做的是同一件事，手把手程度不同；一款是引导加载器安装器，彻底换了模型；还有两个是命令行原语 —— 你让它们做什么它们就做什么，一分不多。

**balenaEtcher：那个「插上就能用」的。**

跨平台，一个窗口，没有配置项。你选一个镜像文件，选一个目标盘，点 Flash。它在写入前校验镜像，一次写完，写完显示进度条和校验阶段。它拒绝写入它认为是系统盘的设备 —— 会弹出警告，显示型号和容量让你确认。

**要点**：只写一个镜像、机器又不熟的时候，Etcher 是正确答案。它唯一的真实弱点是：不肯写它认定为你系统盘的设备；在某些机器上它会隐藏自己不喜欢的 USB 接口。

**Rufus：Windows 版的那个，还能顺手修镜像。**

只支持 Windows，体积小，速度快，而且能做一件 Etcher 做不到的事：为缺少引导器的 ISO 创建一个引导加载器。打开 Rufus，选好 ISO，*写入模式*下拉框里有「ISO 镜像模式」和「DD 镜像模式」。ISO 镜像模式把镜像写成 UDF 文件系统，Windows 刷完后可以直接浏览 —— 方便，但只能走 UEFI 启动。DD 镜像模式则逐字节写镜像，和 `dd` 一样，这才是真正安装时该用的。

Rufus 还有非交互模式，如果你在脚本里批量准备镜像，这个有用：

```text
rufus.exe --in --iso /path/to/ubuntu-24.04.1-desktop-amd64.iso --drive 1
```

**注意**：Rufus 的 ISO 镜像模式产出的 U 盘无法在传统 BIOS 机器上启动。两边都想要就用 DD 镜像模式。

**Ventoy：完全不同的模型。**

Ventoy 不写镜像。你把它装一次到 U 盘上，它会装一个引导加载器，启动时列出 ISO 文件的菜单。之后你把 `.iso` 文件复制到 U 盘上（通常是一个大的 exFAT 分区），菜单里就有它们了。一根 U 盘，多个镜像。

这是真正的取舍，不是免费的升级。你失去的：直接启动 ISO（Ventoy 通过自己的加载器启动它，偶尔会碰上 Secure Boot 或奇怪的硬件），以及「这就是一块可启动磁盘」这种干净的说法。你得到的：一根 U 盘装十二个安装器，而且加镜像删镜像只是复制一个文件。

**判断**：如果你以装系统为业，或者包里常年揣着六张不同的 ISO，Ventoy 值得那点设置成本。如果只做这一次，它是多余的机械装置。

**dd：诚实的原语。**

在 Linux 和 macOS 上，`dd` 写块设备，没有任何意见：

```text
sudo dd if=image.iso of=/dev/sdX bs=4M status=progress conv=fsync
```

四部分。`if=image.iso` 是输入文件。`of=/dev/sdX` 是输出设备。`bs=4M` 是块大小。`status=progress` 让 `dd` 打印计数器而不是默默卡着。`conv=fsync` 在命令退出前把缓冲区刷到物理设备。

**注意**：两个错误解释了绝大多数「U 盘坏了」的报告。

第一，把 `of=/dev/sdX1` 写成了 `of=/dev/sdX` 的反面 —— 也就是误加了 `1` 后缀。后缀 `1` 的意思是「那块磁盘的第一个分区」。你要的是整块盘。写到分区会毁掉分区而不是分区表，于是机器可能会启动 U 盘上*原本就有的*那个引导加载器 —— 这个故障现象相当费解。

第二，忘了 `conv=fsync`。没有它，`dd` 会在操作系统把缓冲区刷到 USB 控制器之前就退出。那一刻拔掉 U 盘，你会得到一个被截断的镜像，启动到一半就死。macOS 上同一个问题表现为「资源忙」—— 因为 U 盘还被挂载着。

先确认正确的设备名。Linux 上：

```text
lsblk -d -o NAME,SIZE,MODEL
```

macOS 上：

```text
diskutil list
```

**diskutil：macOS 原生路径。**

macOS 自带自己的 `dd`，而且更好。带 `r` 的变体绕过缓冲区缓存，直接访问裸设备，快好几倍：

```text
diskutil unmountDisk /dev/disk2
diskutil dd if=image.iso of=/dev/rdisk2 bs=4m
```

注意 `bs=4m` 里是小写的 `m` —— macOS 的 `dd` 要小写 `m` 表示兆字节，Linux 要大写 `M`。这是真实差异，macOS 上写 `bs=4M` 意思是每块 4 字节。

先跑 `diskutil unmountDisk`，因为 U 盘很可能还挂载着，否则写入会报「资源忙」。

**Windows 上的 PowerShell：备用通道。**

Windows 没有 `dd`，但有裸设备路径。`\\.\PhysicalDriveN` 表示整块磁盘，加分区号则表示某个分区：

```text
Get-Disk | Format-Table Number,FriendlyName,Size
$image = Get-Content -Path .\ubuntu-24.04.1-desktop-amd64.iso -AsByteStream -ReadCount 0
$stream = [System.IO.File]::Open("\\.\PhysicalDrive2", [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
$stream.Write($image, 0, $image.Length)
$stream.Close()
```

PowerShell 里那个 `dd` 别名是个玩笑 —— 它是 `Get-Content`，不是写设备。别用。

**对比。**

| 工具 | 操作系统 | 需要管理员 | 写引导加载器 | 写后校验 | 速度 |
|---|---|---|---|---|---|
| balenaEtcher | Windows、macOS、Linux | Linux 配 udisks 不需要 | 是，非混合 ISO 也行 | 是，内置 | 快 |
| Rufus | 仅 Windows | 是 | 是，DD 或 ISO 模式 | 是，内置 | 快 |
| Ventoy | Windows、macOS、Linux | 安装时需要 | 装一次，在安装时 | 否 | 不适用，每次不写镜像 |
| `dd` | Linux、macOS | 是（`sudo`） | 否 | 否 | 快，`bs=4M` |
| `diskutil dd` | 仅 macOS | 是 | 否 | 否 | 比 `dd` 更快，`r` 变体 |
| PowerShell | 仅 Windows | 是 | 否 | 否 | 慢，逐字节 |

**到底该用哪个。**

想要它跑通、且不关心底下发生什么，就用 GUI。想亲眼看清楚发生了什么、并且能自己说出设备名，就用 `dd` 或 `diskutil dd`。随身带着好几个镜像、想一根 U 盘通吃，就用 Ventoy。

U 盘启动不了的时候怎么办，看下一页：[→ 无法启动时](../../2-write-an-image/03-when-it-does-not-boot/cn.md)。这些工具背后的格式细节，见 [→ ISO 与混合镜像](../../2-write-an-image/01-iso-and-hybrid/cn.md)。完整流程在 [→ 如何写镜像](../../1-overview/02-how-to-write-an-image/cn.md)。镜像从 [→ 镜像目录](/osiso/images/) 里挑。

**注**：在 Ubuntu 24.04、Debian 13 与 Fedora 45 上实测；命令除特别说明外为 macOS 与 Linux。
