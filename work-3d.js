/* Interactive line-art illustrations for the four areas on the homepage.
   Each one rests as a black and white flat top view. Hovering (or focusing the Explore link) tilts it
   into 3D in colour, raises its parts to their places and turns it slowly. Drag to turn it by hand. On touch screens
   it lifts while it is in the middle of the screen, and a tap flattens or lifts it. A mouse click without
   a drag opens the category.
   The models are in figure-models.js (Photography is the Nikon Z6III from the Photography page), drawn with
   three.js. Both load only as the drawings come near the screen. This file copies each model onto its card's
   canvas and handles the interaction.
   work-cards.js calls HBFigures.mount(viewElement, id, href).
   Model units: x to the right, y towards the viewer in the top view, z up. */
(function () {
  var PITCH = 1.0, YAW0 = -0.62, SPIN = 0.42, PI = Math.PI, TAU = PI * 2;

  /* mid is the height, in model units, kept at the middle of the card once lifted */
  var MODELS = {
    design: { mid: 32, label: 'a phone screen separating into layers, with a pen-tool curve, a stylus, colour swatches and type' },
    fine: { mid: 45, label: 'a painting on a wooden easel, a paint palette, brushes, a water jar, paint tubes, a pencil and a palette knife' },
    photo: { mid: 52, label: 'a Nikon Z6III camera and its focus frame' },
    research: { mid: 38, label: 'research pages, a knowledge graph, an EEG head map with its brain-wave traces, a magnifying glass and a pen' }
  };

  /* one hidden WebGL canvas draws every model, which is then copied onto its card */
  var loading = null;
  function load() {
    if (!loading) loading = Promise.all([import('/vendor/three.module.min.js'), import('/figure-models.js?v=4d6a5313bf')]).then(function (m) {
      var T = m[0], lib = m[1], renderer = new T.WebGLRenderer({ antialias: true, alpha: true }), size = '';
      renderer.setClearColor(0x000000, 0);
      return function (id) {
        var made = lib.BUILD[id](), scene = new T.Scene(), world = new T.Group();
        var eye = new T.PerspectiveCamera(20, 1, 1, 5000);
        world.add(made.root); scene.add(world);
        var outlines = [lib.outline].concat(made.uniforms || []);
        return function (ctx, v) {
          var key = v.W + 'x' + v.H + 'x' + v.dpr;
          if (key !== size) { size = key; renderer.setPixelRatio(v.dpr); renderer.setSize(v.W, v.H, false); }
          made.update(v.t);
          var far = 760 / Math.max(v.t, 0.02);
          eye.fov = 2 * Math.atan(v.H / 2 / (v.K * far)) * 180 / PI;
          eye.aspect = v.W / v.H;
          eye.near = Math.max(1, far - 600); eye.far = far + 600;
          eye.position.set(0, 0, far);
          eye.setViewOffset(v.W, v.H, v.W / 2 - v.ox, v.H / 2 - v.oy, v.W, v.H);
          eye.updateProjectionMatrix();
          world.rotation.set(PI / 2 - v.pitch, -v.yaw, 0);
          outlines.forEach(function (u) { u.res.value.set(v.W * v.dpr, v.H * v.dpr); u.width.value = v.line * v.dpr; });
          renderer.render(scene, eye);
          ctx.drawImage(renderer.domElement, 0, 0, v.W, v.H);
        };
      };
    });
    return loading;
  }

  /* ---------- the viewer ---------- */
  function Figure(view, id, href) {
    var model = MODELS[id], canvas = view.querySelector('canvas'), ctx = canvas.getContext('2d');
    if (!model || !ctx) return;
    var host = view.closest('.wi-col') || view;
    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    var touch = window.matchMedia && matchMedia('(hover:none)').matches;
    var scene = null;   /* draws this card's 3D model, once it has loaded */
    var t = 0, yaw = 0, pitch = 0, userYaw = null, userPitch = null;
    var hover = false, focus = false, seen = false, tapped = null, drag = null;
    var raf = 0, last = 0, W = 0, H = 0, onScreen = true;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Line illustration: ' + model.label);

    function up() { return drag && drag.moved ? true : tapped !== null ? tapped : (hover || focus || (touch && seen)); }

    var dpr = 1;
    function size() {
      var r = view.getBoundingClientRect(), d = dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      W = view.clientWidth || r.width; H = view.clientHeight || r.height;
      if (!W || !H) return;
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      draw();
    }

    function draw() {
      if (!W) return;
      var fit = Math.min(W / 224, H / 218), lifted = Math.min(W / 246, H / 214);
      var K = fit + (lifted - fit) * t, unit = Math.max(0.8, Math.min(1.3, K / 1.7));
      var ox = W / 2, oy = H / 2 + 2 + model.mid * t * Math.sin(PITCH) * K * 0.92;
      ctx.clearRect(0, 0, W, H);
      if (scene) scene(ctx, { W: W, H: H, dpr: Math.min(dpr, 2), K: K, ox: ox, oy: oy, t: t, yaw: yaw, pitch: pitch, line: 0.95 * unit });
    }

    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      var on = up(), k = reduced ? 1 : 1 - Math.exp(-dt * 5.5);
      view.classList.toggle('is-colour', on);
      t += ((on ? 1 : 0) - t) * k;
      if (on) {
        var dragging = drag && drag.moved;
        if (userYaw === null) { userYaw = YAW0 + Math.round((yaw - YAW0) / TAU) * TAU; userPitch = PITCH; }
        if (!dragging && !reduced && t > 0.85) userYaw += dt * SPIN;
        var follow = dragging ? Math.min(1, k * 4) : k;
        yaw += (userYaw - yaw) * follow;
        pitch += (userPitch - pitch) * follow;
      } else {
        userYaw = userPitch = null;
        var home = Math.round(yaw / TAU) * TAU;
        yaw += (home - yaw) * k;
        pitch += (0 - pitch) * k;
      }
      if (!on && !onScreen) { t = yaw = pitch = 0; }   /* out of sight: go straight back to the top view */
      var rest = !on && t < 0.003 && Math.abs(pitch) < 0.003 && Math.abs(yaw - Math.round(yaw / TAU) * TAU) < 0.004;
      if (rest) { t = 0; yaw = 0; pitch = 0; }
      var still = reduced && !(drag && drag.moved);
      draw();
      if (!rest && !still && onScreen) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; tapped = null; wake(); } });
    host.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hover = false; tapped = null; wake(); } });
    host.addEventListener('focusin', function () {
      var el = document.activeElement;
      if (el && el.matches && el.matches(':focus-visible')) { focus = true; wake(); }
    });
    host.addEventListener('focusout', function () { focus = false; wake(); });

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch, id: e.pointerId, moved: false, was: up() };
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        drag.moved = true;
        if (reduced) t = 1;
        if (!drag.was) { drag.yaw = YAW0; drag.pitch = PITCH; }
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        canvas.classList.add('is-drag');
      }
      userYaw = drag.yaw + dx * 0.011;
      userPitch = Math.max(0.12, Math.min(1.38, (drag.pitch || PITCH) - (e.pointerType === 'mouse' ? dy * 0.008 : 0)));
      wake();
    });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      canvas.classList.remove('is-drag');
      if (e && e.type === 'pointerup') {
        if (!d.moved) {
          if (e.pointerType === 'mouse') { if (href) location.href = href; }
          else tapped = !d.was;
        } else if (e.pointerType !== 'mouse') tapped = true;
      }
      wake();
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    if (window.IntersectionObserver) {
      /* touch screens: lift while the drawing is around the middle of the screen */
      if (touch && !reduced) new IntersectionObserver(function (en) {
        var now = en[en.length - 1].isIntersecting;
        if (now !== seen) { seen = now; tapped = null; wake(); }
      }, { rootMargin: '-28% 0px -28% 0px', threshold: 0.35 }).observe(view);
      /* stop turning when out of sight */
      new IntersectionObserver(function (en) {
        onScreen = en[en.length - 1].isIntersecting;
        if (onScreen) { wake(); return; }
        if (!up()) { view.classList.remove('is-colour'); t = yaw = pitch = 0; userYaw = userPitch = null; draw(); }
      }).observe(view);
    }
    if (window.ResizeObserver) new ResizeObserver(size).observe(view);
    else window.addEventListener('resize', size);
    size();

    var fetchModel = function () {
      load().then(function (make) { scene = make(id); draw(); }).catch(function (err) {
        if (window.console) console.warn('3D drawing unavailable:', err && err.message);
      });
    };
    if (window.IntersectionObserver) {
      var near = new IntersectionObserver(function (en) {
        if (en[en.length - 1].isIntersecting) { near.disconnect(); fetchModel(); }
      }, { rootMargin: '900px 0px' });
      near.observe(view);
    } else fetchModel();
  }

  window.HBFigures = { mount: function (view, id, href) { Figure(view, id, href); } };
})();
