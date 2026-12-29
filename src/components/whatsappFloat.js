/**
 * whatsappFloat.js — Standalone Bilingual Floating WhatsApp Button
 * Mivano Beauty Store — src/components/whatsappFloat.js
 *
 * Zero-import ES6 module (strictly no circular dependencies).
 * Portable to Vercel, Hostinger, or any static host.
 * Wrapped in try/catch so it can never disrupt main.js, product.js, or checkout.js.
 */

const WHATSAPP_PHONE = '212784625971';
const BUTTON_ID = 'mivano-whatsapp-float';
const STYLE_ID = 'mivano-whatsapp-float-style';

const COPY = {
  fr: {
    message: "Bonjour Mivano, j'ai une question concernant vos produits.",
    ariaLabel: 'Contacter Mivano sur WhatsApp',
    title: 'WhatsApp — Mivano',
  },
  ar: {
    message: 'مرحباً ميفانو، لدي استفسار بخصوص منتجاتكم.',
    ariaLabel: 'تواصل مع ميفانو عبر واتساب',
    title: 'واتساب — ميفانو',
  },
};

function getCurrentLang() {
  try {
    const stored = localStorage.getItem('beauty-store:lang') || localStorage.getItem('lang');
    if (stored === 'ar' || stored === 'fr') return stored;
  } catch (_) {
    // Ignore storage access errors
  }
  return document.documentElement.lang === 'ar' || document.documentElement.dir === 'rtl'
    ? 'ar'
    : 'fr';
}

function buildWhatsAppUrl(lang) {
  const t = COPY[lang] || COPY.fr;
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(t.message)}`;
}

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #${BUTTON_ID} {
      position: fixed;
      bottom: calc(24px + env(safe-area-inset-bottom, 0px));
      right: 24px;
      left: auto;
      z-index: 250;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background-color: #25D366;
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      box-shadow: 0 6px 20px rgba(37, 211, 102, 0.38), 0 2px 6px rgba(0, 0, 0, 0.16);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                  box-shadow 0.22s ease,
                  background-color 0.18s ease;
      -webkit-tap-highlight-color: transparent;
    }
    #${BUTTON_ID}:hover {
      background-color: #1EBE5D;
      transform: translateY(-3px) scale(1.05);
      box-shadow: 0 10px 26px rgba(37, 211, 102, 0.48), 0 4px 10px rgba(0, 0, 0, 0.18);
    }
    #${BUTTON_ID}:active {
      transform: translateY(0) scale(0.96);
    }
    #${BUTTON_ID}:focus-visible {
      outline: 3px solid rgba(37, 211, 102, 0.55);
      outline-offset: 3px;
    }
    #${BUTTON_ID} svg {
      width: 30px;
      height: 30px;
      display: block;
      fill: currentColor;
      pointer-events: none;
    }
    html[dir="rtl"] #${BUTTON_ID} {
      right: auto;
      left: 24px;
    }
    @media (max-width: 768px) {
      #${BUTTON_ID} {
        width: 50px;
        height: 50px;
        bottom: calc(18px + env(safe-area-inset-bottom, 0px));
        right: 14px;
      }
      #${BUTTON_ID} svg {
        width: 26px;
        height: 26px;
      }
      html[dir="rtl"] #${BUTTON_ID} {
        right: auto;
        left: 14px;
      }
    }
    @media (max-width: 390px) {
      #${BUTTON_ID} {
        width: 46px;
        height: 46px;
        bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        right: 12px;
      }
      #${BUTTON_ID} svg {
        width: 24px;
        height: 24px;
      }
      html[dir="rtl"] #${BUTTON_ID} {
        right: auto;
        left: 12px;
      }
    }
    @media print {
      #${BUTTON_ID} {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}

function syncButtonLocale(btn, lang) {
  if (!btn) return;
  const activeLang = lang === 'ar' || lang === 'fr' ? lang : getCurrentLang();
  const t = COPY[activeLang] || COPY.fr;
  btn.setAttribute('href', buildWhatsAppUrl(activeLang));
  btn.setAttribute('aria-label', t.ariaLabel);
  btn.setAttribute('title', t.title);
}

export function mountWhatsAppFloat() {
  try {
    if (typeof document === 'undefined' || !document.body) return;
    if (document.getElementById(BUTTON_ID)) return;

    injectStyles();

    const btn = document.createElement('a');
    btn.id = BUTTON_ID;
    btn.setAttribute('target', '_blank');
    btn.setAttribute('rel', 'noopener noreferrer');

    btn.innerHTML = `
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M16.002 3.2C8.944 3.2 3.2 8.944 3.2 16.002c0 2.256.59 4.458 1.71 6.398L3.1 29.01l6.774-1.776a12.75 12.75 0 0 0 6.128 1.564h.005c7.056 0 12.8-5.744 12.8-12.796 0-3.418-1.332-6.632-3.75-9.05A12.72 12.72 0 0 0 16.002 3.2zm0 23.437h-.004a10.61 10.61 0 0 1-5.412-1.482l-.388-.23-4.02 1.054 1.073-3.92-.252-.402a10.584 10.584 0 0 1-1.627-5.655c0-5.862 4.77-10.632 10.635-10.632 2.84 0 5.51 1.107 7.516 3.116a10.562 10.562 0 0 1 3.113 7.52c-.002 5.863-4.772 10.631-10.634 10.631zm5.832-7.963c-.32-.16-1.89-.933-2.183-1.04-.293-.107-.506-.16-.72.16-.212.32-.825 1.04-1.012 1.253-.186.213-.373.24-.692.08-.32-.16-1.35-.498-2.572-1.588-.95-.848-1.592-1.895-1.778-2.215-.186-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.212-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.733-.986-2.373-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.093-1.12 2.667 0 1.573 1.146 3.093 1.306 3.306.16.213 2.256 3.445 5.465 4.83.763.33 1.36.526 1.825.674.766.244 1.464.21 2.015.127.615-.092 1.89-.773 2.157-1.52.266-.746.266-1.386.186-1.52-.08-.133-.293-.213-.613-.373z"/>
      </svg>
    `;

    syncButtonLocale(btn, getCurrentLang());

    document.addEventListener('langchange', event => {
      try {
        syncButtonLocale(btn, event?.detail?.lang);
      } catch (_) {
        // Ignore locale sync errors
      }
    });

    document.body.appendChild(btn);
  } catch (_) {
    // Fail silently so storefront scripts never crash
  }
}

try {
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mountWhatsAppFloat, { once: true });
    } else {
      mountWhatsAppFloat();
    }
  }
} catch (_) {
  // Fail silently
}

export default mountWhatsAppFloat;
