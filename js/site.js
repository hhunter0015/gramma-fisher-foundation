(function () {
  const root = document.querySelector("[data-scrapbook]");
  if (root) {
    Promise.resolve(window.GRAMMA_SCRAPBOOK || null)
      .then(function (embedded) {
        if (embedded) return embedded;
        return fetch("content/scrapbook.json").then(function (response) {
          if (!response.ok) throw new Error("Could not load the scrapbook list.");
          return response.json();
        });
      })
      .then(function (data) {
        root.innerHTML = "";
        const skip = Number(root.getAttribute("data-skip-opening") || 0);
        data.pages.forEach(function (page) {
          if (page.page <= skip) return;
          const article = document.createElement("article");
          article.className = "scrap-page";
          article.id = "page-" + page.page;

          const header = document.createElement("header");
          header.innerHTML = "<span>Page " + page.page + " of " + data.pages.length + "</span><span>" + page.file + "</span>";

          const button = document.createElement("button");
          button.type = "button";
          button.className = "photo";
          button.setAttribute("data-open-page", "");
          button.setAttribute("data-caption", page.caption);
          button.setAttribute("aria-label", "Open scrapbook page " + page.page + " larger");

          const img = document.createElement("img");
          img.src = page.src;
          img.alt = "Scrapbook page " + page.page + ". " + page.caption;
          img.loading = page.page < 3 ? "eager" : "lazy";
          img.decoding = "async";
          if (page.width && page.height) {
            img.width = page.width;
            img.height = page.height;
            img.style.aspectRatio = page.width + " / " + page.height;
          }
          button.appendChild(img);

          const caption = document.createElement("p");
          caption.textContent = page.caption;

          if (page.section) {
            const sectionHeading = document.createElement("h2");
            sectionHeading.className = "scrap-section";
            sectionHeading.textContent = page.section;
            root.appendChild(sectionHeading);
          }
          article.appendChild(header);
          article.appendChild(button);
          article.appendChild(caption);
          root.appendChild(article);
        });
        bindLightbox();
        jumpFromHash();
      })
      .catch(function (error) {
        root.textContent = error.message;
      });
  } else {
    bindLightbox();
  }

  function bindLightbox() {
    const lightbox = document.querySelector("[data-lightbox]");
    if (!lightbox) return;

    const image = lightbox.querySelector("img");
    const caption = lightbox.querySelector("[data-lightbox-caption]");
    const status = lightbox.querySelector("[data-lightbox-status]");
    let buttons = [];
    let index = 0;
    let actual = false;

    function refresh() {
      buttons = Array.from(document.querySelectorAll("[data-open-page]"));
    }

    function show(i) {
      refresh();
      if (!buttons.length) return;
      index = (i + buttons.length) % buttons.length;
      const button = buttons[index];
      const img = button.querySelector("img");
      image.src = img.currentSrc || img.src;
      image.alt = img.alt;
      caption.textContent = button.getAttribute("data-caption") || img.alt || "";
      status.textContent = buttons.length > 1
        ? "Page " + (index + 1) + " of " + buttons.length
        : "Source image";
      lightbox.classList.add("open");
      lightbox.classList.toggle("actual", actual);
      document.body.style.overflow = "hidden";
      lightbox.querySelector("[data-close]").focus();
    }

    function close() {
      lightbox.classList.remove("open");
      document.body.style.overflow = "";
      if (buttons[index]) buttons[index].focus();
    }

    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-open-page]");
      if (!button) return;
      refresh();
      show(buttons.indexOf(button));
    });

    lightbox.querySelector("[data-close]").addEventListener("click", close);
    lightbox.querySelector("[data-prev]").addEventListener("click", function () { show(index - 1); });
    lightbox.querySelector("[data-next]").addEventListener("click", function () { show(index + 1); });
    lightbox.querySelector("[data-zoom]").addEventListener("click", function () {
      actual = !actual;
      lightbox.classList.toggle("actual", actual);
      this.textContent = actual ? "Fit to screen" : "Actual size";
    });

    document.addEventListener("keydown", function (event) {
      if (!lightbox.classList.contains("open")) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") show(index + 1);
      if (event.key === "ArrowLeft") show(index - 1);
    });
  }

  function headerOffset() {
    const header = document.querySelector(".site-header");
    return (header ? header.getBoundingClientRect().height : 0) + 12;
  }

  function jumpToPage(value) {
    const target = document.getElementById("page-" + value);
    if (!target) return false;
    const top = window.scrollY + target.getBoundingClientRect().top - headerOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    if (history.replaceState) history.replaceState(null, "", "#page-" + value);
    return true;
  }

  function jumpFromHash() {
    const match = /^#page-(\d+)$/.exec(location.hash);
    if (match) jumpToPage(Number(match[1]));
  }

  const jump = document.querySelector("[data-jump]");
  if (jump) {
    jump.addEventListener("submit", function (event) {
      event.preventDefault();
      const value = Number(jump.querySelector("input").value);
      if (jumpToPage(value)) return;
      const started = Date.now();
      const timer = setInterval(function () {
        if (jumpToPage(value) || Date.now() - started > 4000) clearInterval(timer);
      }, 80);
    });
  }
})();
