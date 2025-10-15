(function(factory){
  if (typeof define === 'function' && define.amd) {
    define(['jquery'], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('jquery'));
  } else {
    factory(jQuery);
  }
})(function($){
  'use strict';

  const DEFAULTS = {
    left:  { src: null, type: 'url' },
    right: { src: null, type: 'url' },
    linked: true,
    layout: 'side-by-side', // or 'stacked'
    height: 600,
    gap: 12,
    responsiveBreakpoint: 900,
    minPanelWidth: 320,
    zoom: { initial: 1.0, step: 0.1, min: 0.5, max: 2.0 },
    controls: {
      show: true,
      linkToggle: true,
      swap: true,
      resetScroll: true,
      zoom: true,
      layout: true,
      download: true,
      openNewWindow: true,
      fitWidth: true,
      fitHeight: true
    },
    jqueryMinVersion: '3.6.0',
    cssPrefix: 'fpdf-',
    onReady: () => {},
    onError: (side, error) => {},
    onLinkToggle: (linked) => {},
    onScrollSync: (sourceSide, scrollTop) => {},
    onUpdate: (side, payload) => {},
    onLayoutChange: (layout) => {},
    onZoomChange: (scale) => {}
  };

  function toBlobUrlIfBase64(input) {
    if (!input || input.type !== 'base64' || !input.src) return { url: input?.src || '', blob: null };
    try {
      const byteChars = atob(input.src);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
      const byteArray = new Uint8Array(byteNums);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      return { url, blob };
    } catch (e) {
      console.error("Error creating Blob from base64:", e);
      return { url: '', blob: null, error: e };
    }
  }

  class PdfCompare {
    constructor($root, options){
      this.$root = $root;
      this.options = options;
      this.scale = options.zoom.initial;
      this.leftBlob = null;
      this.rightBlob = null;
      this.isResponsiveStacked = false;

      this._buildDom();
      this._bindEvents();
      
      this.updateLeft(this.options.left, true);
      this.updateRight(this.options.right, true);

      this._applyLayout();
      this._applyLinked();
      this._applyZoom();

      // Defer ready callback
      setTimeout(() => this.options.onReady.call(this), 0);
    }

    _buildDom(){
      this.$root.addClass(this.options.cssPrefix + 'root').empty();
      
      if (this.options.controls.show) {
        this._buildToolbar();
      }

      const p = this.options.cssPrefix;
      this.$viewport = $(`<div class="${p}viewport"></div>`).css('height', this.options.height);
      this.$panels = $(`<div class="${p}panels"></div>`).css('gap', this.options.gap);
      this.$leftPanel = $(`<div class="${p}panel ${p}left"><iframe allowfullscreen></iframe></div>`);
      this.$rightPanel = $(`<div class="${p}panel ${p}right"><iframe allowfullscreen></iframe></div>`);
      this.$leftIframe = this.$leftPanel.find('iframe');
      this.$rightIframe = this.$rightPanel.find('iframe');

      this.$panels.append(this.$leftPanel, this.$rightPanel);
      this.$viewport.append(this.$panels);
      this.$root.append(this.$viewport);
    }

    _buildToolbar() {
        const p = this.options.cssPrefix;
        const c = this.options.controls;
        let toolbarHtml = `<div class="${p}toolbar">`;
        
        if (c.linkToggle) toolbarHtml += `<button data-action="toggleLinked" class="${p}btn" title="Toggle linked scroll"><span class="label">Link</span></button>`;
        if (c.swap) toolbarHtml += `<button data-action="swap" class="${p}btn" title="Swap sides"><span class="label">Swap</span></button>`;
        if (c.resetScroll) toolbarHtml += `<button data-action="resetScroll" class="${p}btn" title="Reset scroll"><span class="label">Reset</span></button>`;
        if (c.layout) toolbarHtml += `<button data-action="toggleLayout" class="${p}btn" title="Toggle layout"><span class="label">Layout</span></button>`;
        if (c.zoom) {
            toolbarHtml += `<button data-action="zoomOut" class="${p}btn" title="Zoom out">-</button>`;
            toolbarHtml += `<button data-action="zoomIn" class="${p}btn" title="Zoom in">+</button>`;
        }
        if (c.fitWidth) toolbarHtml += `<button data-action="fitWidth" class="${p}btn" title="Fit width"><span class="label">Fit Width</span></button>`;
        if (c.fitHeight) toolbarHtml += `<button data-action="fitHeight" class="${p}btn" title="Fit height"><span class="label">Fit Height</span></button>`;
        if (c.download) {
            toolbarHtml += `<a data-role="download-left" class="${p}btn" title="Download left PDF" style="display:none;"><span class="label">DL Left</span></a>`;
            toolbarHtml += `<a data-role="download-right" class="${p}btn" title="Download right PDF" style="display:none;"><span class="label">DL Right</span></a>`;
        }
        if (c.openNewWindow) {
            toolbarHtml += `<a data-role="open-left" class="${p}btn" target="_blank" title="Open left in new window" style="display:none;"><span class="label">Open Left</span></a>`;
            toolbarHtml += `<a data-role="open-right" class="${p}btn" target="_blank" title="Open right in new window" style="display:none;"><span class="label">Open Right</span></a>`;
        }
        
        toolbarHtml += `</div>`;
        this.$toolbar = $(toolbarHtml);
        this.$root.append(this.$toolbar);
    }

    _applyLayout(){
      const p = this.options.cssPrefix;
      const newLayout = this.options.layout;
      
      this.isResponsiveStacked = (this.$root.width() < this.options.responsiveBreakpoint) || 
                                 (this.$leftPanel.width() < this.options.minPanelWidth) ||
                                 (this.$rightPanel.width() < this.options.minPanelWidth);

      if (this.isResponsiveStacked && newLayout === 'side-by-side') {
        this.$panels.removeClass(`${p}side-by-side`).addClass(`${p}stacked`);
        this.options.onLayoutChange.call(this, 'stacked');
      } else {
        this.$panels.toggleClass(`${p}side-by-side`, newLayout === 'side-by-side');
        this.$panels.toggleClass(`${p}stacked`, newLayout === 'stacked');
        this.options.onLayoutChange.call(this, newLayout);
      }
    }

    _applyLinked(){
      const p = this.options.cssPrefix;
      this.$viewport.toggleClass(`${p}linked`, this.options.linked);
      this.$viewport.css('overflow', this.options.linked ? 'auto' : 'hidden');
      this.$leftPanel.css('overflow', this.options.linked ? 'hidden' : 'auto');
      this.$rightPanel.css('overflow', this.options.linked ? 'hidden' : 'auto');
      if (this.$toolbar) {
          this.$toolbar.find('[data-action="toggleLinked"]').toggleClass('active', this.options.linked);
      }
    }

    _applyZoom(){
      this.$panels.css({
          'transform': `scale(${this.scale})`,
          'transform-origin': 'top left'
      });
      this.options.onZoomChange.call(this, this.scale);
    }

    _bindEvents(){
      // Debounced resize
      let resizeTimer;
      $(window).on(`resize.${this.options.cssPrefix}plugin`, () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => this._applyLayout(), 100);
      });

      // Toolbar actions
      if (this.$toolbar) {
        this.$toolbar.on('click', '[data-action]', (e) => {
          e.preventDefault();
          const action = $(e.currentTarget).data('action');
          if (this[action]) {
            this[action]();
          }
        });
      }

      // Scroll sync
      const onScroll = (e) => {
        if (!this.options.linked) return;
        const source = e.currentTarget;
        const scrollTop = source.scrollTop;
        const sourceSide = $(source).hasClass(this.options.cssPrefix + 'left') ? 'left' : 'right';
        
        this.options.onScrollSync.call(this, sourceSide, scrollTop);

        if (source === this.$viewport[0]) {
            // No need to sync back, as it's the single scrollbar
        } else {
            // This part is for independent mode, but the listener should be conditional
        }
      };
      this.$viewport.on(`scroll.${this.options.cssPrefix}plugin`, onScroll);
    }

    _setSrc(side, payload, isInit = false) {
        if (!payload || !payload.src) {
            this.options.onError.call(this, side, { message: "Source is null or empty." });
            return;
        }

        // Revoke previous blob URL if it exists
        const oldBlob = side === 'left' ? this.leftBlob : this.rightBlob;
        if (oldBlob) {
            URL.revokeObjectURL(oldBlob.url);
        }

        const { url, blob, error } = toBlobUrlIfBase64(payload);

        if (error) {
            this.options.onError.call(this, side, { message: "Failed to process base64 data.", originalError: error });
            return;
        }

        const $iframe = side === 'left' ? this.$leftIframe : this.$rightIframe;
        $iframe.attr('src', url);

        if (side === 'left') {
            this.options.left = payload;
            this.leftBlob = blob;
        } else {
            this.options.right = payload;
            this.rightBlob = blob;
        }

        if (this.$toolbar) {
            const isUrl = payload.type === 'url';
            this.$toolbar.find(`[data-role="download-${side}"]`).toggle(isUrl).attr('href', isUrl ? url : '#');
            this.$toolbar.find(`[data-role="open-${side}"]`).toggle(isUrl).attr('href', isUrl ? url : '#');
        }
        
        if (!isInit) {
            this.options.onUpdate.call(this, side, payload);
        }
    }

    // --- Public API Methods ---

    setLinked(val){
      this.options.linked = !!val;
      this._applyLinked();
      this.options.onLinkToggle.call(this, this.options.linked);
    }
    
    toggleLinked() {
        this.setLinked(!this.options.linked);
    }

    setLayout(layout){
      if (layout !== 'side-by-side' && layout !== 'stacked') return;
      this.options.layout = layout;
      this._applyLayout();
    }

    toggleLayout() {
        const newLayout = this.options.layout === 'side-by-side' ? 'stacked' : 'side-by-side';
        this.setLayout(newLayout);
    }

    resetScroll(){
      this.$viewport.scrollTop(0);
      this.$leftPanel.scrollTop(0);
      this.$rightPanel.scrollTop(0);
    }

    setZoom(scale){
      this.scale = Math.max(this.options.zoom.min, Math.min(this.options.zoom.max, scale));
      this._applyZoom();
    }

    zoomIn(){
      this.setZoom(this.scale + this.options.zoom.step);
    }

    zoomOut(){
      this.setZoom(this.scale - this.options.zoom.step);
    }

    fitWidth(){
      if (!this.$panels[0].scrollWidth) return;
      const scale = this.$viewport.width() / (this.$panels[0].scrollWidth / this.scale);
      this.setZoom(scale);
    }

    fitHeight(){
      if (!this.$panels[0].scrollHeight) return;
      const scale = this.$viewport.height() / (this.$panels[0].scrollHeight / this.scale);
      this.setZoom(scale);
    }

    swap(){
      const tempPayload = { ...this.options.left };
      const tempBlob = this.leftBlob;

      this.leftBlob = this.rightBlob;
      this.rightBlob = tempBlob;

      // Use internal update methods to ensure proper src and control updates
      this.updateLeft(this.options.right, true);
      this.updateRight(tempPayload, true);
      
      // Fire public update callbacks
      this.options.onUpdate.call(this, 'left', this.options.left);
      this.options.onUpdate.call(this, 'right', this.options.right);
    }

    updateLeft(payload, isInternal = false){
      this._setSrc('left', payload, isInternal);
    }

    updateRight(payload, isInternal = false){
      this._setSrc('right', payload, isInternal);
    }

    destroy(){
      // Unbind all events
      $(window).off(`.${this.options.cssPrefix}plugin`);
      this.$root.off(`.${this.options.cssPrefix}plugin`);

      // Revoke blob URLs
      if (this.leftBlob) URL.revokeObjectURL(this.leftBlob.url);
      if (this.rightBlob) URL.revokeObjectURL(this.rightBlob.url);

      // Empty the container and remove data
      this.$root.empty().removeClass(this.options.cssPrefix + 'root').removeData('pdfCompare');
    }
  }

  // Plugin wrapper
  const PLUGIN = 'pdfCompare';
  $.fn[PLUGIN] = function(methodOrOptions, ...args){
    return this.each(function(){
      const $el = $(this);
      let inst = $el.data(PLUGIN);
      if (!inst && (typeof methodOrOptions === 'object' || !methodOrOptions)) {
        inst = new PdfCompare($el, $.extend(true, {}, DEFAULTS, methodOrOptions || {}));
        $el.data(PLUGIN, inst);
        return;
      }
      if (inst && typeof methodOrOptions === 'string' && typeof inst[methodOrOptions] === 'function') {
        inst[methodOrOptions](...args);
      }
    });
  };

});
