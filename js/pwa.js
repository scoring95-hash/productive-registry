// PWA setup: Service Worker registration, beforeinstallprompt capture, iOS Add-to-Home-Screen detection, offline status

class PWAManager {
  constructor() {
    this.deferredPrompt = null;
    this.installed = false;
    this.swRegistration = null;
    this.waitingWorker = null;
    this.onChange = null;
  }

  init() {
    this.installed =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.emit();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.installed = true;
      this.emit();
    });

    window.addEventListener('online', () => this.emit());
    window.addEventListener('offline', () => this.emit());

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => this.registerSW());
    }
  }

  async registerSW() {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      this.swRegistration = reg;

      if (reg.waiting) {
        this.waitingWorker = reg.waiting;
        this.emit();
      }

      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            this.waitingWorker = next;
            this.emit();
          }
        });
      });

      this.emit();
    } catch (err) {
      console.warn('Service Worker registration failed:', err);
    }
  }

  applyUpdate() {
    if (this.waitingWorker) {
      this.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      }, { once: true });
    }
  }

  async promptInstall() {
    if (!this.deferredPrompt) return 'unavailable';
    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;
    if (outcome === 'accepted') this.installed = true;
    this.emit();
    return outcome;
  }

  canPromptInstall() {
    return Boolean(this.deferredPrompt) && !this.installed;
  }

  isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  }

  isOffline() {
    return !navigator.onLine;
  }

  emit() {
    if (typeof this.onChange === 'function') this.onChange();
  }
}

export const pwaManager = new PWAManager();
