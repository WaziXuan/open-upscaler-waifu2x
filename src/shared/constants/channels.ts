export const CHANNELS = {
  APP_GET_INFO: "app:get-info",
  APP_SETTINGS_GET: "app:settings:get",
  APP_SETTINGS_UPDATE: "app:settings:update",
  ENGINES_LIST: "engines:list",
  DIALOG_SELECT_INPUT_FILES: "dialog:select-input-files",
  DIALOG_SELECT_OUTPUT_DIR: "dialog:select-output-dir",
  JOBS_CREATE: "jobs:create",
  JOBS_LIST: "jobs:list",
  JOBS_START: "jobs:start",
  JOBS_CANCEL: "jobs:cancel",
  JOBS_RETRY: "jobs:retry",
  JOBS_REMOVE: "jobs:remove",
  JOBS_OPEN_OUTPUT_DIR: "jobs:open-output-dir",
  JOBS_EVENT: "jobs:event"
} as const;
