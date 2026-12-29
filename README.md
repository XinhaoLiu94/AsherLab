# Asher实验室

面向经典 ESP32 的中英文桌面实验工具。右上角的「中文 / EN」可切换界面和原生菜单，并保存语言偏好。

## 在 Intel Mac 上安装

1. 下载并双击 [Asher实验室 1.1.0 安装镜像](https://github.com/XinhaoLiu94/AsherLab/releases/download/v1.1.0/Asher-1.1.0-Intel.dmg)。
2. 把左边的「Asher实验室」拖进右边的「应用程序」。复制完成后，推出「Asher Lab」。
3. 在「应用程序」里打开「Asher实验室」。如果电脑上已有同版本，直接打开原来的应用即可。

镜像左下方有 [8 页使用手册](dist/Asher实验室-用户使用手册.pdf)，拖到电脑上即可保留。第 3 页介绍第一个实验。也可打开[离线网页版](dist/Asher实验室-用户使用手册.html)或查看[家长快速开始](快速开始.txt)。另有 [ZIP 版](https://github.com/XinhaoLiu94/AsherLab/releases/download/v1.1.0/Asher-Intel-Mac.zip)，请在 Mac 上解压。[核对文件 SHA-256](dist/SHA256.txt)。

[趣味实验](dist/preview-lab.png) · [English](dist/preview-english.png) · [积木编程](dist/preview-blocks.png) · [C 语言](dist/preview-code.png)

## 使用范围

- 目标为 x86_64 macOS 12 或更新版。界面参考 [Apple 工具栏设计](https://developer.apple.com/design/human-interface-guidelines/toolbars) 和 [分段控件设计](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)，使用 Electron 窗口、系统菜单、文件选择器、系统外观和可折叠侧边栏。编辑器和控件使用本地 HTML、CSS 与 JavaScript 实现。
- 镜像和 ZIP 均内含桌面运行时，未使用 Developer ID 签名和公证。首次打开限制请参阅 [Apple 支持](https://support.apple.com/zh-cn/102445)。板子工具链需另有可用的 [ESP-IDF 安装](https://docs.espressif.com/projects/vscode-esp-idf-extension/en/latest/installation.html)。
- 双击 [src/ui/index.html](src/ui/index.html) 可在桌面浏览器中试用实验、积木和 C 编辑器。浏览器预览与 Mac 应用的存档各自独立。浏览器不提供串口、本地工程或编译、烧录功能。
- 无需远程网页服务。窗口和本地操作通过受限的 Electron IPC 接口通信。作品存在该应用的本机浏览器存储中，可用保存窗口导出 C 工程。构建已有工程时会运行其构建脚本，仅加载可信项目。
- 生成的工程使用 ESP-IDF CMake 工程结构。固件写入由 [idf.py](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-guides/tools/idf-py.html) 完成。RGB 实验使用 [乐鑫 led_strip](https://components.espressif.com/components/espressif/led_strip/versions/3.0.2)。屏幕预览只解释实验参数和积木顺序。真实电路、手写 C、实际串口行为需用板子验证。

## 验证记录

2026-12-29 已在 Intel Mac 上验证 1.1.0 版，使用 macOS 26.6.2、ESP-IDF 6.1.1、Python 3.13.12、esptool 5.7.0 和 ESP32-D0WD-V3。

- 已在真实 Mac 上启动应用，确认 5 个实验、三模式切换、保存、环境检查和串口读取。英文界面收到 4 条串口消息，切回中文后累计 6 条，串口保持打开。窗口测试使用独立用户数据目录。
- 已通过应用内的 Runner 编译并烧录「你好，世界」，连续收到 11 条「Asher，出发！ ESP32 OK」。1.1.0 重新构建的应用二进制与此前成功烧录的文件相同，esptool 校验板上 0x10000 处的 142272 字节一致。烧录通过程序后台调用执行，未模拟点击系统写入确认框。板上灯脚和外接 WS2812 未做硬件验证。
- 采用 ESP-IDF 默认 2 MB 固件头配置，硬件实际容量为 4 MB。启动时会提示容量差异，这次串口实验正常运行。备份覆盖完整的 4 MB，已通过文件校验和芯片比对，未包含在软件分发包中。
- 13 项 Node 测试覆盖代码生成、参数检查、安装发现、端口断开、进程停止和错误处理。Chromium 自动测试覆盖三种模式、积木拖拽吸附、嵌套循环、草稿、语言切换、语言持久化、小窗口和深色外观。桌面测试还检查了 Electron 菜单和 IPC。
- 打包脚本核对 Electron 运行时 SHA-256、归档 CRC、5 个 x86_64 Mach-O 程序头和执行位、14 个符号链接、主程序与辅助程序路径和入口文件。
- 1.1.0 DMG 已通过 Mac 的 `hdiutil verify` 和只读挂载检查。将应用从镜像复制到临时目录后，296 个文件与发行包逐字节一致，14 个符号链接和 5 个 Intel 可执行程序验证通过，副本的运行时以无窗口模式启动并返回 `darwin/x64`。已检查 Finder 布局数据和 PDF。Windows 端 7-Zip 完整性测试通过，镜像 SHA-256 与 Mac 一致。

## 维护

源代码在 `src/`，项目和积木生成器在 `src/ui/projects.js`，设备操作在 `src/idf.js`。Blockly 12.3.1 和 CodeMirror 5.65.20 的离线发行文件及许可证保存在 `src/ui/vendor`。应用自己的代码不需要前端打包。

使用 Node 24 和 Python 3.10+。本地开发可用 `npm install` 和 `npm start`。运行核心测试用 `npm test`。运行浏览器测试时设置 `CHROME` 为 Chrome 可执行文件路径并运行 `node tests/ui.js`，运行桌面测试时设置 `ELECTRON_PATH` 并运行 `node tests/desktop.js`。测试会在 `.dev` 里创建独立数据。

生成手册时先执行 `node scripts/manual-pictures.js` 和 `node scripts/manual.js`，检查 8 页 PDF、目录链接、图片和页面边界。重建 Mac ZIP 时，将 [Electron v43.10.1 发行文件](https://github.com/electron/electron/releases/tag/v43.10.1) 中的 `electron-v43.10.1-darwin-x64.zip` 放进 `.dev/`，执行 `python scripts/package_mac.py`。运行时校验值已固定在脚本中。已有 ICNS 文件可直接使用，修改标志后可用 `node scripts/icon.js` 重新生成。不要在 Windows 文件管理器中解包又重新压缩应用。重新分发前请在 Mac 上使用自己的有效开发者身份签名、公证和实机测试。

### 生成 DMG

使用已核对的 ZIP 和独立 PDF 作为输入。先准备 Finder 背景及两份纯 Python 构建依赖，再在装有 Command Line Tools 的 Mac 上运行打包脚本。脚本会校验依赖的 SHA-256，依赖不会装进应用。若同名镜像已存在，可用 `--output` 指定另一个已有目录。

```sh
# 在项目根目录运行。设置 CHROME 指向本机的 Chrome 可执行程序。
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node scripts/dmg-background.js
python3 -m pip download --only-binary=:all: --no-deps --dest .dev/dmg-tools ds-store==1.3.4 mac-alias==2.2.4
python3 scripts/package_dmg.py
```

`scripts/package_dmg.py` 使用系统的 `hdiutil` 创建只读压缩镜像。校验镜像后，脚本会只读挂载、检查 Finder 布局、比对手册，并把应用复制到临时目录检查内容、符号链接和 Intel 可执行程序。Intel Mac 还会以无窗口模式启动副本的 Electron 运行时。通过后才在输出目录写出成品。
