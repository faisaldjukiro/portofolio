// Gerak ringan yang dipakai di halaman beranda dan detail proyek.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const nav = document.querySelector(".site-nav");
  if (nav) {
    const progress = document.createElement("span");
    progress.className = "nav-scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    (nav.classList.contains("portfolio-nav") ? nav.querySelector(".nav-inner") : nav).append(progress);

    let progressFrame = 0;
    const updateProgress = () => {
      progressFrame = 0;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    };
    const queueProgress = () => {
      if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
    };
    window.addEventListener("scroll", queueProgress, { passive: true });
    window.addEventListener("resize", queueProgress, { passive: true });
    window.addEventListener("load", queueProgress, { once: true });
    queueProgress();
  }

  const cards = document.querySelectorAll(".project-card[data-reveal], .experience-card[data-experience-reveal]");
  if (cards.length && "IntersectionObserver" in window && !reducedMotion.matches) {
    document.documentElement.classList.add("motion-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px 80px 0px", threshold: 0.05 });
    cards.forEach((card, index) => {
      if (card.matches(".experience-card")) {
        card.style.setProperty("--experience-delay", `${(index % 2) * 100}ms`);
      }
      observer.observe(card);
    });
  }

  if (!finePointer.matches || reducedMotion.matches) return;

  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.append(glow);

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;
  let active = false;

  function drawGlow() {
    frame = 0;
    if (!active) return;
    currentX += (targetX - currentX) * 0.2;
    currentY += (targetY - currentY) * 0.2;
    glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
    if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
      frame = requestAnimationFrame(drawGlow);
    }
  }

  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (!active) {
      currentX = targetX;
      currentY = targetY;
      active = true;
      glow.classList.add("is-visible");
    }
    if (!frame) frame = requestAnimationFrame(drawGlow);
  }, { passive: true });

  const hideGlow = () => {
    active = false;
    glow.classList.remove("is-visible");
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  window.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) hideGlow();
  });
  window.addEventListener("blur", hideGlow);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideGlow();
  });
})();
