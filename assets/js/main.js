(function () {
  "use strict";

  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector(".nav-toggle");
  const siteNav = document.querySelector(".site-nav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      const open = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!siteNav.contains(e.target) && !navToggle.contains(e.target) && siteNav.classList.contains("is-open")) {
        siteNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 2. Highlight Current Page in Nav (relative URL safe)
  const currentFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll(".site-nav a").forEach((a) => {
    const href = (a.getAttribute("href") || "").replace(/^\.\//, "").split("#")[0].toLowerCase();
    if (href === currentFile) {
      a.setAttribute("aria-current", "page");
    }
  });

  // 3. TOC Active Highlight on Scroll
  const tocLinks = Array.from(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length > 0) {
    const targets = tocLinks
      .map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
      .filter((x) => x.el);

    const onScroll = () => {
      let active = targets[0];
      const offset = 120;
      for (const item of targets) {
        if (item.el.getBoundingClientRect().top <= offset) {
          active = item;
        }
      }
      tocLinks.forEach((l) => l.classList.remove("is-active"));
      if (active) active.link.classList.add("is-active");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // 4. Interactive Folder Tree (Bai 1)
  const treeRoot = document.querySelector(".folder-tree");
  if (treeRoot) {
    const infoName = document.getElementById("tree-info-name");
    const infoDesc = document.getElementById("tree-info-desc");
    const infoExample = document.getElementById("tree-info-example");
    const infoType = document.getElementById("tree-info-type");

    const showInfo = (btn) => {
      treeRoot.querySelectorAll(".tree-node").forEach((n) => n.classList.remove("is-selected"));
      btn.classList.add("is-selected");
      if (infoName) infoName.textContent = btn.dataset.path || btn.textContent.trim();
      if (infoType) infoType.textContent = btn.dataset.kind || "Mục lưu trữ";
      if (infoDesc) infoDesc.textContent = btn.dataset.desc || "";
      if (infoExample) {
        infoExample.textContent = btn.dataset.example || "";
        infoExample.style.display = btn.dataset.example ? "block" : "none";
      }
    };

    treeRoot.querySelectorAll(".tree-node").forEach((btn) => {
      btn.addEventListener("click", () => {
        const li = btn.closest("li");
        if (li && li.classList.contains("tree-folder")) {
          li.classList.toggle("is-collapsed");
          const expanded = !li.classList.contains("is-collapsed");
          btn.setAttribute("aria-expanded", String(expanded));
        }
        showInfo(btn);
      });
    });

    const expandAll = document.getElementById("tree-expand-all");
    const collapseAll = document.getElementById("tree-collapse-all");
    if (expandAll) {
      expandAll.addEventListener("click", () => {
        treeRoot.querySelectorAll(".tree-folder").forEach((li) => {
          li.classList.remove("is-collapsed");
          const b = li.querySelector(":scope > .tree-node");
          if (b) b.setAttribute("aria-expanded", "true");
        });
      });
    }
    if (collapseAll) {
      collapseAll.addEventListener("click", () => {
        treeRoot.querySelectorAll(".tree-folder").forEach((li, idx) => {
          if (idx > 0) {
            li.classList.add("is-collapsed");
            const b = li.querySelector(":scope > .tree-node");
            if (b) b.setAttribute("aria-expanded", "false");
          }
        });
      });
    }
  }

  // 5. Prompt Tabs + 3-Column Compare Toggle (Bai 3)
  document.querySelectorAll(".task-block").forEach((block) => {
    const tabs = Array.from(block.querySelectorAll(".tab-btn"));
    const panels = Array.from(block.querySelectorAll(".tab-panel"));
    const compareBtn = block.querySelector(".compare-toggle");

    const activate = (targetId) => {
      tabs.forEach((t) => {
        const active = t.getAttribute("aria-controls") === targetId;
        t.setAttribute("aria-selected", String(active));
      });
      panels.forEach((p) => {
        p.hidden = p.id !== targetId;
      });
    };

    tabs.forEach((t) => {
      t.addEventListener("click", () => activate(t.getAttribute("aria-controls")));
    });

    if (compareBtn) {
      compareBtn.addEventListener("click", () => {
        const isCompare = block.classList.toggle("is-compare");
        compareBtn.textContent = isCompare ? "Quay lại chế độ Tab" : "So sánh 3 cột cùng lúc";
        compareBtn.setAttribute("aria-pressed", String(isCompare));
        if (!isCompare) {
          const sel = tabs.find((t) => t.getAttribute("aria-selected") === "true") || tabs[0];
          if (sel) activate(sel.getAttribute("aria-controls"));
        }
      });
    }
  });

  // 6. Global Lightbox for all evidence images
  const imgFrames = Array.from(document.querySelectorAll("figure.evidence .img-frame img, img[data-lightbox]"));
  if (imgFrames.length > 0) {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Xem ảnh minh chứng phóng to");
    lb.innerHTML =
      '<div class="lightbox-counter" id="lb-counter"></div>' +
      '<button class="lightbox-close" type="button" aria-label="Đóng ảnh">&times;</button>' +
      '<button class="lightbox-prev" type="button" aria-label="Ảnh trước">&#8249;</button>' +
      '<div class="lightbox-stage"><img id="lb-img" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt=""></div>' +
      '<button class="lightbox-next" type="button" aria-label="Ảnh tiếp theo">&#8250;</button>' +
      '<div class="lightbox-caption" id="lb-caption"></div>';
    document.body.appendChild(lb);

    const lbImg = lb.querySelector("#lb-img");
    const lbCap = lb.querySelector("#lb-caption");
    const lbCount = lb.querySelector("#lb-counter");
    let currentIdx = 0;

    const getCaption = (img) => {
      const fig = img.closest("figure");
      const cap = fig ? fig.querySelector("figcaption") : null;
      return (cap ? cap.textContent.trim() : "") || img.getAttribute("alt") || "";
    };

    const showAt = (idx) => {
      currentIdx = (idx + imgFrames.length) % imgFrames.length;
      const img = imgFrames[currentIdx];
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || "";
      lbCap.textContent = getCaption(img);
      lbCount.textContent = `${currentIdx + 1} / ${imgFrames.length}`;
      lb.classList.add("is-open");
      document.body.style.overflow = "hidden";
    };

    const closeLb = () => {
      lb.classList.remove("is-open");
      document.body.style.overflow = "";
    };

    imgFrames.forEach((img, idx) => {
      const trigger = img.closest(".img-frame") || img;
      trigger.setAttribute("tabindex", "0");
      trigger.setAttribute("role", "button");
      trigger.setAttribute("aria-label", "Phóng to: " + (img.alt || "ảnh minh chứng"));
      trigger.addEventListener("click", () => showAt(idx));
      trigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          showAt(idx);
        }
      });
    });

    lb.querySelector(".lightbox-close").addEventListener("click", closeLb);
    lb.querySelector(".lightbox-prev").addEventListener("click", () => showAt(currentIdx - 1));
    lb.querySelector(".lightbox-next").addEventListener("click", () => showAt(currentIdx + 1));
    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") showAt(currentIdx - 1);
      if (e.key === "ArrowRight") showAt(currentIdx + 1);
    });
  }
})();
