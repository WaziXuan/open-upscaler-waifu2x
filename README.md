# OpenUpscaler (Framework First)

This repository is the first runnable framework for the OpenUpscaler desktop app:

- Electron main process + preload
- React + TypeScript + Vite renderer
- Shared type contracts (`engine`, `job`, `ipc`)
- IPC skeleton for jobs and dialogs
- `waifu2x-ncnn-vulkan` adapter and job manager

## Project Structure

```text
open-upscaler/
  resources/bin/
    win32-x64/
      waifu2x-ncnn-vulkan.exe
      models/
    linux-x64/
      waifu2x-ncnn-vulkan
      models/
  src/
    main/
    preload/
    renderer/
    shared/
```

## Engine Binary Placement

Place binaries in:

- `resources/bin/win32-x64/waifu2x-ncnn-vulkan.exe`
- `resources/bin/linux-x64/waifu2x-ncnn-vulkan`

Place model folders in:

- `resources/bin/win32-x64/models/`
- `resources/bin/linux-x64/models/`

Linux binary must be executable:

```bash
chmod +x resources/bin/linux-x64/waifu2x-ncnn-vulkan
```

## Local Development

```bash
npm install
npm run dev
```

`npm run dev` will:

1. compile `src/main` + `src/shared` (watch)
2. compile `src/preload` + `src/shared` (watch)
3. start Vite renderer server
4. launch Electron after outputs are ready

## Build

```bash
npm run build
npm run dist
```

- `build`: compiles main/preload + bundles renderer
- `dist`: runs `electron-builder` for package output

## Current MVP Scope in This Framework

- Select input files
- Select engine
- Set scale/noise/basic output options
- Select output directory
- Create and start jobs
- Job list with start/cancel/retry/open-output actions
- Real-time job event log panel

This is intentionally framework-first and keeps UI minimal so engine/runtime integration can evolve safely.

## Runtime Checklist (Engine Integration)

Use this checklist when `create/start` fails:

1. Confirm engine binary exists in the expected platform folder.
2. Confirm model files exist under the matching `models/` folder.
3. On Linux, run `chmod +x` for the engine binary.
4. Start app and create a one-file job first before multi-file jobs.
5. Check UI log panel and failed job row error message/code.

## Model Selection Guide (`waifu2x` `-m`)

The `Model` dropdown maps to waifu2x `-m` model directories:

1. `models-cunet` (default)
   General-purpose and usually the safest quality choice for mixed content.
2. `models-upconv_7_anime_style_art_rgb`
   Best first try for anime/illustration/line-art style images.
3. `models-upconv_7_photo`
   Best first try for natural photos (people, landscape, camera images).

Practical recommendation:

- Not sure: start with `models-cunet`.
- Anime-style image: try `models-upconv_7_anime_style_art_rgb`.
- Real photo: try `models-upconv_7_photo`.
- For important outputs, run two models and compare visually.

Common error codes currently emitted by the main process:

- `ENGINE_NOT_FOUND`: binary not found in `resources/bin/...`
- `ENGINE_UNSUPPORTED_PLATFORM`: current OS is not mapped in adapter path resolver
- `INVALID_INPUT`: empty input list or invalid parameter value
- `INVALID_OUTPUT_DIR`: output directory missing
- `PROCESS_SPAWN_FAILED`: failed to create child process
- `PROCESS_EXIT_NON_ZERO`: engine process returned non-zero exit code
