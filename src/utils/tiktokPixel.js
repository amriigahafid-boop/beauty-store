/**
 * tiktokPixel.js — Decoupled TikTok Pixel E-Commerce Events Module
 * Mivano Beauty Store — src/utils/tiktokPixel.js
 *
 * Zero-import ES6 module (strictly no circular dependencies).
 * Portable to Vercel, Hostinger, or any static host.
 * Every call is wrapped in try/catch and guards on window.ttq?.track.
 */

export const TIKTOK_PIXEL_ID = 'DCO05UJC77U2RQ0NNQSG';
const FIRED_ORDERS_KEY = 'mivano_ttq_fired_orders';

const _firedOrders = new Set();
let _initiateCheckoutFired = false;

function _hasFiredOrder(orderId) {
  if (!orderId) return true;
  if (_firedOrders.has(orderId)) return true;
  try {
    const saved = JSON.parse(localStorage.getItem(FIRED_ORDERS_KEY) || '[]');
    return Array.isArray(saved) && saved.includes(orderId);
  } catch (_) {
    return false;
  }
}

function _markOrderFired(orderId) {
  if (!orderId) return;
  _firedOrders.add(orderId);
  try {
    const saved = JSON.parse(localStorage.getItem(FIRED_ORDERS_KEY) || '[]');
    const next = Array.isArray(saved) ? saved : [];
    if (!next.includes(orderId)) {
      next.push(orderId);
      localStorage.setItem(FIRED_ORDERS_KEY, JSON.stringify(next.slice(-50)));
    }
  } catch (_) {
    // Ignore storage errors
  }
}

function _normalizeContents(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(Boolean)
    .map(item => ({
      content_id: String(item.content_id || item.productId || item.id || ''),
      content_type: 'product',
      content_name: String(
        item.content_name ||
          item.name?.fr ||
          item.name?.ar ||
          (typeof item.name === 'string' ? item.name : '') ||
          item.productId ||
          item.id ||
          ''
      ),
      quantity: Number(item.quantity ?? item.qty ?? 1) || 1,
      price: Number(item.price) || 0,
    }));
}

function _safeTrack(eventName, payload, options) {
  try {
    if (typeof window === 'undefined' || typeof window.ttq?.track !== 'function') {
      return false;
    }
    if (options && Object.keys(options).length > 0) {
      window.ttq.track(eventName, payload, options);
    } else {
      window.ttq.track(eventName, payload);
    }
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Standard TikTok Event: ViewContent (product.html)
 */
export function trackTikTokViewContent({ id, name, price }) {
  try {
    const unitPrice = Number(price) || 0;
    return _safeTrack('ViewContent', {
      contents: [
        {
          content_id: String(id || ''),
          content_type: 'product',
          content_name: String(name || id || ''),
          quantity: 1,
          price: unitPrice,
        },
      ],
      value: unitPrice,
      currency: 'MAD',
    });
  } catch (_) {
    return false;
  }
}

/**
 * Standard TikTok Event: AddToCart (centrally from cartStore.add)
 */
export function trackTikTokAddToCart({ id, name, quantity = 1, price }) {
  try {
    const qty = Number(quantity) || 1;
    const unitPrice = Number(price) || 0;
    return _safeTrack('AddToCart', {
      contents: [
        {
          content_id: String(id || ''),
          content_type: 'product',
          content_name: String(name || id || ''),
          quantity: qty,
          price: unitPrice,
        },
      ],
      value: Number((unitPrice * qty).toFixed(2)),
      currency: 'MAD',
    });
  } catch (_) {
    return false;
  }
}

/**
 * Standard TikTok Event: InitiateCheckout (checkout.html when cart is non-empty; fires once per load)
 */
export function trackTikTokInitiateCheckout({ items, value }) {
  try {
    if (_initiateCheckoutFired) return false;
    const contents = _normalizeContents(items);
    if (contents.length === 0) return false;

    const sent = _safeTrack('InitiateCheckout', {
      contents,
      value: Number(value) || 0,
      currency: 'MAD',
    });
    if (sent) _initiateCheckoutFired = true;
    return sent;
  } catch (_) {
    return false;
  }
}

/**
 * Standard TikTok Event: CompletePayment (checkout.html strictly after validation, webhook, backup, and Thank-You UI)
 * Deduplicated via in-memory Set + localStorage ('mivano_ttq_fired_orders') and { event_id: orderId }.
 */
export function trackTikTokCompletePayment({ orderId, items, value }) {
  try {
    const id = String(orderId || '').trim();
    if (!id || _hasFiredOrder(id)) {
      return false;
    }

    const contents = _normalizeContents(items);
    const sent = _safeTrack(
      'CompletePayment',
      {
        contents,
        value: Number(value) || 0,
        currency: 'MAD',
      },
      { event_id: id }
    );

    if (sent) {
      _markOrderFired(id);
    }
    return sent;
  } catch (_) {
    return false;
  }
}

export default {
  id: TIKTOK_PIXEL_ID,
  trackViewContent: trackTikTokViewContent,
  trackAddToCart: trackTikTokAddToCart,
  trackInitiateCheckout: trackTikTokInitiateCheckout,
  trackCompletePayment: trackTikTokCompletePayment,
};
