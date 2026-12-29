const profileWrap = document.querySelector(".profile-wrap");
const profileStage = profileWrap?.querySelector(".profile-3d-stage");
const profileCard = profileStage?.querySelector(".profile-id-card");

if (profileWrap && profileStage && profileCard) {
  const front = profileCard.querySelector(".profile-photo-front");
  const back = profileCard.querySelector(".profile-id-back");
  const photoButton = profileCard.querySelector("#open-profile-photo");
  let flipped = false;

  function setFlipped(next) {
    flipped = next;
    profileCard.classList.toggle("is-flipped", flipped);
    profileWrap.classList.toggle("is-back", flipped);
    back?.setAttribute("aria-hidden", String(!flipped));
    front?.setAttribute("aria-hidden", String(flipped));
    if (front)
      front.tabIndex =
        flipped || profileWrap.classList.contains("profile-3d-ready") ? -1 : 0;
    if (photoButton)
      photoButton.tabIndex =
        flipped && !profileWrap.classList.contains("profile-3d-ready") ? 0 : -1;
    profileWrap.dispatchEvent(
      new CustomEvent("profileflip", { detail: { flipped } }),
    );
  }

  front?.addEventListener("click", () => setFlipped(true));
  back?.addEventListener("click", (event) => {
    if (!event.target.closest("button")) setFlipped(false);
  });
  back?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setFlipped(false);
  });

  function useStaticCard() {
    profileWrap.classList.add("profile-static-flip");
    profileWrap.addEventListener("profileflip", () => {
      profileCard.style.transform = flipped ? "rotateY(180deg)" : "";
    });
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    useStaticCard();
  } else {
    enhanceProfileCard({
      isFlipped: () => flipped,
      setFlipped,
      photoButton,
    }).catch((error) => {
      useStaticCard();
      console.warn(
        "Kartu 3D tidak tersedia; kartu biasa tetap ditampilkan.",
        error,
      );
    });
  }
}

async function enhanceProfileCard({ isFlipped, setFlipped, photoButton }) {
  const hero = profileWrap.closest(".hero");
  if (!hero) throw new Error("Area hero tidak ditemukan.");
  const [THREE, portrait, logo] = await Promise.all([
    import("three"),
    loadImage("asset/person.png"),
    loadImage("asset/logo.png"),
  ]);
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = "profile-webgl-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");

  const hit = document.createElement("div");
  hit.className = "profile-webgl-hit";
  hit.setAttribute("role", "button");
  hit.tabIndex = 0;
  hit.setAttribute("aria-label", "Balik kartu foto Faisal Djukiro");
  const zoom = document.createElement("button");
  zoom.className = "profile-webgl-zoom";
  zoom.type = "button";
  zoom.textContent = "Perbesar foto";
  zoom.addEventListener("pointerdown", (event) => event.stopPropagation());
  zoom.addEventListener("click", (event) => {
    event.stopPropagation();
    photoButton?.click();
  });
  hit.append(zoom);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 3000);
  const cardGroup = new THREE.Group();
  scene.add(cardGroup);
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const light = new THREE.DirectionalLight(0xccefff, 2);
  light.position.set(-250, 380, 650);
  scene.add(light);
  const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.9);
  rimLight.position.set(300, -120, -160);
  scene.add(rimLight);

  const baseWidth = profileCard.offsetWidth;
  const baseHeight = profileCard.offsetHeight;
  if (!baseWidth || !baseHeight)
    throw new Error("Ukuran kartu belum tersedia.");
  const depth = 8;
  const bodyShape = roundedShape(THREE, baseWidth - 3, baseHeight - 3, 20);
  const slot = new THREE.Path();
  const slotCenterY =
    baseHeight / 2 - (baseHeight * 0.028 + (13.5 * baseWidth) / 640);
  slot.absellipse(
    0,
    slotCenterY,
    (64 * baseWidth) / 640,
    (10.5 * baseWidth) / 640,
    0,
    Math.PI * 2,
    true,
  );
  bodyShape.holes.push(slot);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 2,
      bevelSize: 1.5,
      bevelSegments: 3,
    }),
    new THREE.MeshPhysicalMaterial({
      color: 0xe8f0f3,
      metalness: 0.12,
      roughness: 0.38,
      clearcoat: 0.7,
    }),
  );
  body.position.z = -depth / 2;
  cardGroup.add(body);
  // Gunakan bentuk yang sama untuk badan dan kedua muka agar lubang tetap
  // terbuka secara fisik ketika ring terlihat dari depan, samping, atau belakang.
  const faceGeometry = new THREE.ShapeGeometry(bodyShape, 24);
  const facePositions = faceGeometry.getAttribute("position");
  const faceUvs = faceGeometry.getAttribute("uv");
  for (let index = 0; index < facePositions.count; index++) {
    faceUvs.setXY(
      index,
      (facePositions.getX(index) + baseWidth / 2) / baseWidth,
      (facePositions.getY(index) + baseHeight / 2) / baseHeight,
    );
  }
  faceUvs.needsUpdate = true;
  const frontMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
  });
  const backMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
  });
  const frontFace = new THREE.Mesh(faceGeometry, frontMaterial);
  frontFace.position.z = depth / 2 + 2.2;
  const backFace = new THREE.Mesh(faceGeometry, backMaterial);
  backFace.position.z = -depth / 2 - 2.2;
  backFace.rotation.y = Math.PI;
  cardGroup.add(frontFace, backFace);

  // Garis cahaya mengikuti bentuk kartu 3D, termasuk saat kartu ditarik atau dibalik.
  const borderPoints = bodyShape.getPoints(10);
  if (borderPoints[0].distanceTo(borderPoints[borderPoints.length - 1]) < 0.01)
    borderPoints.pop();
  const borderCurve = new THREE.CatmullRomCurve3(
    borderPoints.map((point) => new THREE.Vector3(point.x, point.y, 0)),
    true,
    "centripetal",
  );
  const borderSegments = 160;
  const borderSides = 5;
  const borderGeometry = new THREE.TubeGeometry(
    borderCurve,
    borderSegments,
    1.35,
    borderSides,
    true,
  );
  const borderColors = new THREE.BufferAttribute(
    new Float32Array(borderGeometry.getAttribute("position").count * 3),
    3,
  );
  borderGeometry.setAttribute("color", borderColors);
  const borderMaterial = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const frontBorder = new THREE.Mesh(borderGeometry, borderMaterial);
  const backBorder = new THREE.Mesh(borderGeometry, borderMaterial);
  frontBorder.position.z = depth / 2 + 2.8;
  backBorder.position.z = -depth / 2 - 2.8;
  cardGroup.add(frontBorder, backBorder);
  const borderBase = new THREE.Color(0x3887a3);
  const borderAccent = new THREE.Color(0x2dd4bf);
  const borderHighlight = new THREE.Color(0xe5fdff);
  const borderColor = new THREE.Color();

  function updateCardBorder(time) {
    const phase = (time * 0.000125) % 1;
    for (let segment = 0; segment <= borderSegments; segment++) {
      const distance = Math.abs(segment / borderSegments - phase);
      const wrapped = Math.min(distance, 1 - distance);
      const glow = Math.exp(-Math.pow(wrapped / 0.09, 2));
      const highlight = Math.exp(-Math.pow(wrapped / 0.025, 2));
      borderColor
        .copy(borderBase)
        .lerp(borderAccent, glow)
        .lerp(borderHighlight, highlight * 0.9);
      for (let side = 0; side <= borderSides; side++) {
        borderColors.setXYZ(
          segment * (borderSides + 1) + side,
          borderColor.r,
          borderColor.g,
          borderColor.b,
        );
      }
    }
    borderColors.needsUpdate = true;
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(17, 2.7, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0xc8e4ef,
      metalness: 0.8,
      roughness: 0.24,
    }),
  );
  ring.rotation.y = Math.PI / 2 - 0.7;
  ring.position.set(0, baseHeight / 2 - 6, 0);
  cardGroup.add(ring);

  const clasp = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedShape(THREE, 38, 26, 5), {
      depth: 8,
      bevelEnabled: true,
      bevelThickness: 1.5,
      bevelSize: 1,
      bevelSegments: 2,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xb7cbd2,
      metalness: 0.72,
      roughness: 0.25,
    }),
  );
  clasp.position.set(0, baseHeight / 2 + 25, -depth / 2);
  cardGroup.add(clasp);
  const ropeAttachment = new THREE.Vector3(0, baseHeight / 2 + 25, 0);
  const ropeWorldPosition = new THREE.Vector3();

  const strapMaterial = new THREE.MeshBasicMaterial({
    map: makeStrapTexture(THREE),
    side: THREE.DoubleSide,
  });
  const ropes = [0].map((side) => ({
    side,
    ...makeStrapMesh(THREE, strapMaterial),
    bend: 0,
    bendVelocity: 0,
  }));
  ropes.forEach(({ mesh }) => scene.add(mesh));

  const isSmallScreen = window.innerWidth <= 576;
  const motion = {
    x: isSmallScreen ? 12 : 26,
    y: -Math.min(
      isSmallScreen ? 520 : 700,
      baseHeight + (isSmallScreen ? 130 : 190),
    ),
    vx: 0,
    vy: 0,
    angle: isSmallScreen ? -0.08 : -0.14,
    spin: 0,
    releaseAge: Infinity,
    drag: null,
  };
  const hover = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let overhang = 0;
  let baseX = 0;
  let baseY = 0;
  let cardWidth = baseWidth;
  let cardHeight = baseHeight;
  let visible = false;
  let frame = 0;
  let lastTime = 0;
  let flipAngle = 0;
  let tiltAngle = 0;
  let suppressClickUntil = 0;
  let introElapsed = 0;

  function refreshTextures() {
    frontMaterial.map?.dispose();
    backMaterial.map?.dispose();
    frontMaterial.map = makeFaceTexture(
      THREE,
      portrait,
      logo,
      cardWidth,
      cardHeight,
      false,
    );
    backMaterial.map = makeFaceTexture(
      THREE,
      portrait,
      logo,
      cardWidth,
      cardHeight,
      true,
    );
    frontMaterial.needsUpdate = true;
    backMaterial.needsUpdate = true;
  }

  function anchor(side) {
    return {
      x: baseX + side * Math.min(70, cardWidth * 0.23),
      y: Math.min(height / 2 - 6, baseY + cardHeight / 2 + overhang - 6),
    };
  }

  function ringEnd() {
    // Ambil titik pengait dari transformasi kartu yang sesungguhnya. Saat sisi
    // belakang menghadap kamera, rotasi Y membalik arah putar ujung atas.
    cardGroup.position.set(baseX + motion.x, baseY - motion.y, 0);
    cardGroup.rotation.set(tiltAngle, flipAngle, motion.angle);
    cardGroup.updateMatrixWorld(true);
    ropeWorldPosition.copy(ropeAttachment).applyMatrix4(cardGroup.matrixWorld);
    return {
      x: ropeWorldPosition.x,
      y: ropeWorldPosition.y,
    };
  }

  function resetRopes() {
    const end = ringEnd();
    ropes.forEach((rope) => {
      rope.bend = rope.bendVelocity = 0;
      const start = anchor(rope.side);
      const count = rope.points.length - 1;
      rope.length =
        (Math.hypot(end.x - start.x, end.y - start.y) / count) * 1.012;
      rope.points.forEach((point, index) => {
        const t = index / count;
        point.x = point.px = start.x + (end.x - start.x) * t;
        point.y = point.py =
          start.y + (end.y - start.y) * t - Math.sin(Math.PI * t) * 4;
      });
      updateStrapMesh(rope, motion.angle, flipAngle);
    });
  }

  function resize() {
    const nextWidth = profileCard.offsetWidth;
    const nextHeight = profileCard.offsetHeight;
    if (!nextWidth || !nextHeight) return;
    const changed =
      Math.abs(nextWidth - cardWidth) > 2 ||
      Math.abs(nextHeight - cardHeight) > 2;
    cardWidth = nextWidth;
    cardHeight = nextHeight;
    overhang = window.innerWidth <= 576 ? 190 : 235;
    const heroRect = hero.getBoundingClientRect();
    const stageRect = profileStage.getBoundingClientRect();
    width = window.innerWidth;
    height = hero.offsetHeight;
    baseX = stageRect.left + cardWidth / 2 - width / 2;
    baseY = height / 2 - (stageRect.top - heroRect.top + cardHeight / 2);
    renderer.setSize(width, height, false);
    Object.assign(renderer.domElement.style, {
      width: `${width}px`,
      height: `${height}px`,
      top: "0px",
      left: `${-heroRect.left}px`,
    });
    camera.aspect = width / height;
    camera.position.set(
      0,
      0,
      height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))),
    );
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, 0);
    cardGroup.scale.set(cardWidth / baseWidth, cardHeight / baseHeight, 1);
    if (changed || !frontMaterial.map) refreshTextures();
    resetRopes();
    render();
  }

  function updateRopes(dt) {
    const end = ringEnd();
    ropes.forEach((rope) => {
      const points = rope.points;
      const start = anchor(rope.side);
      const last = points.length - 1;
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const distance = Math.hypot(dx, dy) || 1;
      const normalX = -dy / distance;
      const normalY = dx / distance;
      const targetBend = THREE.MathUtils.clamp(
        motion.vx * 0.07 + motion.spin * 12,
        -55,
        55,
      );
      const steps = Math.max(1, Math.ceil(dt / 0.016));
      const step = dt / steps;
      for (let index = 0; index < steps; index++) {
        rope.bendVelocity +=
          ((targetBend - rope.bend) * 22 - rope.bendVelocity * 4.2) * step;
        rope.bend += rope.bendVelocity * step;
      }
      for (let index = 1; index < last; index++) {
        const t = index / last;
        const point = points[index];
        const bow = Math.sin(Math.PI * t);
        point.x = start.x + dx * t + normalX * rope.bend * bow;
        point.y = start.y + dy * t + normalY * rope.bend * bow - 7 * bow;
      }
      points[0].x = start.x;
      points[0].y = start.y;
      points[last].x = end.x;
      points[last].y = end.y;
      strapMaterial.map.repeat.y = Math.max(1, distance / 230);
      updateStrapMesh(rope, motion.angle, flipAngle);
    });
  }

  function render(time = performance.now()) {
    const hitAngle = -motion.angle * Math.cos(flipAngle);
    hit.style.transform = `translate3d(${motion.x}px, ${motion.y}px, 0) rotate(${hitAngle}rad)`;
    updateCardBorder(time);
    renderer.render(scene, camera);
  }

  function animate(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((time - (lastTime || time)) / 1000, 0.25);
    lastTime = time;
    if (!motion.drag) {
      introElapsed += dt;
      motion.releaseAge += dt;
      const settling = introElapsed < 5 || motion.releaseAge < 3.5;
      const idleX = settling ? 0 : Math.sin(time * 0.00115) * 2.8;
      const idleY = settling ? 0 : Math.sin(time * 0.0017) * 1.8;
      const steps = Math.max(1, Math.ceil(dt / 0.016));
      const step = dt / steps;
      for (let index = 0; index < steps; index++) {
        motion.vx +=
          (-12 * (motion.x - idleX) - (settling ? 3.2 : 5.8) * motion.vx) *
          step;
        motion.vy +=
          (-19 * (motion.y - idleY) - (settling ? 3.5 : 6) * motion.vy) * step;
        motion.x += motion.vx * step;
        motion.y += motion.vy * step;
      }
    }
    // Arahkan bagian bawah kartu mengikuti tarikan, sementara pengait di atas tertinggal.
    const targetAngle = THREE.MathUtils.clamp(
      motion.x * 0.00085 +
        motion.vx * 0.00016 +
        (introElapsed < 5 ? 0 : Math.sin(time * 0.0011) * 0.018),
      -0.62,
      0.62,
    );
    const angleSteps = Math.max(1, Math.ceil(dt / 0.016));
    const angleStep = dt / angleSteps;
    const angleDamping = introElapsed < 5 || motion.releaseAge < 3.5 ? 3.2 : 7;
    for (let index = 0; index < angleSteps; index++) {
      motion.spin +=
        ((targetAngle - motion.angle) * 29 - motion.spin * angleDamping) *
        angleStep;
      motion.spin = THREE.MathUtils.clamp(motion.spin, -2.5, 2.5);
      motion.angle = THREE.MathUtils.clamp(
        motion.angle + motion.spin * angleStep,
        -0.9,
        0.9,
      );
    }
    flipAngle +=
      ((isFlipped() ? Math.PI : 0) + hover.x * 0.055 - flipAngle) *
      Math.min(1, dt * 9);
    tiltAngle +=
      (-hover.y * 0.04 + motion.y * 0.0005 - tiltAngle) * Math.min(1, dt * 9);
    updateRopes(dt);
    render(time);
    frame = requestAnimationFrame(animate);
  }

  function start() {
    if (!visible || document.hidden || frame) return;
    lastTime = 0;
    frame = requestAnimationFrame(animate);
  }

  hit.addEventListener("pointerdown", (event) => {
    if (
      event.target === zoom ||
      (event.pointerType === "mouse" && event.button !== 0)
    )
      return;
    motion.drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: motion.x,
      originY: motion.y,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      moved: false,
    };
    hit.setPointerCapture(event.pointerId);
    motion.vx = motion.vy = 0;
    motion.releaseAge = Infinity;
  });
  hit.addEventListener("pointermove", (event) => {
    const drag = motion.drag;
    if (drag?.id === event.pointerId) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      hit.classList.add("is-dragging");
      const now = performance.now();
      const elapsed = Math.max(8, now - drag.lastTime) / 1000;
      motion.vx = THREE.MathUtils.clamp(
        (event.clientX - drag.lastX) / elapsed,
        -800,
        800,
      );
      motion.vy = THREE.MathUtils.clamp(
        (event.clientY - drag.lastY) / elapsed,
        -800,
        800,
      );
      const stageRect = profileStage.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      const centerX = stageRect.left + cardWidth / 2;
      const centerY = stageRect.top - heroRect.top + cardHeight / 2;
      motion.x = THREE.MathUtils.clamp(
        drag.originX + dx,
        cardWidth * 0.3 - centerX,
        width - centerX - cardWidth * 0.3,
      );
      motion.y = THREE.MathUtils.clamp(
        drag.originY + dy,
        cardHeight * 0.3 - centerY,
        height - centerY - cardHeight * 0.3,
      );
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;
      event.preventDefault();
      return;
    }
    if (event.pointerType === "touch") return;
    const bounds = hit.getBoundingClientRect();
    hover.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    hover.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
  });
  function release(event) {
    if (motion.drag?.id !== event.pointerId) return;
    if (motion.drag.moved) {
      suppressClickUntil = performance.now() + 350;
      motion.releaseAge = 0;
      // Tarikan yang berhenti sejenak sebelum dilepas tidak menjadi lemparan.
      const idleFor = performance.now() - motion.drag.lastTime;
      const momentum = THREE.MathUtils.clamp(1 - idleFor / 220, 0, 1);
      motion.vx *= momentum;
      motion.vy *= momentum;
    }
    motion.drag = null;
    hit.classList.remove("is-dragging");
  }
  hit.addEventListener("pointerup", release);
  hit.addEventListener("pointercancel", release);
  hit.addEventListener("pointerleave", () => {
    hover.x = hover.y = 0;
  });
  hit.addEventListener("click", (event) => {
    if (event.target !== zoom && performance.now() >= suppressClickUntil)
      setFlipped(!isFlipped());
  });
  hit.addEventListener("keydown", (event) => {
    if (event.target === zoom || !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    setFlipped(!isFlipped());
  });
  profileWrap.addEventListener("profileflip", () => {
    hit.setAttribute(
      "aria-label",
      isFlipped()
        ? "Balik kartu ke foto Faisal Djukiro"
        : "Balik kartu foto Faisal Djukiro",
    );
  });

  hero.append(renderer.domElement);
  profileStage.append(hit);
  resize();
  profileWrap.classList.add("profile-3d-ready");
  profileCard.setAttribute("aria-hidden", "true");
  profileCard
    .querySelector(".profile-photo-front")
    ?.setAttribute("tabindex", "-1");
  window.addEventListener("resize", resize, { passive: true });
  document.fonts?.ready.then(() => {
    refreshTextures();
    resize();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        start();
      },
      { rootMargin: "200px" },
    ).observe(profileWrap);
  } else {
    visible = true;
    start();
  }
  document.addEventListener("visibilitychange", start);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Gagal memuat ${src}`));
    image.src = src;
  });
}

function roundedShape(THREE, width, height, radius) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function makeFaceTexture(THREE, portrait, logo, width, height, isBack) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round((640 * height) / width);
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 38);
  ctx.clip();
  const background = ctx.createLinearGradient(0, 0, w, h);
  background.addColorStop(0, isBack ? "#1c344d" : "#ffffff");
  background.addColorStop(1, isBack ? "#0e2533" : "#eaf3f5");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, w, h);
  if (!isBack) {
    const photoTop = h * 0.25;
    const footerTop = h * 0.87;
    ctx.strokeStyle = "rgba(26, 72, 93, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, footerTop);
      ctx.stroke();
    }
    for (let y = 0; y <= footerTop; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.drawImage(logo, 40, h * 0.09, 64, 64);
    ctx.fillStyle = "#102b42";
    ctx.textAlign = "left";
    ctx.font = "800 34px Poppins, sans-serif";
    ctx.fillText("DjukiroTech", 112, h * 0.09 + 43);
    ctx.textAlign = "right";
    ctx.fillStyle = "#628093";
    ctx.font = "700 17px Poppins, sans-serif";
    ctx.fillText("PORTOFOLIO  /  2024", w - 40, h * 0.09 + 42);
    ctx.fillStyle = "rgba(22, 84, 111, 0.12)";
    ctx.fillRect(40, h * 0.175, w - 80, 2);
    ctx.fillStyle = "#20b8c6";
    ctx.fillRect(40, h * 0.175, 86, 5);
    ctx.textAlign = "left";
    ctx.font = "800 72px Poppins, sans-serif";
    const accentWidth = ctx.measureText("DEV").width;
    const titleWidth = accentWidth + ctx.measureText("ELOPER").width - 2;
    const titleScale = Math.min(1, (w - 72) / titleWidth);
    ctx.save();
    ctx.translate((w - titleWidth * titleScale) / 2, 0);
    ctx.scale(titleScale, 1);
    const titleGradient = ctx.createLinearGradient(0, 0, accentWidth, 0);
    titleGradient.addColorStop(0, "#4ba7ea");
    titleGradient.addColorStop(1, "#22c6c0");
    ctx.fillStyle = titleGradient;
    ctx.fillText("DEV", 0, h * 0.265);
    ctx.fillStyle = "#10243a";
    ctx.fillText("ELOPER", accentWidth - 2, h * 0.265);
    ctx.restore();

    const panelTop = h * 0.35;
    const panelBottom = footerTop - 18;
    const panelGradient = ctx.createLinearGradient(
      50,
      panelTop,
      370,
      panelBottom,
    );
    panelGradient.addColorStop(0, "#e4f6f7");
    panelGradient.addColorStop(0.6, "#badfe5");
    panelGradient.addColorStop(1, "#8ebbc7");
    ctx.fillStyle = panelGradient;
    ctx.beginPath();
    ctx.roundRect(48, panelTop, 390, panelBottom - panelTop, 12);
    ctx.fill();
    ctx.fillStyle = "#20b8c6";
    ctx.fillRect(48, panelTop, 7, panelBottom - panelTop);
    ctx.strokeStyle = "rgba(20, 89, 112, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(48, panelTop, 390, panelBottom - panelTop, 12);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, photoTop, w, footerTop - photoTop);
    ctx.clip();
    const drawW = 640;
    const drawH = (drawW * portrait.height) / portrait.width;
    ctx.drawImage(
      portrait,
      (w - drawW) / 2,
      footerTop - drawH + 230,
      drawW,
      drawH,
    );
    ctx.restore();

    const nameY = h * 0.745;
    ctx.fillStyle = "#16374d";
    ctx.fillRect(55, nameY + 6, w - 140, 62);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(50, nameY, w - 140, 62);
    ctx.fillStyle = "#20b8c6";
    ctx.fillRect(50, nameY, 12, 62);
    ctx.fillStyle = "#13344b";
    ctx.textAlign = "center";
    ctx.font = "900 35px Poppins, sans-serif";
    ctx.fillText("FAISAL DJUKIRO", 50 + (w - 140) / 2, nameY + 44);

    const footerGradient = ctx.createLinearGradient(0, footerTop, 0, h);
    footerGradient.addColorStop(0, "#173c52");
    footerGradient.addColorStop(1, "#0d2639");
    ctx.fillStyle = footerGradient;
    ctx.fillRect(0, footerTop, w, h - footerTop);
    ctx.fillStyle = "#20b8c6";
    ctx.fillRect(0, footerTop, w, 7);
    ctx.fillStyle = "#f6fbfd";
    ctx.textAlign = "left";
    ctx.font = "900 55px Impact, Arial Narrow, sans-serif";
    ctx.fillText("PORTFOLIO", 38, h * 0.953);
    ctx.textAlign = "right";
    ctx.fillStyle = "#51d8d4";
    ctx.font = "700 22px Poppins, sans-serif";
    ctx.fillText("WEB · MOBILE", w - 38, h * 0.944);
  } else {
    const titleY = h * 0.4;
    const logoSize = Math.min(138, h * 0.18);
    ctx.drawImage(logo, (w - logoSize) / 2, h * 0.15, logoSize, logoSize);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f0f4f8";
    ctx.font = "700 40px Poppins, sans-serif";
    ctx.fillText("Faisal Djukiro", w / 2, titleY);
    ctx.fillStyle = "#62dfd4";
    ctx.font = "600 23px Poppins, sans-serif";
    ctx.fillText("Developer", w / 2, titleY + 48);
    ctx.fillStyle = "#2dd4bf";
    ctx.fillRect(w / 2 - 56, titleY + 78, 112, 3);
    ctx.font = "400 27px Poppins, sans-serif";
    ctx.fillStyle = "#c4d4e0";
    wrapText(
      ctx,
      "Saya membangun aplikasi web dan mobile dari antarmuka hingga backend, dengan fokus pada tampilan yang rapi dan pengalaman yang nyaman.",
      w / 2,
      titleY + 140,
      w - 95,
      43,
    );
    ctx.fillStyle = "#2dd4bf";
    ctx.font = "600 19px Poppins, sans-serif";
    ctx.fillText("WEB  ·  MOBILE  ·  UI/UX", w / 2, h * 0.81);
  }
  ctx.strokeStyle = isBack
    ? "rgba(45, 212, 191, 0.45)"
    : "rgba(22, 84, 111, 0.4)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(5, 5, w - 10, h - 10, 35);
  ctx.stroke();
  // Lubang sungguhan pada tekstur, sejajar dengan lubang di badan kartu.
  ctx.save();
  ctx.fillStyle = isBack ? "#061b29" : "#142d42";
  ctx.beginPath();
  ctx.roundRect(w / 2 - 70, h * 0.028, 140, 27, 13);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.roundRect(w / 2 - 64, h * 0.028 + 3, 128, 21, 10);
  ctx.fill();
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

function makeStrapTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 96, 0);
  gradient.addColorStop(0, "#092737");
  gradient.addColorStop(0.15, "#16384b");
  gradient.addColorStop(0.5, "#18394b");
  gradient.addColorStop(0.85, "#16384b");
  gradient.addColorStop(1, "#092737");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 512);
  ctx.fillStyle = "#28cbd3";
  ctx.fillRect(5, 0, 5, 512);
  ctx.fillRect(86, 0, 5, 512);
  ctx.save();
  ctx.translate(52, 256);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f4fafb";
  ctx.font = "800 27px Poppins, sans-serif";
  ctx.fillText("DJUKIROTECH", 0, 0);
  ctx.restore();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeStrapMesh(THREE, material) {
  const segments = 40;
  const physicsSegments = 8;
  const positions = new Float32Array((segments + 1) * 6);
  const uvs = new Float32Array((segments + 1) * 4);
  const indices = [];
  const points = Array.from({ length: physicsSegments + 1 }, () => ({
    x: 0,
    y: 0,
    px: 0,
    py: 0,
  }));
  for (let index = 0; index <= segments; index++) {
    uvs.set([0, index / segments, 1, index / segments], index * 4);
    if (index < segments) {
      const a = index * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, points, length: 0 };
}

function updateStrapMesh(rope, cardAngle, flipAngle) {
  const { points, mesh } = rope;
  const positions = mesh.geometry.attributes.position;
  const segments = positions.count / 2 - 1;
  for (let index = 0; index <= segments; index++) {
    const t = index / segments;
    const point = sampleRope(points, t);
    const previous = sampleRope(points, Math.max(0, t - 1 / segments));
    const next = sampleRope(points, Math.min(1, t + 1 / segments));
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    const length = Math.hypot(dx, dy) || 1;
    const normalAngle = Math.atan2(dx, -dy);
    const alignment = Math.atan2(
      Math.sin(cardAngle - normalAngle),
      Math.cos(cardAngle - normalAngle),
    );
    const progress = Math.max(0, Math.min(1, (t - 0.25) / 0.75));
    const follow = progress * progress * (3 - 2 * progress);
    const edgeAngle = normalAngle + alignment * follow;
    const twist = flipAngle * follow;
    const edgeX = Math.cos(edgeAngle) * Math.cos(twist) * 17;
    const edgeY = Math.sin(edgeAngle) * Math.cos(twist) * 17;
    const edgeZ = Math.sin(twist) * 17;
    const z = -4 + t * 4;
    positions.setXYZ(index * 2, point.x - edgeX, point.y - edgeY, z - edgeZ);
    positions.setXYZ(
      index * 2 + 1,
      point.x + edgeX,
      point.y + edgeY,
      z + edgeZ,
    );
  }
  positions.needsUpdate = true;
}

function sampleRope(points, t) {
  const position = t * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(position));
  const f = position - index;
  const p0 = points[Math.max(0, index - 1)];
  const p1 = points[index];
  const p2 = points[index + 1];
  const p3 = points[Math.min(points.length - 1, index + 2)];
  const smooth = (a, b, c, d) =>
    0.5 *
    (2 * b +
      (-a + c) * f +
      (2 * a - 5 * b + 4 * c - d) * f * f +
      (-a + 3 * b - 3 * c + d) * f * f * f);
  return {
    x: smooth(p0.x, p1.x, p2.x, p3.x),
    y: smooth(p0.y, p1.y, p2.y, p3.y),
  };
}
