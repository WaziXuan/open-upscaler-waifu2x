# OpenUpscaler

GPU-accelerated image upscaler powered by waifu2x-ncnn-vulkan.

基于 waifu2x-ncnn-vulkan 的 GPU 加速图片超分辨率桌面工具。

---

## Features / 功能

- Single & batch image upscaling (2x/4x/8x) — 单图/批量超分辨率放大
- 3 built-in models: cunet, upconv_7_anime_style_art_rgb, upconv_7_photo — 内置 3 套模型
- Real-time progress tracking with estimated fallback — 实时进度显示（含估算兜底）
- Task queue: create / cancel / retry / delete — 任务队列管理
- Settings & job history persistence — 设置与任务历史持久化
- Windows installer with custom install directory — 安装包支持自定义安装目录

## Requirements / 系统要求

- Windows 10/11 (x64)
- Vulkan-compatible GPU / 支持 Vulkan 的显卡

## Install / 安装

Download `OpenUpscaler.Setup.0.1.0.exe` from [Releases](https://github.com/WaziXuan/open-upscaler-waifu2x/releases) and run it.

从 [Releases](https://github.com/WaziXuan/open-upscaler-waifu2x/releases) 下载安装包运行即可。

## Tech Stack / 技术栈

Electron 35 + React 18 + TypeScript 5 + Vite 6 + Zustand + waifu2x-ncnn-vulkan

## Project Structure / 项目结构

```text
open-upscaler/
  resources/bin/
    win32-x64/
      waifu2x-ncnn-vulkan.exe
      models/
        models-cunet/
        models-upconv_7_anime_style_art_rgb/
        models-upconv_7_photo/
    linux-x64/          # placeholder
  src/
    main/               # Electron main process
    preload/            # context bridge
    renderer/           # React UI
    shared/             # types & constants
```

## Development / 本地开发

```bash
# Install dependencies (use mirrors in China)
# 安装依赖（国内需配镜像）
ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/" npm install --registry=https://registry.npmmirror.com

# Start dev server
# 启动开发环境
npm run dev

# Run tests / 运行测试
npm test

# Build / 构建
npm run build

# Package installer / 打包安装程序
npm run dist
```

### Engine Binary Setup / 引擎二进制部署

> **Note / 注意**: The installer already includes all engine binaries and models — install and use directly. This section is only for developers building from source.
>
> 安装包已内置引擎和模型，安装即可使用。本节仅面向从源码构建的开发者。

Engine binaries are not included in the git repo. Download [waifu2x-ncnn-vulkan](https://github.com/nihui/waifu2x-ncnn-vulkan/releases) and place files as follows:

引擎二进制未包含在 git 仓库中，需手动下载 [waifu2x-ncnn-vulkan](https://github.com/nihui/waifu2x-ncnn-vulkan/releases) 并放置：

- `resources/bin/win32-x64/waifu2x-ncnn-vulkan.exe`
- `resources/bin/win32-x64/vcomp140.dll`
- `resources/bin/win32-x64/models/models-cunet/`
- `resources/bin/win32-x64/models/models-upconv_7_anime_style_art_rgb/`
- `resources/bin/win32-x64/models/models-upconv_7_photo/`

Linux: place binary at `resources/bin/linux-x64/` and `chmod +x`.

## Model Selection Guide / 模型选择指南

| Model / 模型 | Best for / 适用场景 |
|---|---|
| `models-cunet` (default) | General purpose / 通用，质量最稳 |
| `models-upconv_7_anime_style_art_rgb` | Anime & illustration / 动漫插画线稿 |
| `models-upconv_7_photo` | Photos / 真实照片（人像、风景） |

Not sure? Start with `models-cunet`. For important outputs, try two models and compare.

不确定用哪个？先用 `models-cunet`。重要图片建议跑两个模型对比。

## Error Codes / 常见错误码

| Code | Description / 说明 |
|---|---|
| `ENGINE_NOT_FOUND` | Binary not found / 引擎二进制未找到 |
| `ENGINE_UNSUPPORTED_PLATFORM` | Unsupported OS / 不支持的操作系统 |
| `INVALID_INPUT` | Empty input or invalid params / 输入为空或参数无效 |
| `INVALID_OUTPUT_DIR` | Output directory missing / 输出目录不存在 |
| `PROCESS_SPAWN_FAILED` | Failed to start engine process / 引擎进程启动失败 |
| `PROCESS_EXIT_NON_ZERO` | Engine exited with error / 引擎异常退出 |

## Known Issues / 已知问题

- waifu2x-ncnn-vulkan does not support CJK characters in file paths. Keep project and I/O paths ASCII-only.
- waifu2x 不支持中文路径，项目路径和输入输出路径须为纯英文。

## License / 许可

[MIT](LICENSE) © WaziXuan
