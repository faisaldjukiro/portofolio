const backToTop = document.querySelector(".floating-action-up");

if (backToTop) {
  const updateBackToTop = () => {
    backToTop.classList.toggle("is-visible", window.scrollY > 80);
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    backToTop.style.setProperty("--scroll-progress", `${(ratio * 100).toFixed(2)}%`);
  };

  window.addEventListener("scroll", updateBackToTop, { passive: true });
  window.addEventListener("resize", updateBackToTop, { passive: true });
  window.addEventListener("load", updateBackToTop, { once: true });
  window.addEventListener("pageshow", updateBackToTop);
  updateBackToTop();
}
