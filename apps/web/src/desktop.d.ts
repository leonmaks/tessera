export {};
declare global {
  interface Window {
    tesseraDesktop?: {
      onClose(handler: (action: 'inspect' | 'save') => Promise<{ dirty: boolean; saved: boolean }>): void;
      onZoom?(callback: (delta: -1 | 0 | 1) => void): void;
    };
  }
}
