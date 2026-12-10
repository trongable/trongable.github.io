/// <reference types="vite/client" />

interface Window {
  tuner?: (show?: boolean) => unknown
  hideTuner?: () => unknown
  [key: string]: unknown
}
