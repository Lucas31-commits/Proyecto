/* Corazon tecnologico (solo tema claro) - usa THREE r128 ya cargado */
(function () {
  "use strict";
  var root = document.documentElement;
  var box = document.getElementById("heartBg");
  if (!box || !window.THREE) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = reduce ? 0.45 : 1;      // movimiento reducido = mas lento, nunca congelado
  var PERIOD = 1.25;                  // segundos por latido completo (lub-dub + pausa)
  var S = null, raf = 0;

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function g(t, c, w) { var d = (t - c) / w; return Math.exp(-d * d); }
  function beat(t) { var p = (t % PERIOD) / PERIOD; return Math.min(1, g(p, 0.06, 0.035) + 0.7 * g(p, 0.27, 0.04)); }

  function outline() {
    var pts = [], i, t;
    for (i = 0; i < 120; i++) {
      t = (i / 120) * Math.PI * 2;
      pts.push([16 * Math.pow(Math.sin(t), 3) / 17,
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]);
    }
    return pts;
  }
  function inside(p, x, y) {
    var c = false, i, j, a, b;
    for (i = 0, j = p.length - 1; i < p.length; j = i++) {
      a = p[i]; b = p[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  function init() {
    var w = box.clientWidth || 400, h = box.clientHeight || 400;
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    box.insertBefore(canvas, box.firstChild);
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 50);
    cam.position.set(0, 0, 6.2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    var key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2, 3, 4); scene.add(key);
    var l1 = new THREE.PointLight(0x35d6ff, 2.2, 14); l1.position.set(-3, 0.5, 2.5); scene.add(l1);
    var l2 = new THREE.PointLight(0xff4f8b, 2.2, 14); l2.position.set(3, -1.5, 2.5); scene.add(l2);

    var out = outline(), shape = new THREE.Shape(), i;
    out.forEach(function (p, k) { if (k) shape.lineTo(p[0], p[1]); else shape.moveTo(p[0], p[1]); });
    var geo = new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelSegments: 10, curveSegments: 40 });
    geo.center();
    var pos = geo.attributes.position, nor = geo.attributes.normal, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), nx = nor.getX(i), nz = nor.getZ(i);
      var hue = 0.58 + 0.38 * Math.min(1, Math.max(0, (x + 1) / 2)) + 0.04 * nz + 0.03 * nx;
      c.setHSL((hue + 1) % 1, 0.9, 0.52 + 0.08 * nz);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    var mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.82 });
    var heart = new THREE.Group();
    var body = new THREE.Mesh(geo, mat); heart.add(body);
    var arteryMat = new THREE.MeshPhysicalMaterial({ color: 0xf05e92, roughness: 0.18, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x4a0924, emissiveIntensity: 0.18 });
    var veinMat = new THREE.MeshPhysicalMaterial({ color: 0x398cf5, roughness: 0.16, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x071d54, emissiveIntensity: 0.2 });
    function addVessel(points, radius, material) {
      var curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
      heart.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, radius, 10, false), material));
    }
    addVessel([[0.04, 0.48, 0.22], [-0.02, 0.8, 0.2], [-0.03, 1.08, 0.16], [0.1, 1.31, 0.12], [0.36, 1.34, 0.1], [0.53, 1.14, 0.1]], 0.09, arteryMat);
    addVessel([[0.1, 0.9, 0.15], [0.23, 1.15, 0.14], [0.28, 1.42, 0.11]], 0.065, arteryMat);
    addVessel([[-0.14, 0.48, 0.2], [-0.32, 0.76, 0.16], [-0.5, 0.96, 0.11], [-0.64, 0.91, 0.09], [-0.62, 0.7, 0.1]], 0.075, veinMat);
    addVessel([[0.08, 0.38, 0.46], [0.3, 0.13, 0.49], [0.38, -0.18, 0.48], [0.57, -0.43, 0.4]], 0.024, arteryMat);
    addVessel([[-0.08, 0.4, 0.46], [-0.31, 0.16, 0.48], [-0.43, -0.08, 0.44], [-0.66, -0.23, 0.37]], 0.022, arteryMat);
    addVessel([[-0.42, -0.07, 0.45], [-0.24, -0.3, 0.47], [-0.16, -0.58, 0.4]], 0.018, veinMat);
    scene.add(heart);

    // Circuitos: trazos en angulo recto dentro del corazon, sobre la cara frontal
    var tries = 0, zf = 0.16 + 0.22 + 0.02, rand = rng(7), step = 0.11, paths = [], k, n, px, py, dx, dy, path;
    var inner = out.map(function (p) { return [p[0] * 0.8, p[1] * 0.8]; });
    var linePos = [], padPos = [];
    for (k = 0; k < 26; k++) {
      px = Math.round((rand() * 2 - 1) / step) * step; py = Math.round((rand() * 2 - 1) / step) * step;
      if (!inside(inner, px, py)) { k--; if (++tries > 400) break; continue; }
      path = [[px, py]]; dx = rand() < 0.5 ? 1 : 0; dy = 1 - dx; if (rand() < 0.5) { dx = -dx; dy = -dy; }
      for (n = 0; n < 9; n++) {
        var len = (2 + Math.floor(rand() * 4)) * step, nx2 = px + dx * len, ny2 = py + dy * len;
        if (!inside(inner, nx2, ny2)) { var t = dx; dx = dy * (rand() < 0.5 ? 1 : -1); dy = t * (rand() < 0.5 ? 1 : -1); continue; }
        linePos.push(px, py, zf, nx2, ny2, zf); px = nx2; py = ny2; path.push([px, py]);
        var t2 = dx; dx = dy * (rand() < 0.5 ? 1 : -1); dy = t2 * (rand() < 0.5 ? 1 : -1);
        if (rand() < 0.35) padPos.push(px, py, zf);
      }
      if (path.length > 2) { padPos.push(path[0][0], path[0][1], zf, px, py, zf); paths.push(path); }
    }
    var lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    var lm = new THREE.LineBasicMaterial({ color: 0x1b4fd8, transparent: true, opacity: 0.6 });
    heart.add(new THREE.LineSegments(lg, lm));
    var pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(padPos, 3));
    var pm = new THREE.PointsMaterial({ color: 0x0b2f9e, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.9 });
    heart.add(new THREE.Points(pg, pm));
    // Pulsos de luz que viajan por los trazos
    var lens = paths.map(function (p) { var s = 0, q; for (q = 1; q < p.length; q++) s += Math.abs(p[q][0] - p[q - 1][0]) + Math.abs(p[q][1] - p[q - 1][1]); return s; });
    var pulseArr = new Float32Array(paths.length * 2 * 3), ug = new THREE.BufferGeometry();
    ug.setAttribute("position", new THREE.BufferAttribute(pulseArr, 3));
    var um = new THREE.PointsMaterial({ color: 0x00e0ff, size: 9, sizeAttenuation: false, transparent: true, opacity: 0.95, depthWrite: false });
    heart.add(new THREE.Points(ug, um));

    // Halo y ondas
    var cv = document.createElement("canvas"); cv.width = cv.height = 128;
    var cx = cv.getContext("2d"), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,120,170,.75)"); gr.addColorStop(0.45, "rgba(120,150,255,.28)"); gr.addColorStop(1, "rgba(120,150,255,0)");
    cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(cv);
    var halo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.z = -0.8; scene.add(halo);
    var rings = [0.06, 0.27].map(function (c0) {
      var m = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), new THREE.MeshBasicMaterial({ color: c0 < 0.1 ? 0x35b6ff : 0xff5c9a, transparent: true, opacity: 0, depthWrite: false }));
      m.position.z = -0.3; scene.add(m); return { m: m, c: c0 };
    });

    S = { renderer: renderer, scene: scene, cam: cam, heart: heart, mat: mat, lm: lm, pm: pm, um: um, halo: halo, rings: rings, paths: paths, lens: lens, pulseArr: pulseArr, ug: ug, clock: new THREE.Clock(), time: 0, canvas: canvas, tex: tex, geos: [geo, lg, pg, ug] };
    resize();
  }

  function resize() {
    if (!S) return;
    var w = box.clientWidth || 400, h = box.clientHeight || 400;
    S.renderer.setSize(w, h, false);
    S.cam.aspect = w / h; S.cam.updateProjectionMatrix();
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(S.clock.getDelta(), 0.1);
    S.time += dt * SPEED;
    var t = S.time, b = beat(t), p = (t % PERIOD) / PERIOD, i, q;
    var sc = 1 + 0.085 * b; S.heart.scale.set(sc, sc, sc);
    S.heart.rotation.y = Math.sin(t * 0.45) * 0.38;
    S.heart.rotation.x = Math.sin(t * 0.3) * 0.08;
    S.heart.position.y = Math.sin(t * 0.7) * 0.05;
    S.mat.opacity = 0.9 + 0.08 * b;
    S.lm.opacity = 0.5 + 0.5 * b; S.pm.size = 4.5 + 3 * b; S.um.size = 7 + 5 * b;
    S.halo.material.opacity = 0.45 + 0.55 * b; S.halo.scale.setScalar(1 + 0.06 * b);
    S.rings.forEach(function (r) {
      var age = ((p - r.c + 1) % 1) * PERIOD; // segundos desde el latido
      var a = Math.max(0, 1 - age / 0.9);
      r.m.material.opacity = a * 0.45; r.m.scale.setScalar(1.15 + age * 1.5);
    });
    var speed = 0.55 + 0.9 * b;
    S.pulseArr.fill(0);
    for (i = 0; i < S.paths.length; i++) {
      for (q = 0; q < 2; q++) {
        var d = ((t * speed * 0.9 + i * 0.37 + q * S.lens[i] / 2) % S.lens[i]), pa = S.paths[i], j, seg, o = (i * 2 + q) * 3;
        for (j = 1; j < pa.length; j++) {
          seg = Math.abs(pa[j][0] - pa[j - 1][0]) + Math.abs(pa[j][1] - pa[j - 1][1]);
          if (d <= seg) { var f = seg ? d / seg : 0; S.pulseArr[o] = pa[j - 1][0] + (pa[j][0] - pa[j - 1][0]) * f; S.pulseArr[o + 1] = pa[j - 1][1] + (pa[j][1] - pa[j - 1][1]) * f; S.pulseArr[o + 2] = 0.4; break; }
          d -= seg;
        }
      }
    }
    S.ug.attributes.position.needsUpdate = true;
    S.renderer.render(S.scene, S.cam);
  }

  function start() {
    if (raf || document.hidden || root.dataset.theme !== "light") return;
    if (!S) { try { init(); } catch (e) { box.classList.add("heart-fallback"); return; } }
    S.clock.getDelta(); frame();
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function destroy() {
    stop(); if (!S) return;
    S.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    S.tex.dispose(); S.renderer.dispose();
    if (S.renderer.forceContextLoss) S.renderer.forceContextLoss();
    S.canvas.remove(); S = null;
  }
  function sync() { if (root.dataset.theme === "light" && !document.hidden) start(); else if (root.dataset.theme !== "light") destroy(); else stop(); }

  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", sync);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(box); else addEventListener("resize", resize);
  addEventListener("pagehide", destroy);
  sync();
})();
