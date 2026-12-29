const detailTitle = document.getElementById("project-detail-title");
const detailCategories = document.getElementById("project-detail-categories");
const detailPosition = document.getElementById("project-detail-position");
const detailTotal = document.getElementById("project-detail-total");
const detailBackLink = document.querySelector(".project-detail-nav-back");
const detailPage = document.querySelector(".project-detail-page");
const detailDescription = document.getElementById("project-detail-description");
const detailTags = document.getElementById("project-detail-tags");
const detailLinks = document.getElementById("project-detail-links");
const detailContent = document.getElementById("project-detail-content");
const detailStatus = document.getElementById("project-detail-status");
const galleryStatus = document.getElementById("project-gallery-status");
const galleryTotal = document.getElementById("project-gallery-total");
const thumbnailStrip = document.getElementById("project-thumbnails");
const carousel = document.getElementById("project-carousel");
const carouselImage = document.getElementById("project-image");
const carouselCaption = document.getElementById("project-image-caption");
const carouselCount = document.getElementById("project-image-count");
const previousButton = document.getElementById("project-prev");
const nextButton = document.getElementById("project-next");
const zoomButton = document.getElementById("project-zoom");
const lightbox = document.getElementById("project-lightbox");
const lightboxImage = document.getElementById("project-lightbox-image");
const lightboxCount = document.getElementById("project-lightbox-count");
const lightboxPrevious = document.getElementById("project-lightbox-prev");
const lightboxNext = document.getElementById("project-lightbox-next");
const lightboxClose = document.getElementById("project-lightbox-close");

const imageExtension = /\.(?:png|jpe?g|webp|gif|avif)$/i;
const githubRepository = "faisaldjukiro/portofolio";
let slides = [];
let slideIndex = 0;
let activeProject = null;

function showGalleryMessage(message) {
  slides = [];
  thumbnailStrip.replaceChildren();
  thumbnailStrip.hidden = true;
  galleryTotal.textContent = "Belum ada gambar";
  carousel.hidden = true;
  detailPage.classList.remove("project-detail-page-portrait");
  carousel.classList.remove("project-carousel-portrait");
  galleryStatus.hidden = false;
  galleryStatus.textContent = message;
  if (lightbox.open) lightbox.close();
}

function showIllustration() {
  if (!activeProject?.fallback) {
    showGalleryMessage("Gambar proyek belum tersedia.");
    return;
  }

  slides = [{
    src: activeProject.fallback,
    illustration: true,
  }];
  slideIndex = 0;
  renderThumbnails();
  renderSlide();
}

function renderThumbnails() {
  thumbnailStrip.replaceChildren();
  thumbnailStrip.hidden = slides.length < 2;
  galleryTotal.textContent = slides[0]?.illustration ? "Ilustrasi proyek" : `${slides.length} screenshot`;
  if (thumbnailStrip.hidden) return;

  slides.forEach((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-thumbnail";
    button.setAttribute("aria-label", `Tampilkan screenshot ${index + 1}`);
    button.setAttribute("aria-current", String(index === slideIndex));

    const image = document.createElement("img");
    image.src = slide.src;
    image.alt = "";
    image.loading = "lazy";
    button.append(image);
    button.addEventListener("click", () => {
      const direction = index > slideIndex ? 1 : -1;
      slideIndex = index;
      renderSlide(direction);
    });
    thumbnailStrip.append(button);
  });
}

function renderSlide(direction = 0) {
  const slide = slides[slideIndex];
  if (!slide) return showGalleryMessage("Gambar proyek belum tersedia.");

  galleryStatus.hidden = true;
  carousel.hidden = false;
  const hasMultiple = slides.length > 1;
  previousButton.hidden = !hasMultiple;
  nextButton.hidden = !hasMultiple;
  lightboxPrevious.hidden = !hasMultiple;
  lightboxNext.hidden = !hasMultiple;
  const caption = slide.illustration ? "Ilustrasi proyek" : `Screenshot ${slideIndex + 1}`;
  const alt = slide.illustration
    ? `Ilustrasi proyek ${activeProject.title}`
    : `Screenshot ${slideIndex + 1} proyek ${activeProject.title}`;
  carouselCaption.textContent = caption;
  carouselCount.textContent = hasMultiple ? `${slideIndex + 1} / ${slides.length}` : "";
  lightboxCount.textContent = hasMultiple ? `${slideIndex + 1} / ${slides.length}` : caption;
  [...thumbnailStrip.children].forEach((button, index) => {
    button.setAttribute("aria-current", String(index === slideIndex));
  });
  carouselImage.alt = alt;
  lightboxImage.alt = alt;
  carouselImage.classList.remove("from-left", "from-right");
  carouselImage.onload = () => {
    if (carouselImage.getAttribute("src") !== slide.src) return;
    const isPortrait = carouselImage.naturalHeight > carouselImage.naturalWidth * 1.2;
    detailPage.classList.toggle("project-detail-page-portrait", isPortrait);
    carousel.classList.toggle("project-carousel-portrait", isPortrait);
    if (direction && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void carouselImage.offsetWidth;
      carouselImage.classList.add(direction > 0 ? "from-right" : "from-left");
    }
  };
  carouselImage.onerror = () => {
    if (carouselImage.getAttribute("src") !== slide.src) return;
    slides.splice(slideIndex, 1);
    if (slides.length === 0) {
      if (slide.illustration) return showGalleryMessage("Gambar proyek belum tersedia.");
      return showIllustration();
    }
    slideIndex %= slides.length;
    renderThumbnails();
    renderSlide();
  };
  carouselImage.src = slide.src;
  if (lightbox.open) lightboxImage.src = slide.src;
}

function changeSlide(direction) {
  if (slides.length < 2) return;
  slideIndex = (slideIndex + direction + slides.length) % slides.length;
  renderSlide(direction);
}

function showScreenshots(project, names) {
  activeProject = project;
  const images = [...new Set(names.filter((name) =>
    typeof name === "string" && imageExtension.test(name) && !name.includes("/")))]
    .sort((first, second) => first.localeCompare(second, "id", { numeric: true }));

  if (images.length === 0) return showIllustration();

  slides = images.map((name) => ({
    src: `asset/projects/${project.slug}/${encodeURIComponent(name)}`,
    illustration: false,
  }));
  slideIndex = 0;
  renderThumbnails();
  renderSlide();
}

function renderProjectLinks(project) {
  const links = [
    { url: project.projectUrl, label: "Lihat Project", className: "project-detail-link-live" },
    { url: project.githubUrl, label: "GitHub", className: "project-detail-link-github" },
  ];

  detailLinks.replaceChildren();
  links.forEach(({ url, label, className }) => {
    if (typeof url !== "string" || !url.trim()) return;

    let destination;
    try {
      destination = new URL(url);
    } catch {
      return;
    }
    if (!["https:", "http:"].includes(destination.protocol)) return;

    const link = document.createElement("a");
    link.className = className;
    link.href = destination.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    detailLinks.append(link);
  });
  detailLinks.hidden = detailLinks.childElementCount === 0;
}

previousButton.addEventListener("click", () => changeSlide(-1));
nextButton.addEventListener("click", () => changeSlide(1));
lightboxPrevious.addEventListener("click", () => changeSlide(-1));
lightboxNext.addEventListener("click", () => changeSlide(1));
zoomButton.addEventListener("click", () => {
  if (!slides.length) return;
  lightboxImage.src = slides[slideIndex].src;
  lightbox.showModal();
  lightboxClose.focus();
});
lightboxClose.addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener("close", () => zoomButton.focus());
document.addEventListener("keydown", (event) => {
  if (!lightbox.open) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    changeSlide(event.key === "ArrowLeft" ? -1 : 1);
  }
});

async function getProjectImages(slug) {
  const localImages = window.portfolioProjectImages?.[slug] || [];

  // Browser tidak dapat membaca isi folder lokal dari halaman file://.
  if (window.location.protocol === "file:") return localImages;

  if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    try {
      const response = await fetch(`project-images.json?project=${slug}`, { cache: "no-store" });
      if (response.ok) {
        const images = await response.json();
        if (Array.isArray(images)) return images;
      }
    } catch {
      // Coba daftar folder dari server lokal biasa.
    }

    try {
      const folderUrl = new URL(`asset/projects/${slug}/`, window.location.href);
      const response = await fetch(folderUrl, { cache: "no-store" });
      if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
        const listing = new DOMParser().parseFromString(await response.text(), "text/html");
        const files = [...listing.querySelectorAll("a[href]")].map((link) => {
          const fileUrl = new URL(link.getAttribute("href"), folderUrl);
          const path = fileUrl.pathname.slice(folderUrl.pathname.length);
          return fileUrl.origin === folderUrl.origin && fileUrl.pathname.startsWith(folderUrl.pathname)
            && path && !path.includes("/") ? decodeURIComponent(path) : null;
        }).filter(Boolean);
        if (files.length > 0) return files;
      }
    } catch {
      // Beberapa server lokal tidak menyediakan daftar isi folder.
    }
  }

  try {
    const response = await fetch("project-images.json", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) {
        const prefix = `/asset/projects/${slug}/`;
        return data.filter((path) => typeof path === "string" && path.startsWith(prefix))
          .map((path) => path.slice(prefix.length));
      }
      if (Array.isArray(data?.[slug])) return data[slug];
    }
  } catch {
    // Jika file belum dibangun oleh GitHub Pages, gunakan API GitHub.
  }

  try {
    const url = `https://api.github.com/repos/${githubRepository}/contents/asset/projects/${slug}`;
    const response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) return localImages;

    const files = await response.json();
    if (!Array.isArray(files)) return localImages;
    return files.filter((file) => file.type === "file").map((file) => file.name);
  } catch {
    return localImages;
  }
}

async function loadProjectDetail() {
  const slug = new URLSearchParams(window.location.search).get("project");
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    detailStatus.textContent = "Project tidak ditemukan.";
    return;
  }

  const project = window.portfolioProjects?.find((item) => item.slug === slug);
  if (!project) {
    detailStatus.textContent = "Project tidak ditemukan.";
    return;
  }

  detailBackLink.href = `index.html#project-${project.slug}`;
  detailTitle.textContent = project.title;
  detailPosition.textContent = String(window.portfolioProjects.indexOf(project) + 1).padStart(2, "0");
  detailTotal.textContent = `/ ${String(window.portfolioProjects.length).padStart(2, "0")}`;
  const categoryLabels = { web: "Web", mobile: "Mobile", backend: "Backend & API" };
  project.categories?.forEach((category) => {
    const item = document.createElement("span");
    item.textContent = categoryLabels[category] || category;
    detailCategories.append(item);
  });
  detailDescription.textContent = project.description;
  document.title = `${project.title} | DjukiroTech`;
  document.querySelector('meta[name="description"]').content = project.description.slice(0, 160);

  project.tags.forEach((tag) => {
    const item = document.createElement("span");
    item.className = "tag";
    item.textContent = tag;
    detailTags.append(item);
  });
  renderProjectLinks(project);

  detailStatus.hidden = true;
  detailContent.hidden = false;
  showScreenshots(project, await getProjectImages(slug));
}

loadProjectDetail();
