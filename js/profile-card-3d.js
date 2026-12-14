const profileWrap = document.querySelector(".profile-wrap");
const profileStage = profileWrap?.querySelector(".profile-3d-stage");
const profileCard = profileStage?.querySelector(".profile-id-card");

if (profileWrap && profileStage && profileCard) {
  const flipFront = profileCard.querySelector(".profile-photo-front");
  const back = profileCard.querySelector(".profile-id-back");
  const frontSections = profileCard.querySelectorAll(":scope > :not(.profile-id-back)");
  const photoButton = profileCard.querySelector("#open-profile-photo");
  let flipped = false;

  function setFlipped(next) {
    flipped = next;
    profileCard.classList.toggle("is-flipped", flipped);
    back?.setAttribute("aria-hidden", String(!flipped));
    frontSections.forEach((section) => section.setAttribute("aria-hidden", String(flipped)));
    if (photoButton) photoButton.tabIndex = flipped ? 0 : -1;
    if (flipFront) flipFront.tabIndex = flipped ? -1 : 0;
    profileWrap.dispatchEvent(new CustomEvent("profileflip", { detail: { flipped } }));
  }

  flipFront?.addEventListener("click", (event) => {
    event.stopPropagation();
    setFlipped(true);
  });
  back?.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    setFlipped(false);
    flipFront?.focus({ preventScroll: true });
  });
  back?.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    setFlipped(false);
    flipFront?.focus({ preventScroll: true });
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    profileWrap.classList.add("profile-static-flip");
    profileWrap.addEventListener("profileflip", () => {
      profileCard.style.transform = flipped ? "rotateY(180deg)" : "";
    });
  } else {
    profileWrap.classList.add("profile-loading");
    enhanceProfileCard(() => flipped);
  }
}

async function enhanceProfileCard(isFlipped) {
  let placeholder;
  let renderer;

  try {
    const [THREE, { CSS3DObject, CSS3DRenderer }] = await Promise.all([
      import("three"),
      import("three/addons/renderers/CSS3DRenderer.js"),
    ]);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 1, 3000);
    const pivot = new THREE.Group();
    const cardObject = new CSS3DObject(profileCard);
    const strapPaths = profileWrap.querySelectorAll(".profile-lanyard path");
    const clip = profileWrap.querySelector(".profile-clip");
    const pointer = { x: 0, y: 0, inside: false };
    const motion = { x: Math.min(110, profileStage.clientWidth * 0.3), y: -70, vx: 0, vy: 2.5, drag: null };
    let suppressClick = false;
    let visible = false;
    let animationFrame = 0;
    let lastTime = 0;

    scene.add(pivot);
    pivot.add(cardObject);
    pivot.rotation.z = -0.42;
    pivot.rotation.y = -0.12;

    placeholder = document.createComment("profile card fallback position");
    profileStage.insertBefore(placeholder, profileCard);
    profileCard.style.transformOrigin = "center center";

    renderer = new CSS3DRenderer();
    renderer.domElement.className = "profile-3d-renderer";
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.top = "0";
    renderer.domElement.style.left = "0";
    renderer.domElement.style.overflow = "visible";
    profileStage.appendChild(renderer.domElement);

    function resize() {
      const width = profileStage.clientWidth;
      if (!width) return;

      profileCard.style.width = `${width}px`;
      const height = profileCard.offsetHeight;
      profileStage.style.height = `${height}px`;

      renderer.setSize(width, height);
      renderer.domElement.style.overflow = "visible";
      camera.aspect = width / height;
      camera.position.z = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.updateProjectionMatrix();
      camera.lookAt(0, 0, 0);

      cardObject.position.y = -height / 2;
      pivot.position.x = motion.x;
      pivot.position.y = height / 2 - motion.y;
      renderer.render(scene, camera);
    }

    function updateStrap() {
      const endX = 300 + motion.x;
      const endY = 155 + motion.y;
      const path = `M 240 8 C ${240 + motion.x * 0.1} ${67 + motion.y * 0.13} ${endX - 36 - motion.vx * 0.7} ${endY - 64} ${endX} ${endY} C ${endX + 36 - motion.vx * 0.7} ${endY - 64} ${360 + motion.x * 0.1} ${67 + motion.y * 0.13} 360 8`;
      strapPaths.forEach((item) => item.setAttribute("d", path));
      if (clip) clip.style.transform = `translateX(-50%) translate(${motion.x}px, ${motion.y}px) rotate(${-motion.x * 0.08}deg)`;
    }

    resize();
    updateStrap();
    profileWrap.classList.add("profile-3d-ready");
    profileWrap.classList.remove("profile-loading");
    window.addEventListener("resize", resize, { passive: true });
    document.fonts?.ready.then(resize);

    const photo = profileCard.querySelector(".profile-pic");
    if (photo && !photo.complete) photo.addEventListener("load", resize, { once: true });
    profileCard.addEventListener("dragstart", (event) => event.preventDefault());

    profileCard.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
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
      motion.vx = 0;
      motion.vy = 0;
    });

    window.addEventListener("pointermove", (event) => {
      const drag = motion.drag;
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        profileCard.classList.add("is-dragging");
      }
      if (!drag.moved) return;
      const now = performance.now();
      const elapsed = Math.max(8, now - drag.lastTime);
      motion.vx = THREE.MathUtils.clamp((event.clientX - drag.lastX) * 16 / elapsed, -22, 22);
      motion.vy = THREE.MathUtils.clamp((event.clientY - drag.lastY) * 16 / elapsed, -22, 22);
      motion.x = THREE.MathUtils.clamp(drag.originX + dx, -125, 125);
      motion.y = THREE.MathUtils.clamp(drag.originY + dy, -70, 100);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;
      event.preventDefault();
    }, { passive: false });

    profileCard.addEventListener("pointermove", (event) => {
      if (motion.drag) return;
      if (event.pointerType === "touch") return;
      const bounds = profileStage.getBoundingClientRect();
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      pointer.y = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
      pointer.inside = true;
    });

    function endDrag(event) {
      if (motion.drag?.id !== event.pointerId) return;
      if (motion.drag.moved) {
        suppressClick = true;
        requestAnimationFrame(() => { suppressClick = false; });
      }
      motion.drag = null;
      profileCard.classList.remove("is-dragging");
    }

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    profileCard.addEventListener("click", (event) => {
      if (suppressClick) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    profileCard.addEventListener("pointerleave", () => {
      if (motion.drag) return;
      pointer.inside = false;
      pointer.x = 0;
      pointer.y = 0;
    });

    function animate(time) {
      animationFrame = 0;
      if (!visible || document.hidden) return;

      const elapsed = time - (lastTime || time);
      const step = Math.min(elapsed / 16.67, 4);
      lastTime = time;
      if (!motion.drag) {
        motion.vx = (motion.vx - motion.x * 0.018 * step) * Math.pow(0.9, step);
        motion.vy = (motion.vy - motion.y * 0.023 * step) * Math.pow(0.88, step);
        motion.x += motion.vx * step;
        motion.y += motion.vy * step;
        if (Math.abs(motion.x) + Math.abs(motion.vx) < 0.02) motion.x = motion.vx = 0;
        if (Math.abs(motion.y) + Math.abs(motion.vy) < 0.02) motion.y = motion.vy = 0;
      }

      pivot.position.x = motion.x;
      pivot.position.y = profileStage.clientHeight / 2 - motion.y;
      const targetZ = -motion.x * 0.0025 - motion.vx * 0.004 + Math.sin(time * 0.001) * 0.008;
      const targetY = (isFlipped() ? Math.PI : 0) + (pointer.inside ? pointer.x * 0.055 : 0);
      const targetX = motion.y * 0.0007 + (pointer.inside ? -pointer.y * 0.035 : 0);
      pivot.rotation.z += (targetZ - pivot.rotation.z) * (1 - Math.exp(-elapsed / 115));
      pivot.rotation.y += (targetY - pivot.rotation.y) * (1 - Math.exp(-elapsed / 160));
      pivot.rotation.x += (targetX - pivot.rotation.x) * (1 - Math.exp(-elapsed / 125));
      updateStrap();
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(animate);
    }

    function startAnimation() {
      if (visible && !document.hidden && !animationFrame) {
        lastTime = 0;
        animationFrame = requestAnimationFrame(animate);
      }
    }

    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      startAnimation();
    }).observe(profileStage);
    document.addEventListener("visibilitychange", startAnimation);
  } catch (error) {
    if (placeholder) {
      profileStage.insertBefore(profileCard, placeholder);
      placeholder.remove();
    }
    profileCard.style.width = "";
    profileCard.style.transformOrigin = "";
    profileStage.style.height = "";
    profileWrap.classList.remove("profile-3d-ready");
    profileWrap.classList.remove("profile-loading");
    profileWrap.classList.add("profile-static-flip");
    profileWrap.addEventListener("profileflip", (event) => {
      profileCard.style.transform = event.detail.flipped ? "rotateY(180deg)" : "";
    });
    renderer?.domElement.remove();
    console.warn("Animasi kartu 3D tidak tersedia; kartu biasa tetap ditampilkan.", error);
  }
}
