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
            themeColorMeta.setAttribute("content", isDark ? "#0b0e18" : "#fdf2f7");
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
       3D INTERACTIVE TILT CARDS & LIVE2D-STYLE HERO CHARACTER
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

    // Fallback 2.5D cursor tracking only when WebGL #live2dCanvas is unavailable
    const live2dCanvas = document.getElementById("live2dCanvas");
    const heroStageInner = document.getElementById("heroStageInner");
    const mainCharacterImg = document.querySelector(".main-character");
    const characterGlow = document.querySelector(".character-glow");

    if (!live2dCanvas && heroStageInner && mainCharacterImg && !reducedMotion) {
        let targetX = 0;
        let targetY = 0;
        let curX = 0;
        let curY = 0;
        let velX = 0;
        let lastX = 0;
        const t0 = performance.now();

        window.addEventListener(
            "pointermove",
            (e) => {
                const rect = heroStageInner.getBoundingClientRect();
                const cx = rect.left + rect.width * 0.5;
                const cy = rect.top + rect.height * 0.42;
                targetX = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.52)));
                targetY = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.52)));
            },
            { passive: true }
        );

        window.addEventListener("pointerleave", () => {
            targetX = 0;
            targetY = 0;
        });

        function animateHeroCharacter(now) {
            if (!document.hidden) {
                const t = (now - t0) * 0.001;
                curX += (targetX - curX) * 0.085;
                curY += (targetY - curY) * 0.085;
                velX = (curX - lastX) * 26;
                lastX = curX;

                // Subtle idle breathing & gentle float (Live2D idle motion feel)
                const breathY = Math.sin(t * 1.9) * 6.5;
                const breathScaleY = 1 + Math.sin(t * 1.9 - 0.4) * 0.012;
                const breathScaleX = 1 - Math.sin(t * 1.9 - 0.4) * 0.006;
                const idleSwayZ = Math.sin(t * 0.95) * 0.8;

                // Stage rotates in 3D space toward cursor
                const stageRotY = curX * 14;
                const stageRotX = -curY * 10;
                heroStageInner.style.transform = `rotateX(${stageRotX.toFixed(2)}deg) rotateY(${stageRotY.toFixed(2)}deg)`;

                // Main character leans, shifts & breathes independently for 2.5D depth
                const charMoveX = curX * 16;
                const charMoveY = curY * 11 + breathY;
                const charRotY = curX * 9;
                const charRotX = -curY * 6;
                const charRotZ = idleSwayZ + curX * 2.2 + Math.max(-3, Math.min(3, velX));

                mainCharacterImg.style.transform =
                    `translate3d(${charMoveX.toFixed(2)}px, ${charMoveY.toFixed(2)}px, 48px) ` +
                    `rotateX(${charRotX.toFixed(2)}deg) rotateY(${charRotY.toFixed(2)}deg) rotateZ(${charRotZ.toFixed(2)}deg) ` +
                    `scale(${breathScaleX.toFixed(4)}, ${breathScaleY.toFixed(4)})`;

                if (characterGlow) {
                    const glowX = -curX * 18;
                    const glowY = -curY * 14;
                    characterGlow.style.transform = `translate3d(${glowX.toFixed(2)}px, ${glowY.toFixed(2)}px, -40px)`;
                }
            }
            requestAnimationFrame(animateHeroCharacter);
        }

        requestAnimationFrame(animateHeroCharacter);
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

    let activeVideos = [...DATA.videos];

    function classifyVideoTitle(title) {
        const low = (title || "").toLowerCase();
        if (/(karaoke|cover|song|singing|nyanyi|musik|\bmv\b)/.test(low)) {
            return { category: "music", badge: { en: "MUSIC", id: "MUSIK" } };
        }
        if (/(freetalk|zatsudan|intro|q&a|debut|ngobrol)/.test(low)) {
            return { category: "intro", badge: { en: "FREETALK", id: "FREETALK" } };
        }
        return { category: "streams", badge: { en: "LATEST", id: "TERBARU" } };
    }

    function mergeVideos(latestList) {
        const seen = new Set();
        const merged = [];
        [...latestList, ...DATA.videos].forEach((v) => {
            if (v && v.id && !seen.has(v.id)) {
                seen.add(v.id);
                merged.push(v);
            }
        });
        return merged;
    }

    const communityStatEl = document.getElementById("communityStatVal");
    let syncedSubscriberLabel = "";

    function applySubscriberCount(rawCount) {
        if (!rawCount || typeof rawCount !== "string") return;
        const clean = rawCount.trim();
        if (!clean) return;
        syncedSubscriberLabel = `${clean} Mummy`;
        if (DATA.i18n.en) DATA.i18n.en["hero.statFansVal"] = syncedSubscriberLabel;
        if (DATA.i18n.id) DATA.i18n.id["hero.statFansVal"] = syncedSubscriberLabel;
        if (communityStatEl) communityStatEl.textContent = syncedSubscriberLabel;
    }

    async function syncLatestYouTubeVideos() {
        let syncedFromFile = [];
        let channelId = "";

        try {
            const res = await fetch("data/videos.json", { cache: "no-store" });
            if (res.ok) {
                const payload = await res.json();
                channelId = (payload && payload.channelId) || "";
                if (payload && payload.subscriberCount) {
                    applySubscriberCount(payload.subscriberCount);
                }
                if (Array.isArray(payload && payload.videos) && payload.videos.length > 0) {
                    syncedFromFile = payload.videos;
                    activeVideos = mergeVideos(syncedFromFile);
                    renderVideos();
                }
            }
        } catch (e) {}

        if (!channelId) return;

        // Optional live client-side RSS refresh (cached 15 minutes in sessionStorage)
        try {
            const cacheKey = "nephthya-rss-cache";
            const cachedRaw = sessionStorage.getItem(cacheKey);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw);
                if (Date.now() - cached.ts < 15 * 60 * 1000 && Array.isArray(cached.videos)) {
                    activeVideos = mergeVideos(cached.videos);
                    renderVideos();
                    return;
                }
            }

            const rssUrl = encodeURIComponent(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
            const rssRes = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
            if (!rssRes.ok) return;
            const rssJson = await rssRes.json();
            if (!Array.isArray(rssJson && rssJson.items) || rssJson.items.length === 0) return;

            const liveList = rssJson.items
                .map((item) => {
                    const link = item.link || "";
                    const idMatch = link.match(/(?:v=|\/live\/|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
                    const id = idMatch ? idMatch[1] : "";
                    if (!id) return null;
                    const title = item.title || "Nephthya Anya Video";
                    const pubDate = (item.pubDate || "").slice(0, 10);
                    const cls = classifyVideoTitle(title);
                    return {
                        id,
                        url: link || `https://www.youtube.com/watch?v=${id}`,
                        category: cls.category,
                        badge: cls.badge,
                        title: { en: title, id: title },
                        description: {
                            en: "Latest upload on Nephthya Anya Ch. [ UVER ID ].",
                            id: "Unggahan terbaru di Nephthya Anya Ch. [ UVER ID ]."
                        },
                        game: "YouTube",
                        published: pubDate
                    };
                })
                .filter(Boolean);

            if (liveList.length > 0) {
                sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), videos: liveList }));
                activeVideos = mergeVideos(liveList);
                renderVideos();
            }
        } catch (e) {}
    }

    function formatVideoDate(rawDate, lang) {
        if (!rawDate) return "";
        const match = String(rawDate).match(/(\d{4})-(\d{2})-(\d{2})/);
        if (!match) return "";
        const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
        if (Number.isNaN(dt.getTime())) return "";
        return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC"
        }).format(dt);
    }

    function resolveVideoDate(video) {
        if (video.published) return video.published;
        const fallback = DATA.videos.find((v) => v.id === video.id);
        return (fallback && fallback.published) || "";
    }

    function renderVideos() {
        if (!videoGrid) return;
        const filtered =
            currentFilter === "all"
                ? activeVideos
                : activeVideos.filter((v) => v.category === currentFilter);

        videoGrid.innerHTML = "";

        filtered.forEach((video) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "video-card tilt-card reveal is-visible";
            card.dataset.tiltMax = "8";

            const title = video.title[currentLang] || video.title.en;
            const desc = video.description[currentLang] || video.description.en;
            const badge = video.badge[currentLang] || video.badge.en;
            const formattedDate = formatVideoDate(resolveVideoDate(video), currentLang);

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
                    ${formattedDate ? `<time class="video-date" datetime="${resolveVideoDate(video)}">${formattedDate}</time>` : ""}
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
    syncLatestYouTubeVideos();
})();