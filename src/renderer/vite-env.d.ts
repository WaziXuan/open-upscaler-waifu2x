/// <reference types="vite/client" />

import type { AppApi } from "@shared/types/ipc";

declare global {
  interface Window {
    api: AppApi;
  }
}

export {};
