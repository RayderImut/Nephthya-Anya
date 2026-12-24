/* =========================================================
   NEPHTHYA ANYA — INTERACTIVE APPLICATION LOGIC
   Pure Vanilla JS (Zero Dependencies, 100% Static)
========================================================= */

(function () {
    const DATA = window.NEPHTHYA_DATA;
    if (!DATA) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let currentLang = "en";
    let currentFilter = "all";
    let currentTz = { label: "WIB", offset: 7 };
    let currentGalleryIndex = 1; // Default to showcase artwork

    try {
        const savedLang = localStorage.getItem("nephthya-lang");
        if (savedLang === "en" || savedLang === "id") currentLang = savedLang;
    } catch (e) {}

    function t(key) {
        return (DATA.i18n[currentLang] && DATA.i18n[currentLang][key]) || DATA.i18n.en[key] || key;
    }

    /* =========================================================
       TOAST & CLIPBOARD
    ========================================================= */
    const toastEl = document.getElementById("toast");
    let toastTimer = null;

    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("is-visible");
        }, 2200);
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
        } catch (err) {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
        }
        showToast(`${t("toast.copied")} ${text}`);
    }

    /* =========================================================
       NAVBAR & MOBILE MENU DRAWER
    ========================================================= */
    const navbar = document.getElementById("navbar");
    const menuToggle = document.getElementById("menuToggle");
    const navMenu = document.getElementById("navMenu");

    function closeMobileMenu() {
        if (!navMenu || !menuToggle) return;
        navMenu.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
    }

    if (menuToggle && navMenu) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navMenu.classList.toggle("active");
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });

        navMenu.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", closeMobileMenu);
        });

        document.addEventListener("click", (e) => {
            if (navMenu.classList.contains("active") && !navbar.contains(e.target)) {
                closeMobileMenu();
            }
        });
    }

    /* =========================================================
       SPLIT PERSONA THEME TOGGLE (TWILIGHT DARK / DIVINE LIGHT)
    ========================================================= */
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = document.getElementById("themeIcon");
    const themeLabel = document.getElementById("themeLabel");
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');

    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        const isDark = theme === "dark";
        if (themeToggle) themeToggle.setAttribute("aria-pressed", String(isDark));
        if (themeIcon) themeIcon.textContent = isDark ? "☽" : "☀";
        if (themeLabel) {
            themeLabel.setAttribute("data-i18n", isDark ? "theme.corrupted" : "theme.divine");
            themeLabel.textContent = t(isDark ? "theme.corrupted" : "theme.divine");
        }
        if (themeColorMeta) {
            themeColorMeta.setAttribute("content", isDark ? "#0b0e18" : "#fbf8f4");
        }
        try {
            localStorage.setItem("nephthya-theme", theme);
        } catch (e) {}
        window.dispatchEvent(new CustomEvent("nephthya:themechange", { detail: { theme } }));
    }

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const current = document.documentElement.getAttribute("data-theme") || "dark";
            applyTheme(current === "dark" ? "light" : "dark");
        });
    }

    /* =========================================================
       LANGUAGE TOGGLE (EN / ID)
    ========================================================= */
    const langToggle = document.getElementById("langToggle");
    const langLabel = document.getElementById("langLabel");

    function applyLanguage(lang) {
        currentLang = lang;
        document.documentElement.setAttribute("lang", lang);
        if (langLabel) langLabel.textContent = lang.toUpperCase();

        document.querySelectorAll("[data-i18n]").forEach((el) => {
            const key = el.getAttribute("data-i18n");
            if (key) el.textContent = t(key);
        });

        try {
            localStorage.setItem("nephthya-lang", lang);
        } catch (e) {}

        renderVideos();
        renderSchedule();
        renderGallery();
        renderHashtags();
        renderRules();
    }

    if (langToggle) {
        langToggle.addEventListener("click", () => {
            applyLanguage(currentLang === "en" ? "id" : "en");
        });
    }

    /* =========================================================
       3D INTERACTIVE TILT CARDS & HERO 3D STAGE
    ========================================================= */
    function bindTiltCard(card) {
        if (reducedMotion || !canHover || card.dataset.tiltBound === "1") return;
        card.dataset.tiltBound = "1";
        const maxTilt = Number(card.dataset.tiltMax) || 9;
        const glare = card.querySelector(".card-glare");

        card.addEventListener("pointermove", (e) => {
            const rect = card.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            const rotY = (px - 0.5) * maxTilt * 2;
            const rotX = (0.5 - py) * maxTilt * 2;
            card.style.transform = `perspective(950px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px)`;
            if (glare) {
                glare.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, var(--glare-color), transparent 62%)`;
            }
        });

        card.addEventListener("pointerleave", () => {
            card.style.transform = "";
        });
    }

    function initAllTiltCards() {
        document.querySelectorAll(".tilt-card").forEach(bindTiltCard);
    }

    // Hero 3D Stage interactive pointer + scroll parallax
    const heroStage = document.getElementById("heroStage3D");
    const heroStageInner = document.getElementById("heroStageInner");
    let heroRotX = 0;
    let heroRotY = 0;

    if (heroStage && heroStageInner && !reducedMotion && canHover) {
        heroStage.addEventListener("pointermove", (e) => {
            const rect = heroStage.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            heroRotY = px * 16;
            heroRotX = -py * 12;
            heroStageInner.style.transform = `rotateX(${heroRotX.toFixed(2)}deg) rotateY(${heroRotY.toFixed(2)}deg)`;
        });

        heroStage.addEventListener("pointerleave", () => {
            heroStageInner.style.transform = "rotateX(0deg) rotateY(0deg)";
        });
    }

    /* =========================================================
       SCROLL PROGRESS, ACTIVE NAV, REVEAL & SCROLL-TO-TOP
    ========================================================= */
    const progressBar = document.getElementById("scrollProgressBar");
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    const navLinks = Array.from(document.querySelectorAll(".nav-menu a[href^='#']"));
    const sections = navLinks
        .map((link) => document.querySelector(link.getAttribute("href")))
        .filter(Boolean);

    function handleScroll() {
        const y = window.scrollY;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (progressBar) {
            progressBar.style.width = `${Math.min(100, (y / maxScroll) * 100)}%`;
        }
        if (navbar) {
            navbar.classList.toggle("is-scrolled", y > 24);
        }
        if (scrollTopBtn) {
            scrollTopBtn.classList.toggle("is-visible", y > 480);
        }

        // Scroll spy active link
        const spyPos = y + 140;
        let activeId = sections[0] ? sections[0].id : "";
        for (const sec of sections) {
            if (sec.offsetTop <= spyPos) {
                activeId = sec.id;
            }
        }
        navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${activeId}`);
        });
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    if (scrollTopBtn) {
        scrollTopBtn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
        });
    }

    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    function observeReveals() {
        document.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
            revealObserver.observe(el);
        });
    }

    /* =========================================================
       CONTENT HUB (FILTER + DELAYED HOVER + MODAL PLAYER)
    ========================================================= */
    const videoGrid = document.getElementById("videoGrid");
    const videoModal = document.getElementById("videoModal");
    const videoModalTitle = document.getElementById("videoModalTitle");
    const videoModalFrame = document.getElementById("videoModalFrame");
    const videoModalLink = document.getElementById("videoModalLink");

    function openVideoModal(video) {
        if (!videoModal || !videoModalFrame) return;
        videoModalTitle.textContent = video.title[currentLang] || video.title.en;
        videoModalLink.href = video.url;
        videoModalFrame.innerHTML = `
            <iframe
                src="https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0"
                title="${video.title[currentLang] || video.title.en}"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
            ></iframe>
        `;
        videoModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        if (modalId === "videoModal" && videoModalFrame) {
            videoModalFrame.innerHTML = "";
        }
        document.body.style.overflow = "";
    }

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => closeModal(el.getAttribute("data-close-modal")));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeMobileMenu();
            closeModal("videoModal");
            closeModal("lightboxModal");
        }
    });

    function renderVideos() {
        if (!videoGrid) return;
        const filtered =
            currentFilter === "all"
                ? DATA.videos
                : DATA.videos.filter((v) => v.category === currentFilter);

        videoGrid.innerHTML = "";

        filtered.forEach((video) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "video-card tilt-card reveal is-visible";
            card.dataset.tiltMax = "8";

            const title = video.title[currentLang] || video.title.en;
            const desc = video.description[currentLang] || video.description.en;
            const badge = video.badge[currentLang] || video.badge.en;

            card.innerHTML = `
                <div class="card-glare" aria-hidden="true"></div>
                <div class="video-thumbnail" data-video-id="${video.id}">
                    <img
                        src="https://img.youtube.com/vi/${video.id}/maxresdefault.jpg"
                        alt="${title}"
                        loading="lazy"
                        decoding="async"
                    >
                    <div class="video-preview"></div>
                    <span class="video-play-badge" aria-hidden="true">▶</span>
                </div>
                <div class="video-info">
                    <div class="video-meta-row">
                        <span class="video-type">${badge}</span>
                        <span class="video-game">${video.game}</span>
                    </div>
                    <h3>${title}</h3>
                    <p>${desc}</p>
                </div>
            `;

            // Automatic fallback from maxresdefault -> hqdefault if missing
            const img = card.querySelector("img");
            if (img) {
                img.addEventListener("error", () => {
                    if (!img.dataset.fallbackUsed) {
                        img.dataset.fallbackUsed = "1";
                        img.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
                    }
                });
            }

            // Delayed hover preview on desktop (prevents accidental triggers)
            const thumb = card.querySelector(".video-thumbnail");
            const preview = card.querySelector(".video-preview");
            if (thumb && preview && canHover && !reducedMotion) {
                let hoverTimer = null;
                thumb.addEventListener("mouseenter", () => {
                    hoverTimer = setTimeout(() => {
                        preview.innerHTML = `
                            <iframe
                                src="https://www.youtube.com/embed/${video.id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${video.id}&playsinline=1"
                                allow="autoplay; encrypted-media"
                                loading="lazy"
                                title="${title} preview"
                            ></iframe>
                        `;
                        thumb.classList.add("preview-active");
                    }, 280);
                });

                thumb.addEventListener("mouseleave", () => {
                    clearTimeout(hoverTimer);
                    thumb.classList.remove("preview-active");
                    preview.innerHTML = "";
                });
            }

            card.addEventListener("click", () => openVideoModal(video));
            videoGrid.appendChild(card);
            bindTiltCard(card);
        });
    }

    document.querySelectorAll(".filter-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
            currentFilter = tab.getAttribute("data-filter") || "all";
            document.querySelectorAll(".filter-tab").forEach((b) => {
                const active = b === tab;
                b.classList.toggle("is-active", active);
                b.setAttribute("aria-selected", String(active));
            });
            renderVideos();
        });
    });

    /* =========================================================
       STREAM SCHEDULE WITH TIMEZONE CONVERTER
    ========================================================= */
    const scheduleGrid = document.getElementById("scheduleGrid");

    function convertWibTime(timeStr, targetOffset) {
        const [h, m] = timeStr.split(":").map(Number);
        const utcHours = h - 7;
        const shifted = ((utcHours + targetOffset) % 24 + 24) % 24;
        return `${String(shifted).padStart(2, "0")}:${String(m).padStart(2, "0")} ${currentTz.label}`;
    }

    function renderSchedule() {
        if (!scheduleGrid) return;
        scheduleGrid.innerHTML = "";

        DATA.schedule.forEach((slot) => {
            const card = document.createElement("article");
            card.className = "schedule-card tilt-card reveal is-visible";
            card.dataset.tiltMax = "8";
            card.innerHTML = `
                <div class="card-glare" aria-hidden="true"></div>
                <div class="schedule-top">
                    <span class="schedule-day">${slot.fullDay[currentLang]}</span>
                    <span class="schedule-time">${convertWibTime(slot.timeWib, currentTz.offset)}</span>
                </div>
                <span class="schedule-type">${slot.type[currentLang]}</span>
                <h3>${slot.title[currentLang]}</h3>
                <p>${slot.note[currentLang]}</p>
            `;
            scheduleGrid.appendChild(card);
            bindTiltCard(card);
        });
    }

    document.querySelectorAll(".tz-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            currentTz = {
                label: btn.getAttribute("data-tz") || "WIB",
                offset: Number(btn.getAttribute("data-offset")) || 0
            };
            document.querySelectorAll(".tz-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
            renderSchedule();
        });
    });

    /* =========================================================
       CHARACTER GALLERY & LIGHTBOX
    ========================================================= */
    const galleryThumbs = document.getElementById("galleryThumbs");
    const showcaseSourceWebp = document.getElementById("showcaseSourceWebp");
    const showcaseMainImg = document.getElementById("showcaseMainImg");
    const showcaseCaption = document.getElementById("showcaseCaption");
    const openLightboxBtn = document.getElementById("openLightboxBtn");
    const lightboxModal = document.getElementById("lightboxModal");
    const lightboxImg = document.getElementById("lightboxImg");
    const lightboxTitle = document.getElementById("lightboxTitle");
    const lightboxCaption = document.getElementById("lightboxCaption");

    function selectGalleryItem(idx) {
        const item = DATA.gallery[idx] || DATA.gallery[0];
        if (!item) return;
        currentGalleryIndex = idx;
        if (showcaseSourceWebp) showcaseSourceWebp.setAttribute("srcset", item.webp);
        if (showcaseMainImg) {
            showcaseMainImg.src = item.fallback;
            showcaseMainImg.alt = item.title[currentLang];
            showcaseMainImg.width = item.width;
            showcaseMainImg.height = item.height;
        }
        if (showcaseCaption) {
            showcaseCaption.textContent = item.caption[currentLang];
        }
        if (galleryThumbs) {
            galleryThumbs.querySelectorAll(".gallery-thumb").forEach((btn, i) => {
                btn.classList.toggle("is-active", i === idx);
                btn.setAttribute("aria-pressed", String(i === idx));
            });
        }
    }

    function openLightbox() {
        const item = DATA.gallery[currentGalleryIndex] || DATA.gallery[0];
        if (!item || !lightboxModal) return;
        lightboxImg.src = item.webp;
        lightboxImg.alt = item.title[currentLang];
        lightboxTitle.textContent = item.title[currentLang];
        lightboxCaption.textContent = item.caption[currentLang];
        lightboxModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function renderGallery() {
        if (!galleryThumbs) return;
        galleryThumbs.innerHTML = "";
        DATA.gallery.forEach((item, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `gallery-thumb${idx === currentGalleryIndex ? " is-active" : ""}`;
            btn.setAttribute("aria-pressed", String(idx === currentGalleryIndex));
            btn.innerHTML = `
                <img src="${item.webp}" alt="${item.title[currentLang]}" loading="lazy" decoding="async">
                <span>${item.tag[currentLang]}</span>
            `;
            btn.addEventListener("click", () => selectGalleryItem(idx));
            galleryThumbs.appendChild(btn);
        });
        selectGalleryItem(currentGalleryIndex);
    }

    if (openLightboxBtn) openLightboxBtn.addEventListener("click", openLightbox);
    if (showcaseMainImg) {
        showcaseMainImg.style.cursor = "zoom-in";
        showcaseMainImg.addEventListener("click", openLightbox);
    }

    /* =========================================================
       COMMUNITY HASHTAGS & OFFICIAL RULES
    ========================================================= */
    const hashtagGrid = document.getElementById("hashtagGrid");
    const rulesList = document.getElementById("rulesList");

    function renderHashtags() {
        if (!hashtagGrid) return;
        hashtagGrid.innerHTML = "";
        DATA.hashtags.forEach((item) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "hashtag-btn";
            btn.innerHTML = `
                <span>${item.label[currentLang]}</span>
                <strong>${item.tag}</strong>
            `;
            btn.addEventListener("click", () => copyText(item.tag));
            hashtagGrid.appendChild(btn);
        });
    }

    function renderRules() {
        if (!rulesList) return;
        rulesList.innerHTML = "";
        DATA.rules.forEach((rule) => {
            const li = document.createElement("li");
            li.textContent = rule[currentLang];
            rulesList.appendChild(li);
        });
    }

    // Copy Business Email
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    if (copyEmailBtn) {
        copyEmailBtn.addEventListener("click", () => {
            copyText(copyEmailBtn.getAttribute("data-copy") || DATA.meta.businessEmail);
        });
    }

    /* =========================================================
       UPGRADED BACKGROUND MUSIC PLAYER
    ========================================================= */
    const backgroundMusic = document.getElementById("backgroundMusic");
    const musicToggle = document.getElementById("musicToggle");
    const musicVolume = document.getElementById("musicVolume");

    if (backgroundMusic && musicToggle) {
        const musicStatus = musicToggle.querySelector(".music-status");

        const updateMusicButton = (isPlaying) => {
            musicToggle.classList.toggle("is-playing", isPlaying);
            musicToggle.setAttribute("aria-pressed", String(isPlaying));
            musicToggle.setAttribute("aria-label", isPlaying ? "Pause background music" : "Play background music");
            if (musicStatus) {
                musicStatus.textContent = isPlaying ? "ON" : "OFF";
            }
        };

        let savedVolume = 25;
        try {
            const v = Number(localStorage.getItem("nephthya-volume"));
            if (!Number.isNaN(v) && v >= 0 && v <= 100) savedVolume = v;
        } catch (e) {}

        backgroundMusic.volume = savedVolume / 100;
        if (musicVolume) {
            musicVolume.value = String(savedVolume);
            musicVolume.addEventListener("input", () => {
                const val = Number(musicVolume.value);
                backgroundMusic.volume = val / 100;
                try {
                    localStorage.setItem("nephthya-volume", String(val));
                } catch (e) {}
            });
        }

        musicToggle.addEventListener("click", async () => {
            try {
                if (backgroundMusic.paused) {
                    await backgroundMusic.play();
                    updateMusicButton(true);
                } else {
                    backgroundMusic.pause();
                    updateMusicButton(false);
                }
            } catch (error) {
                console.error("Background music could not be played:", error);
                updateMusicButton(false);
            }
        });

        backgroundMusic.addEventListener("play", () => updateMusicButton(true));
        backgroundMusic.addEventListener("pause", () => updateMusicButton(false));
        backgroundMusic.addEventListener("ended", () => updateMusicButton(false));
        updateMusicButton(false);
    }

    /* =========================================================
       INIT
    ========================================================= */
    const initialTheme = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(initialTheme);
    applyLanguage(currentLang);
    initAllTiltCards();
    observeReveals();
})();