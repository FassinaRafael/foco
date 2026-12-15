// Replaced at build time by `define` in vite.config.ts.
declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;
declare const __APP_BUILT_AT__: string;

export const BUILD_INFO = {
  version: __APP_VERSION__,
  commit: __APP_COMMIT__,
  /** ISO timestamp of the build. */
  builtAt: __APP_BUILT_AT__,
} as const;
