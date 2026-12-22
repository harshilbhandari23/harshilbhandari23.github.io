/* Homepage line studies. Ink in the fine detail once, then lift the models
   on hover, keyboard focus or touch. Dragging overrides the pointer tilt. */
(function () {
  var PI = Math.PI, TAU = PI * 2;

  /* Each pose keeps the subject facing the viewer. Shadows are ellipses on
     the model's ground plane [x, depth, radiusX, radiusDepth]. */
  var MODELS = {
    design: { mid: 20, yaw: -0.52, pitch: 0.92, shadows: [[-50, 4, 64, 113], [54, 54, 54, 46]], label: 'a phone screen separating into layers, with a pen-tool curve, a stylus, colour swatches and type' },
    fine: { mid: 45, yaw: -0.62, pitch: 1.03, shadows: [[-49, 42, 78, 56], [52, 55, 31, 29], [42, -16, 80, 36]], label: 'a painting on a wooden easel, a paint palette, brushes, a water jar, paint tubes, a pencil and a palette knife' },
    photo: { mid: 52, yaw: -0.68, pitch: 1.06, shadows: [[0, -22, 112, 58]], label: 'a Nikon Z6III camera and its focus frame' },
    research: { mid: 34, yaw: 0.44, pitch: 0.9, shadows: [[-51, 4, 64, 110], [52, 39, 68, 50]], label: 'research pages, a knowledge graph, an EEG head map with its brain-wave traces, a magnifying glass and a pen' }
  };

  /* one hidden WebGL canvas draws every model, which is then copied onto its card */
  var loading = null;
  function load() {
    if (!loading) loading = Promise.all([import('/vendor/three.module.min.js'), import('/figure-models.js?v=studies2')]).then(function (m) {
      var T = m[0], lib = m[1], renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setClearColor(0x000000, 0);
      return function (id) {
        var made = lib.BUILD[id](), scene = new T.Scene(), world = new T.Group();
        var eye = new T.PerspectiveCamera(20, 1, 1, 5000);
        world.add(made.root); scene.add(world);
        var outlines = [lib.outline].concat(made.uniforms || []);
        // Reveal actual strokes in pairs, leaving the solid contours intact.
        var strokes = [], progress = -1;
        made.root.traverse(function (obj) {
          if (obj.isLineSegments) strokes.push(obj.geometry);
        });
        return function (ctx, v) {
          if (progress !== v.ink) {
            progress = v.ink;
            strokes.forEach(function (g) {
              g.setDrawRange(0, 2 * Math.floor(g.attributes.position.count * progress / 2));
            });
          }
          // Adjacent columns can differ by a pixel. Reuse the drawing buffer
          // across all four cards, rendering only the exact viewport we copy.
          var w = Math.round(v.W * v.dpr), h = Math.round(v.H * v.dpr);
          var buffer = renderer.domElement;
          if (buffer.width < w || buffer.height < h || buffer.width > w + 64 || buffer.height > h + 64) {
            renderer.setSize(w + 4, h + 4, false);
          }
          renderer.setViewport(0, 0, w, h);
          made.update(v.t, v.detail);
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
          ctx.drawImage(buffer, 0, buffer.height - h, w, h, 0, 0, v.W, v.H);
        };
      };
    });
    return loading;
  }

  // Exact critically damped step. A reversal carries its current velocity through.
  function spring(axis, target, rate, dt) {
    var d = axis.x - target, v = axis.v + rate * d, decay = Math.exp(-rate * dt);
    axis.x = target + (d + v * dt) * decay;
    axis.v = (axis.v - rate * v * dt) * decay;
    if (Math.abs(axis.x - target) < 0.0006 && Math.abs(axis.v) < 0.008) {
      axis.x = target; axis.v = 0;
      return false;
    }
    return true;
  }

  function Figure(view, id, href) {
    var model = MODELS[id], canvas = view.querySelector('canvas'), ctx = canvas.getContext('2d');
    if (!model || !ctx) return;
    var host = view.closest('.wi-col') || view;
    var reduced = matchMedia('(prefers-reduced-motion:reduce)');
    var touch = matchMedia('(hover:none)').matches;
    var scene = null, introStart = null, ink = 1, detail = 0;
    var lift = {x: 0, v: 0}, turn = {x: 0, v: 0}, tilt = {x: 0, v: 0};
    var px = 0, py = 0, manual = null;
    var hover = false, focus = false, seen = false, tapped = null, drag = null;
    var raf = 0, last = 0, W = 0, H = 0, onScreen = true;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Line illustration: ' + model.label);

    function up() {
      if (hover || focus || (drag && drag.moved)) return true;
      return tapped !== null ? tapped : touch && seen && !reduced.matches;
    }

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
      if (!W || !H || !scene) return;
      var t = lift.x, yaw = turn.x, pitch = tilt.x;
      var fit = Math.min(W / 224, H / 218), lifted = Math.min(W / 278, H / 242);
      var K = fit + (lifted - fit) * t, unit = Math.max(0.8, Math.min(1.3, K / 1.7));
      var ox = W / 2, oy = H / 2 + 2 + model.mid * Math.sin(pitch) * K;
      // Leave breathing room beside the card number in narrow columns.
      if (id === 'design' || id === 'research') ox += Math.max(0, 390 - W) * 0.06 * (1 - t);
      ctx.clearRect(0, 0, W, H);
      if (t > 0) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(K, K * Math.cos(pitch));
        ctx.rotate(yaw);
        ctx.globalAlpha = t * 0.115;
        model.shadows.forEach(function (s) {
          ctx.save();
          ctx.translate(s[0], s[1]);
          ctx.scale(s[2], s[3]);
          var shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          shade.addColorStop(0, '#000');
          shade.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = shade;
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        });
        ctx.restore();
      }
      scene(ctx, { W: W, H: H, dpr: Math.min(dpr, 2), K: K, ox: ox, oy: oy, t: t, yaw: yaw, pitch: pitch, line: 0.95 * unit, ink: ink, detail: detail });
    }

    function frame(now) {
      raf = 0;
      if (!scene || !onScreen) return;
      var dt = last ? Math.min(0.08, (now - last) / 1000) : 1 / 60;
      last = now;
      var on = up(), dragging = drag && drag.moved;
      if (!on && !reduced.matches && !ink && now < introStart) {
        raf = requestAnimationFrame(frame);
        return;
      }
      if (!on) manual = null;
      var yaw = on ? model.yaw + px * 0.14 : 0;
      var pitch = on ? model.pitch + py * 0.08 : 0;
      yaw += Math.round((turn.x - yaw) / TAU) * TAU;
      if (manual) { yaw = manual.yaw; pitch = manual.pitch; }
      if (reduced.matches) {
        ink = 1;
        detail = +on;
        lift.x = +on; turn.x = yaw; tilt.x = pitch;
        lift.v = turn.v = tilt.v = 0;
        draw();
        return;
      }
      if (ink < 1 && introStart !== null) {
        var u = Math.max(0, Math.min(1, (now - introStart) / 1050));
        ink = u * (2 - u);
      }
      var moving = spring(lift, +on, on ? 10 : 14, dt);
      moving = spring(turn, yaw, dragging ? 44 : 12, dt) || moving;
      moving = spring(tilt, pitch, dragging ? 44 : 13, dt) || moving;
      // Leave time for a second gesture after the model has lifted.
      // Blend out with the lift so leaving early never snaps the detail back.
      if (on) detail = Math.min(1, detail + dt / 1.3);
      if (!moving && !on) turn.x = detail = 0;
      draw();
      if (moving || ink < 1 || (on && detail < 1)) raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (!raf && scene && onScreen) { last = 0; raf = requestAnimationFrame(frame); }
    }

    view.addEventListener('wi-reveal', function (e) {
      if (reduced.matches) return;
      introStart = performance.now() + e.detail;
      ink = 0;
      wake();
    }, {once: true});
    reduced.addEventListener('change', function () { px = py = 0; wake(); });

    function point(e) {
      if (e.pointerType !== 'mouse' || drag) return;
      if (!hover) { hover = true; tapped = null; wake(); }
      if (reduced.matches || manual) return;
      var r = view.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, 2 * (e.clientX - r.left) / r.width - 1));
      py = Math.max(-1, Math.min(1, 2 * (e.clientY - r.top) / r.height - 1));
      wake();
    }
    host.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') { hover = true; tapped = null; point(e); wake(); }
    });
    host.addEventListener('pointermove', point);
    host.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { hover = false; px = py = 0; tapped = null; wake(); }
    });
    host.addEventListener('focusin', function () {
      var el = document.activeElement;
      if (el && el.matches && el.matches(':focus-visible')) { focus = true; wake(); }
    });
    host.addEventListener('focusout', function () { focus = false; wake(); });

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button || !e.isPrimary) return;
      drag = { x: e.clientX, y: e.clientY, yaw: turn.x, pitch: tilt.x, id: e.pointerId, moved: false, was: up() };
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        drag.moved = true;
        if (!drag.was) { drag.yaw = model.yaw; drag.pitch = model.pitch; }
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        canvas.classList.add('is-drag');
      }
      manual = {
        yaw: drag.yaw + dx * 0.011,
        pitch: Math.max(0.52, Math.min(1.30, drag.pitch - (e.pointerType === 'mouse' ? dy * 0.008 : 0)))
      };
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
    canvas.addEventListener('lostpointercapture', end);

    if (window.IntersectionObserver) {
      // Hysteresis keeps touch cards from flickering at a scroll boundary.
      if (touch) new IntersectionObserver(function (en) {
        var ratio = en[en.length - 1].intersectionRatio;
        var now = ratio >= (seen ? 0.18 : 0.6);
        if (now !== seen) { seen = now; tapped = null; wake(); }
      }, { threshold: [0.18, 0.6] }).observe(view);
      new IntersectionObserver(function (en) {
        onScreen = en[en.length - 1].isIntersecting;
        if (onScreen) { wake(); return; }
        manual = tapped = null;
        detail = lift.x = turn.x = tilt.x = lift.v = turn.v = tilt.v = 0;
      }).observe(view);
    }
    if (window.ResizeObserver) new ResizeObserver(size).observe(view);
    else window.addEventListener('resize', size);
    size();

    var fetchModel = function () {
      load().then(function (make) {
        scene = make(id);
        if (introStart !== null) introStart = Math.max(introStart, performance.now());
        wake();
      }).catch(function (err) {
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
