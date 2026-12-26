/**
 * metaPixel.js — Portable, Consent-Gated Meta Pixel Module
 * Mivano Beauty Store — src/utils/metaPixel.js
 *
 * Designed to work identically on Vercel, Hostinger, or any static host.
 * Uses a window singleton state so separate ES-module URLs (e.g. with ?v=42
 * vs bare relative imports) share identical initialization & dedup state.
 * Neither fbevents.js nor fbq('init', ...) nor any tracking event runs
 * until analytics consent is explicitly granted.
 */

import { mountConsentBanner } from '../components/consentBanner.js?v=42';

export const META_PIXEL_ID = '1669315180757139';
export const CONSENT_STORAGE_KEY = 'mivano_analytics_consent';
const CART_STORAGE_KEY = 'beauty-store:cart';
const TRACKED_PURCHASES_KEY = 'mivano_pixel_tracked_purchases';

// Shared singleton state across any duplicate ES-module URL evaluations
const _state =
  typeof window !== 'undefined'
    ? (window.__MIVANO_PIXEL_STATE__ = window.__MIVANO_PIXEL_STATE__ || {
        initialized: false,
        pageViewSent: false,
        initiateCheckoutSent: false,
        bannerScheduled: false,
        trackedPurchaseIds: new Set(),
      })
    : {
        initialized: false,
        pageViewSent: false,
        initiateCheckoutSent: false,
        bannerScheduled: false,
        trackedPurchaseIds: new Set(),
      };

function _hasTrackedPurchase(orderId) {
  if (!orderId) return true;
  if (_state.trackedPurchaseIds.has(orderId)) return true;
  try {
    const saved = JSON.parse(localStorage.getItem(TRACKED_PURCHASES_KEY) || '[]');
    return Array.isArray(saved) && saved.includes(orderId);
  } catch (_) {
    return false;
  }
}

function _markPurchaseTracked(orderId) {
  if (!orderId) return;
  _state.trackedPurchaseIds.add(orderId);
  try {
    const saved = JSON.parse(localStorage.getItem(TRACKED_PURCHASES_KEY) || '[]');
    const next = Array.isArray(saved) ? saved : [];
    if (!next.includes(orderId)) {
      next.push(orderId);
      localStorage.setItem(TRACKED_PURCHASES_KEY, JSON.stringify(next.slice(-50)));
    }
  } catch (_) {
    // Ignore storage errors
  }
}

/**
 * Check whether the visitor has explicitly granted analytics/pixel consent.
 * Defaults to false until consent is stored.
 */
export function hasAnalyticsConsent() {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY) === 'granted';
  } catch (_) {
    return false;
  }
}

/**
 * Persist consent choice ('granted' | 'denied') and initialize Pixel if granted.
 */
export function setAnalyticsConsent(granted) {
  try {
    const value = granted ? 'granted' : 'denied';
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, value);
    } catch (_) {
      // Ignore storage restrictions
    }

    if (granted) {
      initMetaPixel();
    } else if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('consent', 'revoke');
    }

    if (typeof document !== 'undefined') {
      document.dispatchEvent(
        new CustomEvent('mivanoconsentchange', { detail: { granted: Boolean(granted) } })
      );
    }

    return Boolean(granted);
  } catch (_) {
    return false;
  }
}

export function grantAnalyticsConsent() {
  return setAnalyticsConsent(true);
}

export function revokeAnalyticsConsent() {
  return setAnalyticsConsent(false);
}

/**
 * Load the base Meta Pixel script, call fbq('init', META_PIXEL_ID),
 * and fire the initial PageView strictly after consent is granted.
 */
export function initMetaPixel() {
  try {
    if (!hasAnalyticsConsent()) {
      return false;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    if (!_state.initialized) {
      /* eslint-disable */
      !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = !0;
        n.version = '2.0';
        n.queue = [];
        t = b.createElement(e);
        t.async = !0;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        if (s && s.parentNode) {
          s.parentNode.insertBefore(t, s);
        } else if (b.head) {
          b.head.appendChild(t);
        }
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */

      window.fbq('consent', 'grant');
      window.fbq('init', META_PIXEL_ID);
      _state.initialized = true;
    }

    trackPageView();
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Safe event tracker. No-ops silently unless consent is granted and Pixel is initialized.
 */
export function trackPixelEvent(eventName, params = undefined, isCustom = false, eventOptions = undefined) {
  try {
    if (!hasAnalyticsConsent() || !_state.initialized || typeof window.fbq !== 'function') {
      return false;
    }
    const method = isCustom ? 'trackCustom' : 'track';
    if (eventOptions && Object.keys(eventOptions).length > 0) {
      window.fbq(method, eventName, params || {}, eventOptions);
    } else if (params && Object.keys(params).length > 0) {
      window.fbq(method, eventName, params);
    } else {
      window.fbq(method, eventName);
    }
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Standard Event: PageView (fires at most once per page load).
 */
export function trackPageView() {
  if (_state.pageViewSent) return false;
  const sent = trackPixelEvent('PageView');
  if (sent) _state.pageViewSent = true;
  return sent;
}

/**
 * Standard Event: ViewContent (product detail page).
 */
export function trackViewContent({
  content_name,
  content_ids,
  content_type = 'product',
  value,
  currency = 'MAD',
}) {
  return trackPixelEvent('ViewContent', {
    content_name: String(content_name || ''),
    content_ids: Array.isArray(content_ids) ? content_ids : [String(content_ids || '')],
    content_type,
    value: Number(value) || 0,
    currency,
  });
}

/**
 * Standard Event: AddToCart (product cards, PDP, or bundles).
 */
export function trackAddToCart({
  content_name,
  content_ids,
  content_type = 'product',
  quantity = 1,
  value,
  currency = 'MAD',
}) {
  return trackPixelEvent('AddToCart', {
    content_name: String(content_name || ''),
    content_ids: Array.isArray(content_ids) ? content_ids : [String(content_ids || '')],
    content_type,
    quantity: Number(quantity) || 1,
    value: Number(value) || 0,
    currency,
  });
}

/**
 * Standard Event: InitiateCheckout (checkout page with active cart items).
 */
export function trackInitiateCheckout({
  content_ids,
  num_items,
  value,
  currency = 'MAD',
}) {
  return trackPixelEvent('InitiateCheckout', {
    content_ids: Array.isArray(content_ids) ? content_ids : [],
    num_items: Number(num_items) || 0,
    value: Number(value) || 0,
    currency,
  });
}

/**
 * Standard Event: Purchase (registered COD order, strictly gated by consent & deduplicated by orderId).
 */
export function trackPurchase({
  orderId,
  content_ids,
  content_type = 'product',
  num_items,
  value,
  currency = 'MAD',
}) {
  const id = String(orderId || '').trim();
  if (!id || _hasTrackedPurchase(id)) {
    return false;
  }

  const sent = trackPixelEvent(
    'Purchase',
    {
      content_ids: Array.isArray(content_ids) ? content_ids : [],
      content_type,
      num_items: Number(num_items) || 0,
      value: Number(value) || 0,
      currency,
      order_id: id,
      payment_method: 'COD',
      payment_status: 'pending_delivery',
      order_status: 'registered',
    },
    false,
    { eventID: id }
  );

  if (sent) {
    _markPurchaseTracked(id);
  }
  return sent;
}

/**
 * Optional Custom Event: CODPaidOnDelivery (for future manual/server-side use once cash is collected).
 */
export function trackCodDelivered({
  orderId,
  content_ids = [],
  num_items = 0,
  value = 0,
  currency = 'MAD',
}) {
  const id = String(orderId || '').trim();
  if (!id) return false;
  return trackPixelEvent(
    'CODPaidOnDelivery',
    {
      content_ids: Array.isArray(content_ids) ? content_ids : [],
      content_type: 'product',
      num_items: Number(num_items) || 0,
      value: Number(value) || 0,
      currency,
      order_id: id,
      payment_method: 'COD',
      payment_status: 'paid_on_delivery',
      order_status: 'delivered',
    },
    true,
    { eventID: `${id}_delivered` }
  );
}

function _maybeTrackCheckoutLoad() {
  try {
    if (_state.initiateCheckoutSent || !hasAnalyticsConsent() || !_state.initialized) return;
    if (typeof document === 'undefined' || !document.getElementById('checkout-root')) return;

    const items = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    if (!Array.isArray(items) || items.length === 0) return;

    const content_ids = [...new Set(items.map(i => i.productId).filter(Boolean))];
    const num_items = items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
    const value = Number(
      items.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 1), 0).toFixed(2)
    );

    if (trackInitiateCheckout({ content_ids, num_items, value, currency: 'MAD' })) {
      _state.initiateCheckoutSent = true;
    }
  } catch (_) {
    // Ignore storage errors
  }
}

// Auto-initialize asynchronously only if consent was previously granted; otherwise mount banner
try {
  if (typeof window !== 'undefined') {
    window.MivanoMetaPixel = {
      id: META_PIXEL_ID,
      hasConsent: hasAnalyticsConsent,
      setConsent: setAnalyticsConsent,
      grantConsent: grantAnalyticsConsent,
      revokeConsent: revokeAnalyticsConsent,
      init: initMetaPixel,
      track: trackPixelEvent,
      trackPageView,
      trackViewContent,
      trackAddToCart,
      trackInitiateCheckout,
      trackPurchase,
      trackCodDelivered,
    };

    if (!_state.bannerScheduled && typeof document !== 'undefined') {
      _state.bannerScheduled = true;

      const onReady = () => {
        try {
          if (hasAnalyticsConsent()) {
            initMetaPixel();
            _maybeTrackCheckoutLoad();
          } else {
            mountConsentBanner({
              storageKey: CONSENT_STORAGE_KEY,
              onAccept: grantAnalyticsConsent,
              onDecline: revokeAnalyticsConsent,
            });
          }
        } catch (_) {
          // Never allow tracking errors to crash host pages
        }
      };

      document.addEventListener('mivanoconsentchange', ({ detail }) => {
        try {
          if (detail?.granted) {
            _maybeTrackCheckoutLoad();
          }
        } catch (_) {
          // Ignore errors
        }
      });

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onReady, { once: true });
      } else {
        setTimeout(onReady, 0);
      }
    }
  }
} catch (_) {
  // Fail silently so storefront scripts never crash
}

export default {
  id: META_PIXEL_ID,
  hasConsent: hasAnalyticsConsent,
  setConsent: setAnalyticsConsent,
  grantConsent: grantAnalyticsConsent,
  revokeConsent: revokeAnalyticsConsent,
  init: initMetaPixel,
  track: trackPixelEvent,
  trackPageView,
  trackViewContent,
  trackAddToCart,
  trackInitiateCheckout,
  trackPurchase,
  trackCodDelivered,
};
