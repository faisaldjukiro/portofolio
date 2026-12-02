// script.js

const menuBtn = document.querySelector(".mobile-menu-btn");
const navLinks = document.querySelector(".nav-links");
const navItems = [...navLinks.querySelectorAll('a[href^="#"]')];

function setMobileMenu(open) {
  navLinks.classList.toggle("active", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
  menuBtn.innerHTML = open
    ? '<i class="fas fa-xmark" aria-hidden="true"></i>'
    : '<i class="fas fa-bars" aria-hidden="true"></i>';
}

menuBtn.addEventListener("click", () => setMobileMenu(!navLinks.classList.contains("active")));
navItems.forEach((link) => link.addEventListener("click", () => setMobileMenu(false)));
document.querySelector(".nav-logo").addEventListener("click", () => setMobileMenu(false));
document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-nav")) setMobileMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navLinks.classList.contains("active")) {
    setMobileMenu(false);
    menuBtn.focus();
  }
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 768) setMobileMenu(false);
});

const navSections = navItems.map((link) => document.querySelector(link.getAttribute("href")));
function updateActiveNav() {
  const marker = window.scrollY + window.innerHeight * 0.38;
  let current = navSections[0];
  navSections.forEach((section) => {
    if (section && section.getBoundingClientRect().top + window.scrollY <= marker) current = section;
  });
  navItems.forEach((link) => {
    const active = link.getAttribute("href") === `#${current.id}`;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

let navUpdatePending = false;
window.addEventListener("scroll", () => {
  if (navUpdatePending) return;
  navUpdatePending = true;
  requestAnimationFrame(() => {
    updateActiveNav();
    navUpdatePending = false;
  });
}, { passive: true });
window.addEventListener("load", updateActiveNav);

// Keep the full role visible on first paint, then rotate through specialties.
const typewriterElement = document.getElementById("typewriter");
const typewriterPhrases = [
  "Junior Fullstack Developer",
  "Junior Web Developer",
  "Junior Mobile Developer",
  "Junior Frontend Developer",
  "Junior Backend Developer",
];

if (typewriterElement && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let phraseIndex = 0;
  let characterIndex = typewriterPhrases[0].length;
  let deleting = true;

  function typeNextCharacter() {
    const phrase = typewriterPhrases[phraseIndex];
    characterIndex += deleting ? -1 : 1;
    typewriterElement.textContent = phrase.slice(0, characterIndex);

    if (characterIndex === 0) {
      phraseIndex = (phraseIndex + 1) % typewriterPhrases.length;
      deleting = false;
      setTimeout(typeNextCharacter, 350);
    } else if (characterIndex === typewriterPhrases[phraseIndex].length) {
      deleting = true;
      setTimeout(typeNextCharacter, 2200);
    } else {
      setTimeout(typeNextCharacter, deleting ? 45 : 85);
    }
  }

  setTimeout(typeNextCharacter, 2200);
}

// Profile photo zoom
const profilePhotoButton = document.getElementById("open-profile-photo");
const profileDialog = document.getElementById("profile-dialog");
const profileCloseButton = document.getElementById("close-profile-photo");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let profileCloseTimer;

function closeProfileDialog() {
  if (!profileDialog.open) return;
  profileDialog.classList.remove("is-visible");
  clearTimeout(profileCloseTimer);
  if (reducedMotion.matches) {
    profileDialog.close();
  } else {
    profileCloseTimer = setTimeout(() => profileDialog.close(), 280);
  }
}

profilePhotoButton.addEventListener("click", () => {
  clearTimeout(profileCloseTimer);
  profileDialog.showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (profileDialog.open) profileDialog.classList.add("is-visible");
  }));
  profileCloseButton.focus();
});
profileCloseButton.addEventListener("click", closeProfileDialog);
profileDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeProfileDialog();
});
profileDialog.addEventListener("click", (event) => {
  const bounds = profileDialog.getBoundingClientRect();
  if (event.target === profileDialog &&
      (event.clientX < bounds.left || event.clientX > bounds.right ||
       event.clientY < bounds.top || event.clientY > bounds.bottom)) {
    closeProfileDialog();
  }
});
profileDialog.addEventListener("close", () => {
  clearTimeout(profileCloseTimer);
  profileDialog.classList.remove("is-visible");
  profilePhotoButton.focus();
});

// CV preview
const cvOpenButton = document.getElementById("open-cv");
const cvCloseButton = document.getElementById("close-cv");
const cvDialog = document.getElementById("cv-dialog");
const cvFrame = document.getElementById("cv-frame");

cvOpenButton.addEventListener("click", () => {
  if (!cvFrame.getAttribute("src")) cvFrame.src = cvFrame.dataset.src;
  cvDialog.showModal();
  cvCloseButton.focus();
});
cvCloseButton.addEventListener("click", () => cvDialog.close());
cvDialog.addEventListener("click", (event) => {
  if (event.target === cvDialog) cvDialog.close();
});
cvDialog.addEventListener("close", () => cvOpenButton.focus());

// Project cards
const portfolioGrid = document.querySelector(".portfolio-grid");
const projectCardImages = new Map();
const projectImageExtension = /\.(?:png|jpe?g|webp|gif|avif)$/i;

function setProjectCardCover(project, names) {
  const image = projectCardImages.get(project.slug);
  if (!image) return;

  const firstImage = names.filter((name) =>
    typeof name === "string" && projectImageExtension.test(name) && !name.includes("/"))
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }))[0];
  const source = firstImage
    ? `asset/projects/${project.slug}/${encodeURIComponent(firstImage)}`
    : project.fallback;
  if (image.getAttribute("src") !== source) image.src = source;
}

function groupProjectImagePaths(paths) {
  const grouped = {};
  paths.forEach((path) => {
    if (typeof path !== "string") return;
    const match = /^\/?asset\/projects\/([a-z0-9-]+)\/([^/]+\.(?:png|jpe?g|webp|gif|avif))$/i.exec(path);
    if (match) (grouped[match[1]] ||= []).push(match[2]);
  });
  return grouped;
}

async function getLocalProjectImages(slug) {
  try {
    const folderUrl = new URL(`asset/projects/${slug}/`, window.location.href);
    const response = await fetch(folderUrl, { cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return [];

    const listing = new DOMParser().parseFromString(await response.text(), "text/html");
    return [...listing.querySelectorAll("a[href]")].map((link) => {
      const fileUrl = new URL(link.getAttribute("href"), folderUrl);
      const name = fileUrl.pathname.slice(folderUrl.pathname.length);
      return fileUrl.origin === folderUrl.origin && fileUrl.pathname.startsWith(folderUrl.pathname)
        && name && !name.includes("/") ? decodeURIComponent(name) : null;
    }).filter(Boolean);
  } catch {
    return [];
  }
}

async function loadProjectCardCovers() {
  if (window.location.protocol === "file:") return;

  let imagesByProject;
  try {
    const response = await fetch("project-images.json", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      imagesByProject = Array.isArray(data) ? groupProjectImagePaths(data) : data;
    }
  } catch {
    // Server lokal biasa tidak memproses daftar gambar dari GitHub Pages.
  }

  if (!imagesByProject && ["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    const entries = await Promise.all(window.portfolioProjects.map(async (project) =>
      [project.slug, await getLocalProjectImages(project.slug)]));
    imagesByProject = Object.fromEntries(entries);
  }

  if (!imagesByProject && !["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    try {
      const response = await fetch("https://api.github.com/repos/faisaldjukiro/portofolio/git/trees/main?recursive=1");
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data.tree) || data.truncated) return;
      imagesByProject = groupProjectImagePaths(data.tree.filter((file) => file.type === "blob")
        .map((file) => file.path));
    } catch {
      return;
    }
  }

  if (!imagesByProject || Array.isArray(imagesByProject)) return;
  window.portfolioProjects.forEach((project) => {
    const names = imagesByProject[project.slug];
    if (Array.isArray(names)) setProjectCardCover(project, names);
  });
}

if (portfolioGrid && Array.isArray(window.portfolioProjects)) {
  window.portfolioProjects.forEach((project, index) => {
    const card = document.createElement("article");
    card.className = "project-card";
    card.dataset.aos = "fade-up";
    if (project.aosDelay) card.dataset.aosDelay = project.aosDelay;

    const media = document.createElement("div");
    media.className = "project-card-media";
    const image = document.createElement("img");
    image.className = "project-card-image";
    image.alt = `Pratinjau ${project.title}`;
    image.loading = "lazy";
    image.decoding = "async";
    image.onload = () => {
      const isPortrait = image.naturalHeight > image.naturalWidth * 1.2;
      media.classList.toggle("project-card-media-portrait", isPortrait);
      media.style.setProperty("--project-cover-image", isPortrait ? `url("${image.src}")` : "none");
    };
    image.onerror = () => {
      if (image.getAttribute("src") !== project.fallback) image.src = project.fallback;
    };
    projectCardImages.set(project.slug, image);
    setProjectCardCover(project, window.portfolioProjectImages?.[project.slug] || []);

    const number = document.createElement("span");
    number.className = "project-card-number";
    number.textContent = `${String(index + 1).padStart(2, "0")} / ${String(window.portfolioProjects.length).padStart(2, "0")}`;
    const icon = document.createElement("div");
    icon.className = "project-icon";
    const iconSymbol = document.createElement("i");
    iconSymbol.className = project.icon;
    iconSymbol.setAttribute("aria-hidden", "true");
    icon.append(iconSymbol);
    media.append(image, number, icon);

    const info = document.createElement("div");
    info.className = "project-info";
    const title = document.createElement("h3");
    title.textContent = project.title;
    const description = document.createElement("p");
    const excerpt = project.description.slice(0, 49);
    description.textContent = project.description.length > 50
      ? `${(excerpt.replace(/\s+\S*$/, "") || excerpt).trimEnd()}…`
      : project.description;
    const tags = document.createElement("div");
    tags.className = "project-card-tags";
    project.tags.slice(0, 2).forEach((tag) => {
      const item = document.createElement("span");
      item.textContent = tag;
      tags.append(item);
    });
    info.append(title, description, tags);

    const footer = document.createElement("div");
    footer.className = "project-card-footer";
    const footerText = document.createElement("span");
    footerText.textContent = "Lihat detail proyek";
    const footerArrow = document.createElement("span");
    footerArrow.className = "project-card-arrow";
    footerArrow.setAttribute("aria-hidden", "true");
    footerArrow.textContent = "↗";
    footer.append(footerText, footerArrow);

    const link = document.createElement("a");
    link.className = "project-card-link";
    link.href = `project-detail.html?project=${encodeURIComponent(project.slug)}`;
    link.setAttribute("aria-label", `Lihat detail proyek ${project.title}`);
    card.append(media, info, footer, link);
    portfolioGrid.append(card);
  });
  portfolioGrid.classList.add("projects-interactive");
  loadProjectCardCovers();
}

if (window.AOS) {
  AOS.init({
    duration: 800,
    once: true,
  });
}

// Smooth scrolling with enough space for the fixed navbar.
let scrollFrame = 0;
function stopSmoothScroll() {
  if (scrollFrame) cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}

function smoothScrollTo(top) {
  stopSmoothScroll();
  const start = window.scrollY;
  const distance = top - start;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(distance) < 2) {
    window.scrollTo({ top, behavior: "instant" });
    return;
  }

  const duration = Math.min(850, Math.max(500, Math.abs(distance) * 0.22));
  const started = performance.now();
  function step(now) {
    const progress = Math.min((now - started) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo({ top: start + distance * eased, behavior: "instant" });
    if (progress < 1) scrollFrame = requestAnimationFrame(step);
    else scrollFrame = 0;
  }
  scrollFrame = requestAnimationFrame(step);
}

window.addEventListener("wheel", stopSmoothScroll, { passive: true });
window.addEventListener("touchstart", stopSmoothScroll, { passive: true });

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const href = anchor.getAttribute("href");
    const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
    if (!target) return;

    event.preventDefault();
    const navHeight = document.querySelector(".site-nav").getBoundingClientRect().height;
    const heading = target.querySelector("h2") || target;
    const top = target.id === "home"
      ? 0
      : window.scrollY + heading.getBoundingClientRect().top - navHeight - 16;
    if (window.location.protocol !== "file:" && window.location.hash !== href) {
      history.pushState(null, "", href);
    }
    smoothScrollTo(Math.max(0, top));
  });
});
