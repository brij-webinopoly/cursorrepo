/* assets/product-zoom.js */
(() => {
  const INST_MARK = 'data-zoom-bound';
  const WRAP_SEL = '.zoom-wrap';
  const IMG_SEL = 'img[data-zoom]';

  const initAll = () => {
    document.querySelectorAll(WRAP_SEL).forEach((el) => {
      if (el.hasAttribute(INST_MARK)) return;
      const img = el.querySelector(IMG_SEL);
      if (!img) return;

      const zoomSrc = img.getAttribute('data-zoom');
      if (!zoomSrc) return;

      new InlineZoom(el, img, zoomSrc);
      el.setAttribute(INST_MARK, '1');
    });
  };

  class InlineZoom {
    constructor(container, img, zoomSrc) {
      this.el = container;
      this.img = img;
      this.zoomSrc = zoomSrc;
      this.active = false;
      this.naturalWidth = 0;
      this.naturalHeight = 0;

      this._onEnter = this._onEnter.bind(this);
      this._onLeave = this._onLeave.bind(this);
      this._onMove = this._onMove.bind(this);
      this._onClick = this._onClick.bind(this);
      this._onTouchStart = this._onTouchStart.bind(this);
      this._onTouchMove = this._onTouchMove.bind(this);
      this._onTouchEnd = this._onTouchEnd.bind(this);

      // Preload the big image to avoid pop-in
      const preImg = new Image();
      preImg.onload = () => {
        this.naturalWidth = preImg.naturalWidth || preImg.width;
        this.naturalHeight = preImg.naturalHeight || preImg.height;
      };
      preImg.src = this.zoomSrc;

      // Events
      this.el.addEventListener('mouseenter', this._onEnter);
      this.el.addEventListener('mouseleave', this._onLeave);
      this.el.addEventListener('mousemove', this._onMove);
      this.el.addEventListener('click', this._onClick);

      this.el.addEventListener('touchstart', this._onTouchStart, { passive: false });
      this.el.addEventListener('touchmove', this._onTouchMove, { passive: false });
      this.el.addEventListener('touchend', this._onTouchEnd);
    }

    _activate(e) {
      if (this.active) return;
      this.active = true;
      this.el.classList.add('is-zoomed');
      this.el.style.backgroundImage = `url("${this.zoomSrc}")`;
      this._updateBgSize();
      if (e) this._updateBgPosition(e);
    }

    _deactivate() {
      if (!this.active) return;
      this.active = false;
      this.el.classList.remove('is-zoomed');
      this.el.style.backgroundImage = '';
      this.el.style.backgroundSize = '';
      this.el.style.backgroundPosition = '';
    }

    _updateBgSize() {
      const rect = this.el.getBoundingClientRect();
      const w = this.naturalWidth || this.img.naturalWidth || rect.width;
      const h = this.naturalHeight || this.img.naturalHeight || rect.height;
      this.el.style.backgroundSize = `${w}px ${h}px`;
    }

    _updateBgPosition(ev) {
      const rect = this.el.getBoundingClientRect();
      let cx, cy;
      if (ev.touches && ev.touches.length) {
        cx = ev.touches[0].clientX;
        cy = ev.touches[0].clientY;
      } else {
        cx = ev.clientX;
        cy = ev.clientY;
      }

      const relX = Math.max(0, Math.min((cx - rect.left) / rect.width, 1));
      const relY = Math.max(0, Math.min((cy - rect.top) / rect.height, 1));
      const xPerc = relX * 100;
      const yPerc = relY * 100;

      this.el.style.backgroundPosition = `${xPerc}% ${yPerc}%`;
    }

    /* mouse events */
    _onEnter(e) { this._activate(e); }
    _onLeave() { this._deactivate(); }
    _onMove(e) { if (this.active) this._updateBgPosition(e); }
    _onClick(e) {
      // Toggle on click for desktop; on mobile handled via touchstart/end
      if (window.matchMedia('(hover: hover)').matches) {
        e.preventDefault();
        this.active ? this._deactivate() : this._activate(e);
      }
    }

    /* touch events – tap to zoom, drag to pan, release to close */
    _onTouchStart(e) {
      // Prevent page scroll while zooming
      e.preventDefault();
      this._activate(e);
    }
    _onTouchMove(e) {
      e.preventDefault();
      this._updateBgPosition(e);
    }
    _onTouchEnd() {
      this._deactivate();
    }
  }

  // Boot once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  // Re-init when sections or media re-render
  document.addEventListener('shopify:section:load', initAll);
  document.addEventListener('shopify:section:unload', initAll);
  document.addEventListener('shopify:section:reorder', initAll);

  // Fallback: watch for main image swaps (thumbnails / variants)
  const mo = new MutationObserver(() => initAll());
  mo.observe(document.body, { childList: true, subtree: true });
})();
