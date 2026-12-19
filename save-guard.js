/* "Save image" gives a fully watermarked copy. An all-but-invisible watermarked version lies over every photograph,
   so right-click, long-press and drag pick it up instead of the photo. This stops casual copying only: screenshots
   and the photo's own address are still clean. */
(function () {
  var PHOTOS = '/images/mine/photography/';
  var marked = {};   /* photo address -> promise of its watermarked copy's address */
  /* one transparent pixel: what a save gets until the copy is ready, never the photo */
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  var css = document.createElement('style');
  css.textContent = '.sg{position:absolute!important;margin:0!important;max-width:none!important;max-height:none!important;' +
    'transform:none!important;opacity:.01!important;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}' +
    '.ph-item>span{pointer-events:none}';  /* the caption must not block the press */
  document.head.appendChild(css);

  function load(src) {
    /* onload, not decode(): decode() can stay pending while the tab is in the background */
    return new Promise(function (done, fail) {
      var img = new Image();
      img.onload = function () { done(img); };
      img.onerror = fail;
      img.src = src;
    });
  }
  var logo = fetch('/images/mine/hb-filled.svg').then(function (r) { return r.text(); }).then(function (svg) {
    return load('data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg fill="#ffffff" ')));
  });

  /* the logo repeated over crossing lines, on a copy no larger than 1200px */
  function watermark(src) {
    return Promise.all([load(src), logo]).then(function (both) {
      var photo = both[0], mark = both[1];
      var k = Math.min(1, 1200 / Math.max(photo.naturalWidth, photo.naturalHeight));
      var w = Math.round(photo.naturalWidth * k), h = Math.round(photo.naturalHeight * k);
      var canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      var g = canvas.getContext('2d');
      g.drawImage(photo, 0, 0, w, h);
      var step = Math.max(w, h) / 5, lw = step * 0.28, lh = lw * mark.naturalHeight / mark.naturalWidth;
      g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 3;
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = Math.max(1, w / 900);
      g.beginPath();
      for (var x = -h; x < w + h; x += step) { g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, h); g.lineTo(x + h, 0); }
      g.stroke();
      g.globalAlpha = 0.28;
      for (var y = step * 0.2, row = 0; y < h; y += step * 0.75, row++)
        for (var cx = (row % 2 ? 0.75 : 0.25) * step; cx < w; cx += step) g.drawImage(mark, cx, y, lw, lh);
      return new Promise(function (done) { canvas.toBlob(function (blob) { canvas.width = canvas.height = 0; done(URL.createObjectURL(blob)); }, 'image/jpeg', 0.82); });
    });
  }

  function coverOf(img) {
    var next = img.nextElementSibling;
    return next && next.classList.contains('sg') ? next : null;
  }
  function place(img) {
    var cover = coverOf(img);
    if (!cover) return;
    var s = getComputedStyle(img);
    cover.style.cssText = 'left:' + img.offsetLeft + 'px;top:' + img.offsetTop + 'px;width:' + img.offsetWidth + 'px;height:' + img.offsetHeight +
      'px;object-fit:' + s.objectFit + ';object-position:' + s.objectPosition;
  }
  var sizes = new ResizeObserver(function (list) { list.forEach(function (e) { place(e.target); }); });

  function protect(img) {
    var src = img.getAttribute('src') || '';
    if (img.classList.contains('sg') || src.indexOf(PHOTOS) !== 0) return;
    var cover = coverOf(img);
    if (!cover) {
      cover = new Image();
      cover.className = 'sg'; cover.alt = ''; cover.setAttribute('aria-hidden', 'true');
      if (getComputedStyle(img.parentNode).position === 'static') img.parentNode.style.position = 'relative';
      img.after(cover);
    }
    /* the photo viewer reuses one <img>: never leave the previous photo's copy on top of the next */
    if (cover.dataset.src !== src) { cover.dataset.src = src; cover.src = BLANK; }
    sizes.observe(img);
    place(img);
    if (cover.matches(':hover') || img.closest('.ph-lb')) arm(cover);
    else if (onscreen && img.closest('.ph-item')) onscreen.observe(img);
  }
  /* the copy is made only for a photo someone is on: making one for every photo ran phones out of memory */
  function arm(cover) {
    if (!cover.classList || !cover.classList.contains('sg') || cover.src !== BLANK) return;
    var src = cover.dataset.src, shown = cover.previousElementSibling.currentSrc || src;
    cover.dataset.shown = shown;
    (marked[shown] || (marked[shown] = watermark(shown))).then(function (url) { if (cover.dataset.src === src) cover.src = url; });
  }
  /* a phone has no hover, and the save menu picks its image the instant the finger lands, before a copy could be made:
     so on touch screens the photos on screen already carry theirs, and give it back when they scroll away */
  var onscreen = matchMedia('(pointer:coarse)').matches && new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      var cover = coverOf(e.target);
      if (!cover) return;
      if (e.isIntersecting) arm(cover);
      else if (cover.src !== BLANK) {
        var key = cover.dataset.shown;
        URL.revokeObjectURL(cover.src); delete marked[key]; cover.src = BLANK;
      }
    });
  }, { threshold: 0.5 });
  ['pointerover', 'pointerdown'].forEach(function (type) {   /* a finger landing fires both, before a long press */
    document.addEventListener(type, function (e) { arm(e.target); }, true);
  });

  /* lazy photos, gallery copies and the viewer all announce themselves by loading */
  document.addEventListener('load', function (e) { if (e.target.tagName === 'IMG') protect(e.target); }, true);
  [].forEach.call(document.images, function (img) { if (img.complete && img.naturalWidth) protect(img); });
})();
