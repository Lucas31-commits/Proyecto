(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const themeButton = document.querySelector("#themeToggle");
  const themeIcon = themeButton?.querySelector(".theme-icon");
  const slides = [...document.querySelectorAll("main .slide")];
  const navLinks = [...document.querySelectorAll(".nav [data-section]")];
  const progress = document.querySelector("#readingBar");
  const progressBar = document.querySelector(".reading-progress");

  let savedTheme = null;
  try { savedTheme = localStorage.getItem("tema-v2"); } catch (error) {
    console.warn("No se pudo leer el tema guardado.", error);
  }
  const initialTheme = savedTheme === "dark" ? "dark" : "light";

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    if (themeIcon) themeIcon.textContent = theme === "light" ? "☾" : "☀";
    themeButton?.setAttribute("aria-pressed", String(theme === "light"));
    themeButton?.setAttribute("aria-label", `Cambiar al tema ${theme === "light" ? "oscuro" : "claro"}`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#edf3fb" : "#050711");
  };
  applyTheme(initialTheme);
  themeButton?.addEventListener("click", () => {
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(theme);
    try { localStorage.setItem("tema-v2", theme); } catch (error) {
      console.warn("No se pudo guardar el tema.", error);
    }
  });

  document.querySelectorAll("[data-split]").forEach((title) => {
    title.setAttribute("aria-label", title.textContent.trim());
    const textNodes = [...title.childNodes];
    title.textContent = "";
    textNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            title.appendChild(document.createTextNode(" "));
            return;
          }
          const word = document.createElement("span");
          word.className = "word";
          [...part].forEach((character) => {
            const span = document.createElement("span");
            span.className = "char";
            span.textContent = character;
            word.appendChild(span);
          });
          title.appendChild(word);
        });
      } else {
        title.appendChild(node.cloneNode(true));
      }
    });
  });

  let lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      syncTouch: true,
      syncTouchLerp: 0.12,
      touchMultiplier: 2,
      wheelMultiplier: 1.4
    });
  }

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (matchMedia("(max-width: 900px)").matches) ScrollTrigger.normalizeScroll(true);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    if (!reduceMotion) {
      slides.forEach((slide, index) => {
        const panels = slide.querySelectorAll(".glass, .section-head, .hero-copy, .hero-foot, footer, .security-note");
        if (!panels.length) return;
        const direction = index % 2 ? -1 : 1;
        const reveal = gsap.timeline({
          scrollTrigger: {
            trigger: slide,
            start: "top 84%",
            end: "bottom 16%",
            scrub: 0.3,
            invalidateOnRefresh: true
          }
        });
        let willChangeActive = false;
        const updateWillChange = () => {
          const active = reveal.progress() > 0 && reveal.progress() < 1;
          if (active === willChangeActive) return;
          panels.forEach((panel) => { panel.style.willChange = active ? "transform" : ""; });
          willChangeActive = active;
        };
        reveal.eventCallback("onUpdate", updateWillChange);
        reveal.eventCallback("onComplete", updateWillChange);
        reveal.eventCallback("onReverseComplete", updateWillChange);
        if (index === 0) {
          gsap.set(panels, {
            opacity: 1,
            "--enter-y": "0px",
            "--enter-z": "0px",
            "--enter-x": "0deg",
            "--enter-y-rotate": "0deg",
            "--enter-scale": 1
          });
          reveal.to(panels, {
            opacity: 0,
            "--enter-y": "-24px",
            "--enter-z": "100px",
            "--enter-x": `${direction * 9}deg`,
            "--enter-y-rotate": `${direction * -10}deg`,
            "--enter-scale": 0.94,
            stagger: 0.025,
            duration: 0.32,
            ease: "none"
          }, 0.72);
          return;
        }
        reveal.fromTo(panels, {
          opacity: 0,
          "--enter-y": "36px",
          "--enter-z": "-150px",
          "--enter-x": `${direction * -12}deg`,
          "--enter-y-rotate": `${direction * 12}deg`,
          "--enter-scale": 0.9
        }, {
          opacity: 1,
          "--enter-y": "0px",
          "--enter-z": "0px",
          "--enter-x": "0deg",
          "--enter-y-rotate": "0deg",
          "--enter-scale": 1,
          stagger: 0.045,
          duration: 0.48,
          ease: "none"
        }, 0).to(panels, {
          opacity: 0,
          "--enter-y": "-24px",
          "--enter-z": "100px",
          "--enter-x": `${direction * 9}deg`,
          "--enter-y-rotate": `${direction * -10}deg`,
          "--enter-scale": 0.94,
          stagger: 0.025,
          duration: 0.32,
          ease: "none"
        }, 0.68);
      });
    }
  }

  const scrollToHash = (hash, instant = false) => {
    const id = (hash || "#inicio").replace("#", "");
    const target = document.getElementById(id) || document.getElementById("inicio");
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: instant ? 0 : 0.8 });
    else target.scrollIntoView({ behavior: instant ? "auto" : "smooth", block: "start" });
  };

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      event.preventDefault();
      if (location.hash !== hash) history.pushState(null, "", hash);
      scrollToHash(hash);
    });
  });
  window.addEventListener("popstate", () => scrollToHash(location.hash));
  window.addEventListener("hashchange", () => scrollToHash(location.hash));
  window.addEventListener("load", () => {
    if (location.hash) scrollToHash(location.hash, true);
  });

  const setActiveRoute = (route) => {
    navLinks.forEach((link) => {
      const active = link.dataset.section === route;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };

  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) setActiveRoute(visible.target.dataset.route || visible.target.id);
  }, { threshold: [0.35, 0.55, 0.75] });
  slides.forEach((slide) => observer.observe(slide));

  const updateProgress = () => {
    const height = document.documentElement.scrollHeight - innerHeight;
    const value = height > 0 ? Math.min(1, Math.max(0, scrollY / height)) : 0;
    if (progress) progress.style.transform = `scaleX(${value})`;
    progressBar?.setAttribute("aria-valuenow", String(Math.round(value * 100)));
  };
  if (window.gsap) gsap.ticker.add(updateProgress);
  if (lenis) lenis.on("scroll", updateProgress);

  document.querySelectorAll(".tilt-panel").forEach((panel) => {
    panel.addEventListener("pointermove", (event) => {
      if (reduceMotion) return;
      const rect = panel.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      panel.style.setProperty("--tilt-x", `${(x - 0.5) * 7}deg`);
      panel.style.setProperty("--tilt-y", `${(0.5 - y) * 5}deg`);
      panel.style.setProperty("--glow-x", `${x * 100}%`);
      panel.style.setProperty("--glow-y", `${y * 100}%`);
    });
    panel.addEventListener("pointerleave", () => {
      panel.style.setProperty("--tilt-x", "0deg");
      panel.style.setProperty("--tilt-y", "0deg");
    });
    panel.addEventListener("pointerup", () => {
      panel.style.setProperty("--tilt-x", "0deg");
      panel.style.setProperty("--tilt-y", "0deg");
    });
  });

  document.querySelectorAll(".magnetic").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      if (reduceMotion || event.pointerType === "touch") return;
      const rect = button.getBoundingClientRect();
      button.style.transform = `translate(${(event.clientX - rect.left - rect.width / 2) * 0.12}px, ${(event.clientY - rect.top - rect.height / 2) * 0.12}px)`;
    });
    button.addEventListener("pointerleave", () => { button.style.transform = ""; });
    button.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.style.cssText = `position:absolute;width:140px;height:140px;border-radius:50%;left:${event.clientX - rect.left - 70}px;top:${event.clientY - rect.top - 70}px;background:rgba(255,255,255,.28);transform:scale(0);pointer-events:none`;
      button.style.position = "relative";
      button.style.overflow = "hidden";
      button.appendChild(ripple);
      if (ripple.animate) ripple.animate([{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1)", opacity: 0 }], { duration: 550, easing: "ease-out" }).finished.then(() => ripple.remove());
      else ripple.remove();
    });
  });

  if (!reduceMotion && matchMedia("(pointer:fine)").matches) {
    const cursor = document.querySelector("#cursor");
    const trail = document.querySelector("#cursorTrail");
    let x = 0, y = 0, tx = 0, ty = 0;
    addEventListener("pointermove", (event) => {
      x = event.clientX;
      y = event.clientY;
      if (cursor) {
        cursor.classList.add("active");
        cursor.style.left = `${x}px`;
        cursor.style.top = `${y}px`;
      }
      trail?.classList.add("active");
    });
    const follow = (time, deltaTime = 16.67) => {
      const factor = 1 - Math.pow(0.84, Math.min(deltaTime, 50) / 16.67);
      tx += (x - tx) * factor;
      ty += (y - ty) * factor;
      if (trail) {
        trail.style.left = `${tx}px`;
        trail.style.top = `${ty}px`;
      }
    };
    if (window.gsap) gsap.ticker.add(follow);
    document.querySelectorAll("a,button,.glass").forEach((element) => {
      element.addEventListener("pointerenter", () => trail?.classList.add("hovering"));
      element.addEventListener("pointerleave", () => trail?.classList.remove("hovering"));
    });
  }

  const lightbox = document.querySelector("#lightbox");
  const lightboxImage = document.querySelector("#lightboxImage");
  const lightboxCaption = document.querySelector("#lightboxCaption");
  const openPhoto = (trigger) => {
    const image = trigger.querySelector("img");
    if (!image || !lightbox || !lightboxImage || !lightboxCaption) return;
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = image.alt;
    lightbox.showModal();
  };
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    let trigger = event.target.closest(".photo-trigger");
    if (!trigger && event.target.closest(".equipment-grid")) {
      trigger = [...document.querySelectorAll(".photo-trigger")].find((candidate) => {
        const rect = candidate.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right &&
          event.clientY >= rect.top && event.clientY <= rect.bottom;
      });
    }
    if (trigger) openPhoto(trigger);
  });
  document.querySelector("#lightboxClose")?.addEventListener("click", () => lightbox?.close());
  lightbox?.addEventListener("click", (event) => { if (event.target === lightbox) lightbox.close(); });

  const canvas = document.querySelector("#scene3d");
  let renderer = null;
  let resizeScene = () => {};
  if (canvas && window.THREE) {
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: devicePixelRatio < 2 });
    } catch (error) {
      console.error("No se pudo iniciar la escena WebGL.", error);
    }
  }

  if (renderer) {
    const mobile = matchMedia("(max-width: 900px)").matches;
    const basePixelRatio = Math.min(devicePixelRatio, mobile ? 1.25 : 1.6);
    let currentPixelRatio = basePixelRatio;
    let targetPixelRatio = basePixelRatio;
    renderer.setPixelRatio(currentPixelRatio);
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(root.dataset.theme === "light" ? 0xd9e5f5 : 0x050711, 0.019);
    const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 150);
    const cameraPosition = new THREE.Vector3();
    const lookAheadPosition = new THREE.Vector3();
    const cameraPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 14),
      new THREE.Vector3(0.7, 0.15, 5),
      new THREE.Vector3(1.15, -0.25, -5),
      new THREE.Vector3(0.4, 0.2, -15),
      new THREE.Vector3(-0.7, 0.1, -25),
      new THREE.Vector3(-0.4, -0.2, -35),
      new THREE.Vector3(0.2, 0.05, -45)
    ]);

    const ambient = new THREE.AmbientLight(0x91baff, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(0x5fffd1, 2.4, 24);
    keyLight.position.set(-4, 4, 8);
    scene.add(keyLight);
    const magentaLight = new THREE.PointLight(0xed64d6, 2, 22);
    magentaLight.position.set(5, -2, -16);
    scene.add(magentaLight);

    const palette = [0x65f5c5, 0x72a8ff, 0xef86da];
    const makeMaterial = (color, emissive = color, metalness = 0.62, roughness = 0.28) => new THREE.MeshStandardMaterial({
      color, emissive, emissiveIntensity: 0.48, metalness, roughness
    });

    const addChip = (parent) => {
      const group = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 0.28), makeMaterial(0x15243a, 0x123c3c));
      group.add(body);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.18), makeMaterial(0x65f5c5, 0x65f5c5, 0.3, 0.2));
      core.position.z = 0.22;
      group.add(core);
      const pinMaterial = makeMaterial(0xa6c8d1, 0x28444c, 0.8, 0.24);
      for (let side = -1; side <= 1; side += 2) {
        for (let i = -3; i <= 3; i += 1) {
          const pinX = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.08), pinMaterial);
          pinX.position.set(i * 0.18, side * 0.78, 0.02);
          group.add(pinX);
          const pinY = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.08), pinMaterial);
          pinY.position.set(side * 0.78, i * 0.18, 0.02);
          group.add(pinY);
        }
      }
      parent.add(group);
      return group;
    };

    const addAtom = (parent) => {
      const group = new THREE.Group();
      group.add(new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), makeMaterial(0x85e8ff, 0x198bff, 0.25, 0.16)));
      [[0.35, 0.05, 0.1], [1.32, 1.02, -0.24], [0.92, 0.56, 1.3]].forEach((rotation, index) => {
        const orbit = new THREE.Mesh(
          new THREE.TorusGeometry(1.34 + index * 0.05, 0.018, 8, 96),
          makeMaterial(palette[index], palette[index], 0.45, 0.22)
        );
        orbit.rotation.set(rotation[0], rotation[1], rotation[2]);
        group.add(orbit);
        const electron = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), makeMaterial(palette[index]));
        electron.position.set(Math.cos(index * 2.1) * 1.34, Math.sin(index * 2.1) * 0.68, Math.sin(index * 2.1) * 0.9);
        group.add(electron);
      });
      parent.add(group);
      return group;
    };

    const addGear = (parent) => {
      const group = new THREE.Group();
      const metal = makeMaterial(0x263953, 0x164050, 0.82, 0.24);
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.15, 12, 48), metal);
      group.add(gear);
      const center = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 24), makeMaterial(0x72a8ff, 0x386bd4));
      center.rotation.x = Math.PI / 2;
      group.add(center);
      for (let i = 0; i < 12; i += 1) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), metal);
        const angle = (i / 12) * Math.PI * 2;
        tooth.position.set(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9, 0);
        tooth.rotation.z = angle;
        group.add(tooth);
      }
      const second = gear.clone();
      second.scale.setScalar(0.55);
      second.position.set(1.05, -0.8, 0.08);
      group.add(second);
      parent.add(group);
      return group;
    };

    const addLaptop = (parent, scale = 1) => {
      const group = new THREE.Group();
      const metal = makeMaterial(0x637997, 0x163543, 0.82, 0.24);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 1.15), metal);
      base.position.y = -0.45;
      group.add(base);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.16, 0.09), metal);
      screen.position.set(0, 0.14, -0.52);
      screen.rotation.x = -0.12;
      group.add(screen);
      const display = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.91), makeMaterial(0x091b2b, 0x167b78, 0.2, 0.18));
      display.position.set(0, 0.16, -0.465);
      display.rotation.x = -0.12;
      group.add(display);
      const keyboard = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.015, 0.42), makeMaterial(0x213248, 0x15353c, 0.55, 0.32));
      keyboard.position.set(0, -0.39, 0.16);
      group.add(keyboard);
      group.scale.setScalar(scale);
      parent.add(group);
      return group;
    };

    const slidesForStations = slides.length ? slides : [document.querySelector("#inicio")].filter(Boolean);
    const stations = slidesForStations.map((slide, index) => {
      const group = new THREE.Group();
      const progressAtStation = index / Math.max(1, slidesForStations.length - 1);
      const routePosition = cameraPath.getPoint(progressAtStation);
      const tangent = cameraPath.getTangent(progressAtStation).normalize();
      group.position.copy(routePosition).addScaledVector(tangent, 4.8);
      const sideOffset = index === 0 ? 6.8 : 3.8;
      group.position.x += index % 2 ? -sideOffset : sideOffset;
      group.position.y += index === 0 ? -1.4 : (index % 3 === 0 ? 0.8 : -0.45);
      const model = slide.id === "comunidad" || slide.id === "creditos"
        ? addAtom(group)
        : slide.id === "equipos"
          ? (() => {
            const devices = new THREE.Group();
            addLaptop(devices, 0.6).position.x = -1.02;
            addLaptop(devices, 0.6).position.x = 0;
            addLaptop(devices, 0.6).position.x = 1.02;
            group.add(devices);
            return devices;
          })()
          : slide.id === "proceso" || slide.id === "recomendaciones"
            ? addGear(group)
            : addChip(group);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.012, 8, 120),
        new THREE.MeshBasicMaterial({ color: palette[index % palette.length], transparent: true, opacity: index === 0 ? 0.3 : 0.5 })
      );
      halo.rotation.x = Math.PI * 0.36;
      group.add(halo);
      group.scale.setScalar(0.78);
      scene.add(group);
      return { group, model, halo, index };
    });

    const count = mobile ? 1800 : 4200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const colorChoices = palette.map((color) => new THREE.Color(color));
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 38;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 2] = 18 - Math.random() * 76;
      const color = colorChoices[Math.floor(Math.random() * colorChoices.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector2(2, 2) },
        uSpeed: { value: 0 },
        uSize: { value: mobile ? 2.6 : 3.2 }
      },
      vertexShader: `
        varying vec3 vColor;
        varying float vGlow;
        uniform vec2 uMouse;
        uniform float uSpeed;
        uniform float uSize;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vec4 projected = projectionMatrix * mvPosition;
          vec2 point = projected.xy / projected.w;
          vec2 away = point - uMouse;
          float force = exp(-dot(away, away) * 34.0);
          point += normalize(away + vec2(0.0001)) * force * 0.055;
          mvPosition.z -= uSpeed * 1.8;
          projected = projectionMatrix * mvPosition;
          projected.xy = point * projected.w;
          gl_Position = projected;
          gl_PointSize = uSize * (1.0 + uSpeed * 2.0) * (32.0 / max(18.0, -mvPosition.z));
          vGlow = 0.48 + force * 0.52;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vGlow;
        void main() {
          float radius = length(gl_PointCoord - 0.5);
          float core = smoothstep(0.5, 0.04, radius);
          float glow = smoothstep(0.5, 0.1, radius) * 0.42;
          gl_FragColor = vec4(vColor * (0.62 + glow * 1.2), (core + glow) * vGlow);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    const composer = window.THREE.EffectComposer && window.THREE.UnrealBloomPass && window.THREE.ShaderPass
      ? new THREE.EffectComposer(renderer)
      : null;
    let rgbPass = null;
    let bloomPass = null;
    if (composer) {
      composer.addPass(new THREE.RenderPass(scene, camera));
      rgbPass = new THREE.ShaderPass({
        uniforms: {
          tDiffuse: { value: null },
          amount: { value: 0.0012 },
          resolution: { value: new THREE.Vector2(innerWidth, innerHeight) }
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float amount;
          uniform vec2 resolution;
          varying vec2 vUv;
          void main() {
            vec2 shift = vec2(amount, 0.0);
            float r = texture2D(tDiffuse, vUv + shift).r;
            float g = texture2D(tDiffuse, vUv).g;
            float b = texture2D(tDiffuse, vUv - shift).b;
            gl_FragColor = vec4(r, g, b, texture2D(tDiffuse, vUv).a);
          }
        `
      });
      composer.addPass(rgbPass);
      bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(innerWidth, innerHeight),
        mobile ? 0.58 : 0.78,
        0.64,
        0.58
      );
      composer.addPass(bloomPass);
    }

    let pointerX = 2;
    let pointerY = 2;
    let pointerTargetX = 2;
    let pointerTargetY = 2;
    let scrollVelocity = 0;
    let scrollSpeed = 0;
    let lastScrollY = scrollY;
    let targetProgress = 0;
    let cameraProgress = 0;
    let scrollStops = [0, 1];

    const setPointer = (event) => {
      pointerTargetX = (event.clientX / innerWidth) * 2 - 1;
      pointerTargetY = 1 - (event.clientY / innerHeight) * 2;
    };
    addEventListener("pointermove", setPointer, { passive: true });

    if (lenis) {
      lenis.on("scroll", ({ velocity }) => {
        scrollVelocity = Math.min(1, Math.abs(velocity) / 160);
      });
    }

    const updateScrollStops = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      scrollStops = [0, ...slides.slice(1, -1).map((slide) => {
        const top = slide.getBoundingClientRect().top + scrollY;
        return THREE.MathUtils.clamp(top / maxScroll, 0, 1);
      }), 1];
      if (scrollStops.length !== stations.length) {
        scrollStops = stations.map((_, index) => index / Math.max(1, stations.length - 1));
      }
    };
    const mapScrollToPath = (value) => {
      for (let index = 0; index < scrollStops.length - 1; index += 1) {
        if (value <= scrollStops[index + 1] || index === scrollStops.length - 2) {
          const range = Math.max(0.0001, scrollStops[index + 1] - scrollStops[index]);
          return (index + THREE.MathUtils.clamp((value - scrollStops[index]) / range, 0, 1)) / (scrollStops.length - 1);
        }
      }
      return 1;
    };

    if (window.ScrollTrigger) {
      const cameraScroll = { progress: 0 };
      gsap.to(cameraScroll, {
        progress: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.querySelector("#main"),
          start: "top top",
          end: "bottom bottom",
          scrub: 0.3,
          invalidateOnRefresh: true,
          onUpdate: () => {
            targetProgress = mapScrollToPath(cameraScroll.progress);
          }
        }
      });
      ScrollTrigger.addEventListener("refresh", updateScrollStops);
      updateScrollStops();
      ScrollTrigger.refresh();
    } else {
      updateScrollStops();
    }

    const updateTheme = () => {
      scene.fog.color.set(root.dataset.theme === "light" ? 0xd9e5f5 : 0x050711);
      ambient.color.set(root.dataset.theme === "light" ? 0x7898cc : 0x91baff);
    };
    themeButton?.addEventListener("click", updateTheme);

    const clock = new THREE.Clock();
    const baseBloomStrength = bloomPass ? bloomPass.strength : 0;
    let targetBloomStrength = baseBloomStrength;
    let postProcessingScale = 1;
    let targetPostProcessingScale = 1;
    let currentParticleCount = count;
    let targetParticleCount = count;
    let fpsElapsed = 0;
    let fpsFrames = 0;
    let qualityLevel = 0;
    let pixelRatioStepElapsed = 0;
    let currentBloomStrength = baseBloomStrength;
    const render = (time, deltaTime = 16.67) => {
      const deltaSeconds = Math.min(Math.max(deltaTime / 1000, 0.001), 0.05);
      const frameScale = deltaSeconds * 60;
      const elapsed = clock.getElapsedTime();
      const idleFactor = reduceMotion ? 0 : 1;
      const cameraSmoothing = 1 - Math.pow(1 - 0.075, frameScale);
      const speedSmoothing = 1 - Math.pow(1 - 0.12, frameScale);
      const pointerSmoothing = 1 - Math.pow(1 - 0.08, frameScale);
      const qualitySmoothing = 1 - Math.exp(-deltaSeconds * 2);

      fpsElapsed += deltaSeconds;
      fpsFrames += 1;
      if (fpsElapsed >= 1) {
        const fps = fpsFrames / fpsElapsed;
        if (fps < 45 && qualityLevel < 2) {
          qualityLevel += 1;
          targetParticleCount = Math.floor(count * (qualityLevel === 1 ? 0.85 : 0.65));
          targetPixelRatio = Math.max(0.9, basePixelRatio * (qualityLevel === 1 ? 0.9 : 0.78));
          targetBloomStrength = baseBloomStrength * (qualityLevel === 1 ? 0.82 : 0.62);
          targetPostProcessingScale = qualityLevel === 1 ? 0.8 : 0.6;
        }
        fpsElapsed = 0;
        fpsFrames = 0;
      }

      currentParticleCount += (targetParticleCount - currentParticleCount) * qualitySmoothing;
      particleGeometry.setDrawRange(0, Math.floor(currentParticleCount));
      postProcessingScale += (targetPostProcessingScale - postProcessingScale) * qualitySmoothing;
      currentBloomStrength += (targetBloomStrength - currentBloomStrength) * qualitySmoothing;
      if (bloomPass) bloomPass.strength = currentBloomStrength;

      pixelRatioStepElapsed += deltaSeconds;
      if (pixelRatioStepElapsed >= 0.15 && currentPixelRatio - targetPixelRatio > 0.02) {
        currentPixelRatio = Math.max(targetPixelRatio, currentPixelRatio - 0.08);
        renderer.setPixelRatio(currentPixelRatio);
        renderer.setSize(innerWidth, innerHeight);
        if (composer) composer.setSize(innerWidth, innerHeight);
        pixelRatioStepElapsed = 0;
      }

      if (!window.ScrollTrigger) {
        const currentScrollY = scrollY;
        const scrollDistance = Math.abs(currentScrollY - lastScrollY);
        if (scrollDistance > 0) scrollVelocity = Math.min(1, scrollDistance / (deltaSeconds * 1000) * 0.18);
        lastScrollY = currentScrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
        targetProgress = mapScrollToPath(currentScrollY / maxScroll);
      }

      cameraProgress += (targetProgress - cameraProgress) * (reduceMotion ? 1 : cameraSmoothing);
      scrollSpeed += (scrollVelocity - scrollSpeed) * speedSmoothing;
      scrollVelocity *= Math.pow(0.94, frameScale);
      pointerX += (pointerTargetX - pointerX) * pointerSmoothing;
      pointerY += (pointerTargetY - pointerY) * pointerSmoothing;
      particleMaterial.uniforms.uTime.value = elapsed;
      particleMaterial.uniforms.uMouse.value.set(pointerX, pointerY);
      particleMaterial.uniforms.uSpeed.value = scrollSpeed;

      cameraPath.getPoint(cameraProgress, cameraPosition);
      cameraPath.getPoint(Math.min(1, cameraProgress + 0.035), lookAheadPosition);
      camera.position.copy(cameraPosition);
      camera.lookAt(lookAheadPosition);
      camera.fov = 56 - cameraProgress * 9 + scrollSpeed * 1.2;
      camera.updateProjectionMatrix();
      camera.rotation.z = Math.sin(elapsed * 0.12) * 0.007 * idleFactor;

      stations.forEach(({ group, model, halo, index }) => {
        model.rotation.y += 0.0025 * frameScale * idleFactor;
        model.rotation.x = Math.sin(elapsed * 0.48 + index) * 0.07 * idleFactor;
        model.position.y = Math.sin(elapsed * 0.7 + index * 1.4) * 0.12 * idleFactor;
        halo.rotation.z += 0.0018 * frameScale * idleFactor;
        group.rotation.z = Math.sin(elapsed * 0.22 + index) * 0.04 * idleFactor;
      });
      particles.rotation.z = Math.sin(elapsed * 0.035) * 0.012 * idleFactor;
      if (rgbPass) rgbPass.uniforms.amount.value = (0.0012 + scrollSpeed * 0.014) * postProcessingScale;
      if (root.dataset.theme === "light") return;
      if (composer) composer.render();
      else renderer.render(scene, camera);
    };
    if (window.gsap) gsap.ticker.add(render);
    else renderer.render(scene, camera);

    resizeScene = () => {
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
      if (composer) composer.setSize(innerWidth, innerHeight);
      if (rgbPass) rgbPass.uniforms.resolution.value.set(innerWidth, innerHeight);
      updateScrollStops();
    };
  }

  updateProgress();
  const refreshLayout = () => {
    resizeScene();
    if (window.ScrollTrigger) {
      ScrollTrigger.normalizeScroll(matchMedia("(max-width: 900px)").matches);
      ScrollTrigger.refresh();
    }
  };
  addEventListener("resize", refreshLayout, { passive: true });
  addEventListener("orientationchange", refreshLayout, { passive: true });
  addEventListener("load", () => {
    const hideLoader = () => document.querySelector("#loader")?.classList.add("is-hidden");
    if (window.gsap) gsap.delayedCall(reduceMotion ? 0.1 : 0.9, hideLoader);
    else hideLoader();
  });
})();
