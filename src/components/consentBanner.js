/**
 * consentBanner.js — Sleek Standalone Bilingual Cookie & Tracking Consent Banner
 * Mivano Beauty Store — src/components/consentBanner.js
 *
 * Portable, zero-import ES6 module (FR default / AR RTL).
 * Uses warm neutral (#FAF8F5) + luxury gold (#B59461) styling.
 * Completely standalone to prevent circular ES-module dependencies.
 */

const BANNER_ID = 'mivano-consent-banner';
const STYLE_ID = 'mivano-consent-style';
const DEFAULT_STORAGE_KEY = 'mivano_analytics_consent';

const COPY = {
  fr: {
    text: 'Nous utilisons des cookies de mesure d’audience pour améliorer votre expérience sur Mivano.',
    accept: 'Accepter',
    decline: 'Refuser',
    ariaLabel: 'Consentement aux cookies',
  },
  ar: {
    text: 'نستخدم ملفات تعريف الارتباط لقياس الأداء وتحسين تجربتكم في متجر ميفانو.',
    accept: 'موافق',
    decline: 'رفض',
    ariaLabel: 'الموافقة على ملفات تعريف الارتباط',
  },
};

function getCurrentLang() {
  try {
    const stored = localStorage.getItem('beauty-store:lang') || localStorage.getItem('lang');
    if (stored === 'ar' || stored === 'fr') return stored;
  } catch (_) {
    // Ignore storage errors
  }
  return document.documentElement.lang === 'ar' ? 'ar' : 'fr';
}

function hasStoredDecision(storageKey) {
  try {
    const val = localStorage.getItem(storageKey || DEFAULT_STORAGE_KEY);
    return val === 'granted' || val === 'denied';
  } catch (_) {
    return false;
  }
}

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #${BANNER_ID} {
      position: fixed;
      bottom: 12px;
      left: 12px;
      right: 12px;
      z-index: 950;
      background: #FAF8F5;
      color: #1A1A1A;
      border: 1px solid rgba(181, 148, 97, 0.45);
      border-radius: 14px;
      box-shadow: 0 10px 28px rgba(26, 26, 26, 0.14);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-family: 'Plus Jakarta Sans', 'Readex Pro', system-ui, -apple-system, sans-serif;
      transition: opacity 0.22s ease, transform 0.22s ease;
    }
    #${BANNER_ID}.is-closing {
      opacity: 0;
      transform: translateY(8px);
      pointer-events: none;
    }
    #${BANNER_ID} .mivano-consent__text {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.45;
      color: #2D2A26;
    }
    #${BANNER_ID} .mivano-consent__actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      flex-shrink: 0;
    }
    #${BANNER_ID} .mivano-consent__btn {
      appearance: none;
      border-radius: 999px;
      padding: 7px 16px;
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.2;
      cursor: pointer;
      transition: background-color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
      font-family: inherit;
    }
    #${BANNER_ID} .mivano-consent__btn--decline {
      background: transparent;
      color: #5C554E;
      border: 1px solid rgba(181, 148, 97, 0.45);
    }
    #${BANNER_ID} .mivano-consent__btn--decline:hover {
      background: rgba(181, 148, 97, 0.1);
      color: #1A1A1A;
    }
    #${BANNER_ID} .mivano-consent__btn--accept {
      background: #B59461;
      color: #FFFFFF;
      border: 1px solid #B59461;
    }
    #${BANNER_ID} .mivano-consent__btn--accept:hover {
      background: #9E7F4E;
      border-color: #9E7F4E;
    }
    @media (min-width: 640px) {
      #${BANNER_ID} {
        left: auto;
        right: 20px;
        bottom: 20px;
        max-width: 420px;
        padding: 14px 18px;
      }
      html[dir="rtl"] #${BANNER_ID} {
        right: auto;
        left: 20px;
      }
    }
  `;
  document.head.appendChild(style);
}

function closeBanner(banner) {
  if (!banner) return;
  banner.classList.add('is-closing');
  setTimeout(() => {
    try {
      banner.remove();
    } catch (_) {
      // Ignore removal errors
    }
  }, 220);
}

function updateBannerCopy(banner) {
  if (!banner) return;
  const lang = getCurrentLang();
  const t = COPY[lang] || COPY.fr;
  banner.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  banner.setAttribute('aria-label', t.ariaLabel);

  const textEl = banner.querySelector('.mivano-consent__text');
  const acceptEl = banner.querySelector('[data-consent-action="accept"]');
  const declineEl = banner.querySelector('[data-consent-action="decline"]');
  if (textEl) textEl.textContent = t.text;
  if (acceptEl) acceptEl.textContent = t.accept;
  if (declineEl) declineEl.textContent = t.decline;
}

export function mountConsentBanner({
  storageKey = DEFAULT_STORAGE_KEY,
  onAccept,
  onDecline,
} = {}) {
  try {
    if (typeof document === 'undefined' || !document.body) {
      return;
    }
    if (hasStoredDecision(storageKey)) {
      return;
    }
    if (document.getElementById(BANNER_ID)) {
      return;
    }

    injectStyles();

    const lang = getCurrentLang();
    const t = COPY[lang] || COPY.fr;

    const banner = document.createElement('aside');
    banner.id = BANNER_ID;
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    banner.setAttribute('aria-label', t.ariaLabel);

    banner.innerHTML = `
      <p class="mivano-consent__text">${t.text}</p>
      <div class="mivano-consent__actions">
        <button type="button" class="mivano-consent__btn mivano-consent__btn--decline" data-consent-action="decline">${t.decline}</button>
        <button type="button" class="mivano-consent__btn mivano-consent__btn--accept" data-consent-action="accept">${t.accept}</button>
      </div>
    `;

    banner.querySelector('[data-consent-action="accept"]')?.addEventListener('click', () => {
      try {
        if (typeof onAccept === 'function') onAccept();
      } catch (_) {
        // Never allow tracking errors to break UI
      }
      closeBanner(banner);
    });

    banner.querySelector('[data-consent-action="decline"]')?.addEventListener('click', () => {
      try {
        if (typeof onDecline === 'function') onDecline();
      } catch (_) {
        // Never allow tracking errors to break UI
      }
      closeBanner(banner);
    });

    document.addEventListener('langchange', () => {
      try {
        updateBannerCopy(banner);
      } catch (_) {
        // Ignore copy update errors
      }
    });

    document.body.appendChild(banner);
  } catch (_) {
    // Fail silently so storefront scripts never crash
  }
}
