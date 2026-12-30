/**
 * cartStore.js — Reactive Cart State Manager
 * Beauty Store — src/context/cartStore.js
 *
 * Features:
 *  - Add / remove / update quantity
 *  - Persists to localStorage
 *  - Dispatches 'cartchange' custom event
 *  - Free shipping threshold (500 MAD)
 *  - Derives totals from items
 */

import { effectivePrice } from '../services/productService.js';
import products from '../data/products.data.js';
import { trackAddToCart } from '../utils/metaPixel.js';
import { trackTikTokAddToCart } from '../utils/tiktokPixel.js';

const STORAGE_KEY          = 'beauty-store:cart';
const FREE_SHIPPING_THRESH = 500;   // MAD
const SHIPPING_COST        = 29;    // MAD

// ── Internal state ─────────────────────────────────────────────────────────
let _items = _load();

// ── Persistence ────────────────────────────────────────────────────────────
function _load() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    // Enrich missing images from catalog
    return items.map(item => {
      if (!item.image && !item.mainImage) {
        const prod = products.find(p => p.id === item.productId);
        if (prod) {
          item.image = prod.images?.main || prod.image || prod.img || prod.imageSrc || null;
        }
      }
      return item;
    });
  } catch {
    return [];
  }
}

function _save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(_items));
}

// ── Event dispatch ─────────────────────────────────────────────────────────
function _notify() {
  document.dispatchEvent(new CustomEvent('cartchange', {
    detail: cartStore.summary(),
    bubbles: true,
  }));
}

// ── Public API ─────────────────────────────────────────────────────────────
const cartStore = {

  /** Return a snapshot of the current items array (defensive copy). */
  items() {
    return [..._items];
  },

  /**
   * Add a product to the cart, or increment its quantity.
   *
   * @param {Object} product     - Full product object from the catalogue
   * @param {number} [qty=1]
   * @param {Object|null} [variant] - Selected variant (or null)
   */
  add(product, qty = 1, variant = null, options = {}) {
    const key = _itemKey(product.id, variant?.id ?? null);
    const existing = _items.find(i => i.key === key);
    const customPrice = typeof options.price === 'number' ? options.price : null;

    if (existing) {
      existing.qty = Math.min(existing.qty + qty, 99);
      if (customPrice !== null) {
        existing.price = customPrice;
      }
    } else {
      _items.push({
        key,
        productId:    product.id,
        variantId:    variant?.id   ?? null,
        name:         product.name,          // { fr, ar }
        brand:        product.brand,
        emoji:        product.images?.emoji ?? '🧴',
        image:        product.images?.main || product.image || product.img || product.imageSrc || null,
        mainImage:    product.images?.main ?? null,
        price:        customPrice !== null ? customPrice : effectivePrice(product),
        regularPrice: product.price.regular,
        variantLabel: variant?.label ?? null,
        qty,
      });
    }

    _save();
    _notify();

    const unitPrice = customPrice !== null ? customPrice : effectivePrice(product);
    const contentName = product.title?.fr ?? product.name?.fr ?? product.name?.ar ?? product.id;
    trackAddToCart({
      content_name: contentName,
      content_ids: [product.id],
      content_type: 'product',
      quantity: qty,
      value: Number((unitPrice * qty).toFixed(2)),
      currency: 'MAD',
    });
    trackTikTokAddToCart({
      id: product.id,
      name: contentName,
      quantity: qty,
      price: unitPrice,
    });
  },

  /**
   * Remove an item by its composite key.
   * @param {string} key
   */
  remove(key) {
    _items = _items.filter(i => i.key !== key);
    _save();
    _notify();
  },

  /**
   * Update the quantity of an item.
   * Removes the item if qty drops to 0.
   *
   * @param {string} key
   * @param {number} qty
   */
  setQty(key, qty) {
    if (qty <= 0) { this.remove(key); return; }
    const item = _items.find(i => i.key === key);
    if (item) {
      item.qty = Math.min(qty, 99);
      _save();
      _notify();
    }
  },

  /** Remove all items. */
  clear() {
    _items = [];
    _save();
    _notify();
  },

  /**
   * Derive all totals from the current items.
   * @returns {{ items, count, subtotal, shipping, total, freeShipping, remaining }}
   */
  summary() {
    const items    = this.items();
    const count    = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const freeShipping = subtotal >= FREE_SHIPPING_THRESH;
    const shipping = freeShipping ? 0 : SHIPPING_COST;
    const total    = subtotal + shipping;
    const remaining = Math.max(0, FREE_SHIPPING_THRESH - subtotal);

    return { items, count, subtotal, shipping, total, freeShipping, remaining };
  },

  /** Constants */
  FREE_SHIPPING_THRESH,
  SHIPPING_COST,
};

// ── Helpers ────────────────────────────────────────────────────────────────
function _itemKey(productId, variantId) {
  return variantId ? `${productId}::${variantId}` : productId;
}

export default cartStore;
