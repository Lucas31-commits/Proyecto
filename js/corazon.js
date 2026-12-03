/* Corazon anatomico de vidrio con venas neuronales (solo tema claro). THREE r128 + GLTFLoader r128 */
(function () {
  "use strict";
  var root = document.documentElement;
  var box = document.getElementById("heartBg");
  if (!box || !window.THREE) return;
  var MODEL = "imagenes/corazon.glb";      // GLB CC0 (ver README). Si falla, se usa el corazon procedural.
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = reduce ? 0.45 : 1;           // movimiento reducido = mas lento, nunca congelado
  var PERIOD = 1.25;                       // segundos por latido (lub-dub + pausa)
  var S = null, raf = 0, token = 0;
  var V3 = THREE.Vector3;

  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function g(t, c, w) { var d = (t - c) / w; return Math.exp(-d * d); }
  function beat(t) { var p = (t % PERIOD) / PERIOD; return Math.min(1, g(p, 0.06, 0.035) + 0.7 * g(p, 0.27, 0.04)); }

  // Zona interior donde viven las venas (elipsoide dentro del corazon normalizado, alto ~2.9)
  function inside(p) {
    var x = p.x / 0.62, y = (p.y + 0.2) / 1.1, z = p.z / 0.45;
    return x * x + y * y + z * z < 1;
  }

  function makeEnv(renderer) {
    var c = document.createElement("canvas"); c.width = 512; c.height = 256;
    var x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#cfe3ff"); gr.addColorStop(0.5, "#5b6fae"); gr.addColorStop(1, "#2b1738");
    x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    x.fillStyle = "rgba(255,255,255,.95)"; x.fillRect(60, 40, 90, 50); x.fillRect(330, 30, 110, 40);
    x.fillStyle = "rgba(255,120,170,.75)"; x.fillRect(220, 120, 70, 60);
    x.fillStyle = "rgba(60,200,255,.7)"; x.fillRect(420, 110, 60, 70);
    var tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.encoding = THREE.sRGBEncoding;
    var pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(tex);
    pm.dispose(); tex.dispose();
    return rt;
  }

  // Venas ramificadas tipo neurona. Cada vertice guarda aD = distancia desde la raiz (para el pulso).
  function buildVeins() {
    var rand = rng(11), pos = [], nor = [], idx = [], dist = [], forks = [], base = 0, maxD = 0, count = 0, RAD = 5;
    function rv(s) { return new V3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(s); }
    function branch(p, dir, depth, radius, d0) {
      if (count > 110) return;
      count++;
      var pts = [p.clone()], cur = p.clone(), d = dir.clone(), steps = 9 - depth, step = 0.17 - depth * 0.018, i, tr, nd, np;
      for (i = 0; i < steps; i++) {
        for (tr = 0; tr < 8; tr++) {
          nd = d.clone().add(rv(1.0)).normalize(); np = cur.clone().addScaledVector(nd, step);
          if (inside(np)) { d = nd; cur = np; pts.push(np.clone()); break; }
        }
        if (tr === 8) break;
      }
      if (pts.length < 3) return;
      var curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength(), seg = pts.length * 4;
      var geo = new THREE.TubeGeometry(curve, seg, radius, RAD, false);
      var pa = geo.attributes.position, na = geo.attributes.normal, ring = RAD + 1, k;
      for (k = 0; k < pa.count; k++) {
        pos.push(pa.getX(k), pa.getY(k), pa.getZ(k)); nor.push(na.getX(k), na.getY(k), na.getZ(k));
        dist.push(d0 + len * Math.floor(k / ring) / seg);
      }
      for (k = 0; k < geo.index.count; k++) idx.push(geo.index.getX(k) + base);
      base += pa.count; geo.dispose();
      if (d0 + len > maxD) maxD = d0 + len;
      if (depth < 4) {
        var n = depth < 2 ? 3 : 2, j, f, fp, tan;
        for (j = 0; j < n; j++) {
          f = Math.floor(pts.length * (0.35 + 0.6 * rand())); if (f >= pts.length) f = pts.length - 1;
          fp = pts[f]; tan = curve.getTangent(f / (pts.length - 1));
          forks.push(fp.x, fp.y, fp.z);
          branch(fp, tan.clone().add(rv(1.6)).normalize(), depth + 1, radius * 0.72, d0 + len * f / (pts.length - 1));
        }
      }
    }
    var roots = [[0.0, 0.55, 0.05], [-0.25, 0.4, 0.0], [0.25, 0.4, 0.0], [0.0, 0.3, 0.25], [0.0, 0.3, -0.25], [0.1, 0.0, 0.0]], r;
    for (r = 0; r < roots.length; r++) {
      var rp = new V3(roots[r][0], roots[r][1], roots[r][2]);
      if (inside(rp)) branch(rp, new V3(roots[r][0] * 1.5, -1, roots[r][2] * 1.5).normalize(), 0, 0.03, 0);
    }
    var geo2 = new THREE.BufferGeometry();
    geo2.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo2.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo2.setAttribute("aD", new THREE.Float32BufferAttribute(dist, 1));
    geo2.setIndex(idx);
    var u = { uAge: { value: 9 }, uBeat: { value: 0 }, uMax: { value: Math.max(maxD, 0.5) } };
    var mat = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "attribute float aD; varying float vD; varying vec3 vN; varying vec3 vV;" +
        "void main(){ vD=aD; vN=normalMatrix*normal; vec4 mv=modelViewMatrix*vec4(position,1.0); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }",
      fragmentShader: "uniform float uAge; uniform float uBeat; uniform float uMax; varying float vD; varying vec3 vN; varying vec3 vV;" +
        "void main(){" +
        " float front=uAge/0.75*uMax*1.15; float w=0.17*uMax/2.0+0.08;" +
        " float pulse=exp(-pow((vD-front)/w,2.0))*step(uAge,0.95);" +
        " float t=clamp(vD/uMax,0.0,1.0);" +
        " vec3 base=mix(vec3(0.0,0.15,0.85),vec3(0.8,0.0,0.45),t);" +
        " float lit=clamp(pulse+0.45*uBeat,0.0,1.0);" +
        " vec3 col=mix(base,vec3(0.35,0.95,1.0),lit)*(0.9+1.0*pulse+0.3*uBeat);" +
        " float fr=1.0-abs(dot(normalize(vN),normalize(vV)));" +
        " col+=vec3(0.2,0.6,1.0)*fr*0.25*(0.4+uBeat);" +
        " gl_FragColor=vec4(col,1.0); }"
    });
    var fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.Float32BufferAttribute(forks, 3));
    var fm = new THREE.PointsMaterial({ color: 0x9ff6ff, size: 5, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false });
    var grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo2, mat)); grp.add(new THREE.Points(fg, fm));
    return { group: grp, uniforms: u, fm: fm };
  }

  function colorize(geo, fn) {
    var p = geo.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(), i;
    for (i = 0; i < p.count; i++) { fn(c, p.getX(i), p.getY(i), p.getZ(i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo;
  }
  function tube(pts, r, hex) {
    var curve = new THREE.CatmullRomCurve3(pts.map(function (q) { return new V3(q[0], q[1], q[2]); }));
    return colorize(new THREE.TubeGeometry(curve, 40, r, 14, false), function (c) { c.setHex(hex); });
  }
  // Corazon procedural de respaldo: ventriculos con apex, auriculas, aorta, tronco pulmonar, cava
  function proceduralParts() {
    var RED = 0xb3122f, BLUE = 0x2a4fc4, parts = [], v, ra, la;
    v = new THREE.SphereGeometry(1, 56, 40);
    var p = v.attributes.position, i, y, f;
    for (i = 0; i < p.count; i++) {
      y = p.getY(i);
      if (y < -0.1) { f = 1 - 0.5 * Math.min(1, (-0.1 - y) / 0.9); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
    }
    v.scale(0.74, 1.0, 0.6); v.rotateZ(0.42); v.translate(0.05, -0.45, 0); v.computeVertexNormals();
    colorize(v, function (c, x) { c.setHex(RED).lerp(new THREE.Color(0x5a2a9a), Math.max(0, Math.min(1, (0.1 - x) / 0.9)) * 0.6); });
    parts.push(v);
    ra = new THREE.SphereGeometry(1, 32, 24); ra.scale(0.36, 0.44, 0.34); ra.translate(-0.55, 0.15, 0.1);
    la = new THREE.SphereGeometry(1, 32, 24); la.scale(0.32, 0.34, 0.3); la.translate(0.5, 0.4, -0.2);
    parts.push(colorize(ra, function (c) { c.setHex(BLUE); }), colorize(la, function (c) { c.setHex(RED); }));
    parts.push(tube([[0.1, 0.45, 0.05], [0.12, 0.95, 0.05], [0.28, 1.32, 0], [0.55, 1.2, -0.02], [0.62, 0.8, -0.1]], 0.17, RED));
    parts.push(tube([[0.3, 1.3, 0], [0.3, 1.55, 0]], 0.07, RED), tube([[0.12, 1.1, 0.05], [0.1, 1.5, 0.05]], 0.06, RED));
    parts.push(tube([[-0.05, 0.4, 0.35], [-0.12, 0.85, 0.3], [-0.38, 1.1, 0.12]], 0.13, BLUE));
    parts.push(tube([[-0.38, 1.1, 0.12], [-0.7, 1.0, 0.0]], 0.08, BLUE));
    parts.push(tube([[-0.52, 0.4, 0.0], [-0.52, 1.25, -0.02]], 0.1, BLUE));
    return parts;
  }

  function glassMaterial(opts, rimU) {
    var m = new THREE.MeshPhysicalMaterial({
      map: opts.map || null, normalMap: opts.normalMap || null, vertexColors: !!opts.vertexColors,
      color: opts.map ? new THREE.Color(1.15, 1.0, 1.05) : new THREE.Color(1, 1, 1),
      roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4,
      emissive: 0x25040e, emissiveIntensity: 0.25, transparent: true, opacity: 0.5, depthWrite: false
    });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uBeat = rimU;
      sh.fragmentShader = "uniform float uBeat;\n" + sh.fragmentShader.replace(
        "gl_FragColor = vec4( outgoingLight, diffuseColor.a );",
        "vec3 nn = normalize( vNormal ); float fr = pow( 1.0 - abs( dot( nn, normalize( vViewPosition ) ) ), 2.4 );" +
        " vec3 irid = mix( vec3(0.1,0.55,1.0), vec3(1.0,0.2,0.6), 0.5 + 0.5 * nn.x );" +
        " outgoingLight += irid * fr * ( 0.7 + 0.8 * uBeat );" +
        " gl_FragColor = vec4( outgoingLight, clamp( diffuseColor.a + fr * 0.45, 0.0, 1.0 ) );");
    };
    return m;
  }

  function addShell(group, geo, mat) {
    var back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1a0a2e, side: THREE.BackSide, transparent: true, opacity: 0.35, depthWrite: false }));
    var front = new THREE.Mesh(geo, mat);
    back.renderOrder = 1; front.renderOrder = 2;
    group.add(back); group.add(front);
  }

  function attach(st, tk, shellBuilder) {
    if (S !== st || tk !== token) return;
    var heart = new THREE.Group(), shell = new THREE.Group();
    shellBuilder(shell);
    var veins = buildVeins();
    heart.add(veins.group); heart.add(shell);
    st.scene.add(heart);
    st.heart = heart; st.veins = veins;
  }

  function loadHeart(st, tk) {
    function fallback() {
      attach(st, tk, function (shell) {
        var mat = glassMaterial({ vertexColors: true }, st.rimU);
        proceduralParts().forEach(function (geo) { addShell(shell, geo, mat); });
      });
    }
    if (!THREE.GLTFLoader) { fallback(); return; }
    new THREE.GLTFLoader().load(MODEL, function (gltf) {
      try {
        var mesh = null;
        gltf.scene.traverse(function (o) { if (o.isMesh && !mesh) mesh = o; });
        if (!mesh) throw new Error("sin malla");
        var geo = mesh.geometry.clone(); geo.computeBoundingBox();
        var bb = geo.boundingBox, sz = bb.getSize(new V3()), c = bb.getCenter(new V3()), k = 2.9 / sz.y, om = mesh.material;
        geo.translate(-c.x, -c.y, -c.z); geo.scale(k, k, k);
        var mat = glassMaterial({ map: om.map, normalMap: om.normalMap }, st.rimU);
        attach(st, tk, function (shell) { addShell(shell, geo, mat); });
      } catch (e) { fallback(); }
    }, undefined, fallback);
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
    renderer.outputEncoding = THREE.sRGBEncoding;
    var scene = new THREE.Scene();
    var cam = new THREE.PerspectiveCamera(32, w / h, 0.1, 50);
    cam.position.set(0, 0, 6.2);
    var env = makeEnv(renderer); scene.environment = env.texture;
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    var key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(2, 3, 4); scene.add(key);
    var l1 = new THREE.PointLight(0x35d6ff, 1.6, 14); l1.position.set(-3, 0.5, 2.5); scene.add(l1);
    var l2 = new THREE.PointLight(0xff4f8b, 1.6, 14); l2.position.set(3, -1.5, 2.5); scene.add(l2);

    var cv = document.createElement("canvas"); cv.width = cv.height = 128;
    var cx = cv.getContext("2d"), gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,120,170,.6)"); gr.addColorStop(0.45, "rgba(120,150,255,.22)"); gr.addColorStop(1, "rgba(120,150,255,0)");
    cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
    var halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.z = -0.8; scene.add(halo);

    S = { renderer: renderer, scene: scene, cam: cam, env: env, halo: halo, tex: tex, canvas: canvas, heart: null, veins: null,
      rimU: { value: 0 }, clock: new THREE.Clock(), time: 0 };
    token++;
    loadHeart(S, token);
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
    var t = S.time, b = beat(t), age = ((((t % PERIOD) / PERIOD) - 0.06 + 1) % 1) * PERIOD;
    S.rimU.value = b;
    S.halo.material.opacity = 0.4 + 0.5 * b; S.halo.scale.setScalar(1 + 0.06 * b);
    if (S.heart) {
      var sc = 1 + 0.06 * b; S.heart.scale.set(sc, sc, sc);
      S.heart.rotation.y = Math.sin(t * 0.45) * 0.5;
      S.heart.rotation.x = Math.sin(t * 0.3) * 0.08;
      S.heart.position.y = Math.sin(t * 0.7) * 0.04;
      S.veins.uniforms.uAge.value = age; S.veins.uniforms.uBeat.value = b;
      S.veins.fm.opacity = 0.45 + 0.5 * b; S.veins.fm.size = 4 + 3 * b;
    }
    S.renderer.render(S.scene, S.cam);
  }

  function start() {
    if (raf || document.hidden || root.dataset.theme !== "light") return;
    if (!S) { try { init(); } catch (e) { box.classList.add("heart-fallback"); S = null; return; } }
    S.clock.getDelta(); frame();
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function destroy() {
    stop(); if (!S) return;
    token++;
    S.scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var m = o.material;
        ["map", "normalMap"].forEach(function (k) { if (m[k]) m[k].dispose(); });
        m.dispose();
      }
    });
    S.tex.dispose(); S.env.dispose(); S.renderer.dispose();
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
