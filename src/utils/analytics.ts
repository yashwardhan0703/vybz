/**
 * Lightweight, non-blocking GA4 gtag + GTM dataLayer event helper.
 * Never throws or blocks audio playback / UI even if ad-blockers or offline mode are active.
 */
const GA4_ID = 'G-X8301PLZQP';

export function trackEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: Array<Record<string, unknown>>;
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', eventName, { ...params, send_to: GA4_ID });
      return;
    }
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: eventName, ...params });
  } catch {
    // Ignore analytics errors
  }
}
