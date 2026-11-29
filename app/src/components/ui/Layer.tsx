import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

/**
 * Renders full-screen overlays (dialogs, viewers, sheets) at the end of
 * <body>. Without it an overlay is positioned relative to the nearest
 * transformed or filtered ancestor (an animated pane, a hovered card), which
 * clips it and lets page chrome draw over it. React context still flows
 * through the portal; theme variables live on <html>, so styling is unchanged.
 */
export function Layer({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return <>{children}</>;
  return createPortal(<div data-layer="">{children}</div>, document.body);
}
