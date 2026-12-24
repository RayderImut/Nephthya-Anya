/* =========================================================
   NEPHTHYA ANYA — INTERACTIVE SCROLL-DRIVEN 3D ENGINE
   Zero-dependency real-time 3D perspective renderer on Canvas:
   - Sacred Twilight Octahedron Crystal (lit faces + gold edges)
   - Triple Tilted Orbital Astrolabe Rings
   - Egyptian Ankh 3D Wireframe Emblem
   - 18 Floating 3D Geometric Shards
   - 110 Depth-Sorted 3D Celestial Dust Particles
   Reacts smoothly to scroll progress, scroll velocity, pointer
   position, and Split Persona theme (Divine Light / Twilight Dark).
========================================================= */

(function () {
    const canvas = document.getElementById("scene3d");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Theme palettes (Divine Alabaster/Gold/Rose vs Corrupted Obsidian/Gold/Rose/Cyan)
    function getPalette() {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        if (isDark) {
            return {
                gold: [242, 196, 100],
                rose: [240, 104, 150],
                cyan: [91, 214, 220],
                facetA: [36, 30, 58],
                facetB: [76, 42, 72],
                wireAlpha: 0.55,
                ringAlpha: 0.34,
                starAlpha: 0.72,
                glowInner: "rgba(242, 196, 100, 0.22)",
                glowMid: "rgba(240, 104, 150, 0.12)",
                glowOuter: "rgba(10, 13, 22, 0)"
            };
        }
        return {
            gold: [204, 146, 44],
            rose: [212, 92, 144],
            cyan: [110, 96, 188],
            facetA: [252, 240, 222],
            facetB: [244, 214, 232],
            wireAlpha: 0.48,
            ringAlpha: 0.28,
            starAlpha: 0.55,
            glowInner: "rgba(232, 185, 89, 0.20)",
            glowMid: "rgba(222, 126, 174, 0.12)",
            glowOuter: "rgba(255, 251, 248, 0)"
        };
    }

    // 3D math helpers
    function rotX(p, a) {
        const c = Math.cos(a), s = Math.sin(a);
        return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
    }
    function rotY(p, a) {
        const c = Math.cos(a), s = Math.sin(a);
        return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
    }
    function rotZ(p, a) {
        const c = Math.cos(a), s = Math.sin(a);
        return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
    }
    function project(p, cx, cy, fov) {
        const z = p.z + fov;
        if (z <= 20) return null;
        const scale = fov / z;
        return { x: cx + p.x * scale, y: cy + p.y * scale, scale, z };
    }

    // Main Octahedron Crystal geometry (elongated Egyptian obelisk crystal)
    const crystalVerts = [
        { x: 0, y: -155, z: 0 },
        { x: 86, y: 0, z: 0 },
        { x: 0, y: 0, z: 86 },
        { x: -86, y: 0, z: 0 },
        { x: 0, y: 0, z: -86 },
        { x: 0, y: 155, z: 0 }
    ];
    const crystalFaces = [
        [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
        [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]
    ];

    // Floating 3D Shards (tetrahedrons & diamonds)
    const shardCount = width < 700 ? 10 : 18;
    const shards = [];
    for (let i = 0; i < shardCount; i++) {
        const angle = (i / shardCount) * Math.PI * 2;
        const radius = 210 + (i % 4) * 105;
        shards.push({
            bx: Math.cos(angle) * radius,
            by: ((i * 137) % 680) - 340,
            bz: ((i * 97) % 520) - 260,
            size: 14 + (i % 4) * 7,
            rx: i * 0.7,
            ry: i * 1.1,
            speed: 0.35 + (i % 5) * 0.14,
            tone: i % 3
        });
    }

    // 3D Celestial Dust / Stars
    const starCount = width < 700 ? 60 : 110;
    const stars = [];
    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: (Math.random() - 0.5) * 1600,
            y: (Math.random() - 0.5) * 1100,
            z: (Math.random() - 0.5) * 900,
            r: 1.1 + Math.random() * 2.1,
            tone: i % 3,
            phase: Math.random() * Math.PI * 2
        });
    }

    // Interaction state
    let pointerX = 0, pointerY = 0;
    let targetPointerX = 0, targetPointerY = 0;
    let scrollProgress = 0;
    let smoothScroll = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    function updateScroll() {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        const dy = window.scrollY - lastScrollY;
        scrollVelocity = Math.max(-45, Math.min(45, scrollVelocity * 0.6 + dy * 0.35));
        lastScrollY = window.scrollY;
    }

    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("pointermove", (e) => {
        targetPointerX = (e.clientX / width - 0.5) * 2;
        targetPointerY = (e.clientY / height - 0.5) * 2;
    }, { passive: true });

    // Helper: draw 3D orbital ring
    function drawRing(radius, tiltX, tiltY, tiltZ, cx, cy, fov, color, alpha, dashed) {
        const steps = 64;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            let p = { x: Math.cos(a) * radius, y: Math.sin(a) * radius, z: 0 };
            p = rotX(p, tiltX);
            p = rotY(p, tiltY);
            p = rotZ(p, tiltZ);
            const pr = project(p, cx, cy, fov);
            if (!pr) continue;
            if (!started) {
                ctx.moveTo(pr.x, pr.y);
                started = true;
            } else {
                ctx.lineTo(pr.x, pr.y);
            }
        }
        ctx.save();
        if (dashed) ctx.setLineDash([5, 9]);
        ctx.strokeStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
    }

    // Helper: draw 3D Ankh emblem
    function drawAnkh(scale, rx, ry, rz, cx, cy, fov, color, alpha) {
        const loopPts = [];
        const loopSteps = 22;
        for (let i = 0; i <= loopSteps; i++) {
            const a = (i / loopSteps) * Math.PI * 2;
            loopPts.push({
                x: Math.sin(a) * 26 * scale,
                y: (-56 + Math.cos(a) * 32) * scale,
                z: 0
            });
        }
        const stem = [
            { x: 0, y: -24 * scale, z: 0 },
            { x: 0, y: 78 * scale, z: 0 }
        ];
        const bar = [
            { x: -46 * scale, y: -6 * scale, z: 0 },
            { x: 46 * scale, y: -6 * scale, z: 0 }
        ];

        function transformAndProject(pt) {
            let p = rotX(pt, rx);
            p = rotY(p, ry);
            p = rotZ(p, rz);
            return project(p, cx, cy, fov);
        }

        ctx.save();
        ctx.strokeStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";

        // Loop
        ctx.beginPath();
        loopPts.forEach((pt, idx) => {
            const pr = transformAndProject(pt);
            if (!pr) return;
            if (idx === 0) ctx.moveTo(pr.x, pr.y);
            else ctx.lineTo(pr.x, pr.y);
        });
        ctx.stroke();

        // Stem & Crossbar
        [stem, bar].forEach((seg) => {
            const p0 = transformAndProject(seg[0]);
            const p1 = transformAndProject(seg[1]);
            if (p0 && p1) {
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.stroke();
            }
        });
        ctx.restore();
    }

    // Draw small 3D shard (octahedron)
    function drawShard(s, t, cx, cy, fov, pal) {
        const sz = s.size;
        const pts = [
            { x: 0, y: -sz * 1.4, z: 0 },
            { x: sz, y: 0, z: 0 },
            { x: 0, y: 0, z: sz },
            { x: -sz, y: 0, z: 0 },
            { x: 0, y: 0, z: -sz },
            { x: 0, y: sz * 1.4, z: 0 }
        ];

        const aX = s.rx + t * s.speed + smoothScroll * 5.0;
        const aY = s.ry + t * (s.speed * 0.8) + pointerX * 0.6;
        const offsetX = s.bx + Math.sin(t * 0.4 + s.rx) * 28 - pointerX * 35;
        const offsetY = s.by + Math.cos(t * 0.35 + s.ry) * 24 - (smoothScroll - 0.5) * 420 - pointerY * 28;
        const offsetZ = s.bz + Math.sin(smoothScroll * Math.PI * 2 + s.rx) * 90;

        const proj = pts.map((pt) => {
            let p = rotX(pt, aX);
            p = rotY(p, aY);
            p.x += offsetX;
            p.y += offsetY;
            p.z += offsetZ;
            return project(p, cx, cy, fov);
        });
        if (proj.some((p) => !p)) return;

        const col = s.tone === 0 ? pal.gold : s.tone === 1 ? pal.rose : pal.cyan;
        const depthAlpha = Math.max(0.08, Math.min(0.42, proj[0].scale * 0.45));

        ctx.beginPath();
        // Silhouette diamond + internal facets
        const edges = [
            [0, 1], [0, 2], [0, 3], [0, 4],
            [5, 1], [5, 2], [5, 3], [5, 4],
            [1, 2], [2, 3], [3, 4], [4, 1]
        ];
        edges.forEach(([a, b]) => {
            ctx.moveTo(proj[a].x, proj[a].y);
            ctx.lineTo(proj[b].x, proj[b].y);
        });
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${depthAlpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    let startTime = performance.now();
    let rafId = null;

    function render(now) {
        const t = (now - startTime) * 0.001;
        pointerX += (targetPointerX - pointerX) * 0.06;
        pointerY += (targetPointerY - pointerY) * 0.06;
        smoothScroll += (scrollProgress - smoothScroll) * 0.07;
        scrollVelocity *= 0.9;

        const pal = getPalette();
        const fov = Math.min(width, height) * 1.05 + 320;

        ctx.clearRect(0, 0, width, height);

        // Anchor center moves smoothly across screen as user scrolls through sections
        const anchorX = width * (0.5 + Math.sin(smoothScroll * Math.PI * 2.4 + 0.65) * (width < 768 ? 0.14 : 0.24)) - pointerX * 26;
        const anchorY = height * (0.48 + Math.cos(smoothScroll * Math.PI * 2.0) * 0.08) - pointerY * 22;

        // Soft volumetric radial aura behind 3D focal object
        const grad = ctx.createRadialGradient(anchorX, anchorY, 10, anchorX, anchorY, Math.min(width, height) * 0.46);
        grad.addColorStop(0, pal.glowInner);
        grad.addColorStop(0.45, pal.glowMid);
        grad.addColorStop(1, pal.glowOuter);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // 1. 3D Celestial Dust Particles (depth warp on scroll)
        for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            if (!reducedMotion) {
                st.z -= 0.45 + Math.abs(scrollVelocity) * 0.35;
                if (st.z < -420) st.z = 480;
            }
            const p = {
                x: st.x - pointerX * 45,
                y: st.y - (smoothScroll - 0.5) * 320 - pointerY * 35,
                z: st.z
            };
            const pr = project(p, width * 0.5, height * 0.5, fov);
            if (!pr) continue;
            const twinkle = 0.6 + 0.4 * Math.sin(t * 2.2 + st.phase);
            const col = st.tone === 0 ? pal.gold : st.tone === 1 ? pal.rose : pal.cyan;
            const alpha = Math.max(0.05, Math.min(pal.starAlpha, pr.scale * 0.75)) * twinkle;
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, Math.max(0.7, st.r * pr.scale), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha})`;
            ctx.fill();
        }

        // 2. Floating 3D Shards
        for (let i = 0; i < shards.length; i++) {
            drawShard(shards[i], t, width * 0.5, height * 0.5, fov, pal);
        }

        // 3. Distant rotating 3D Ankh emblem on opposite side
        const ankhX = width - anchorX;
        const ankhY = height * (0.52 - Math.cos(smoothScroll * Math.PI * 1.8) * 0.12);
        const ankhScale = width < 700 ? 0.78 : 1.15;
        drawAnkh(
            ankhScale,
            0.25 + smoothScroll * 1.6 + pointerY * 0.35,
            t * 0.35 + smoothScroll * 3.8 + pointerX * 0.45,
            Math.sin(t * 0.25) * 0.12,
            ankhX,
            ankhY,
            fov,
            pal.gold,
            0.22
        );

        // 4. Triple Tilted 3D Orbital Astrolabe Rings around main crystal
        const ringScale = width < 700 ? 0.72 : 1;
        drawRing(
            205 * ringScale,
            1.15 + smoothScroll * 2.4 + pointerY * 0.3,
            t * 0.28 + smoothScroll * 2.2 + pointerX * 0.35,
            0.35,
            anchorX, anchorY, fov, pal.gold, pal.ringAlpha, false
        );
        drawRing(
            245 * ringScale,
            0.55 - smoothScroll * 1.9 + pointerY * 0.2,
            -t * 0.22 + smoothScroll * 3.1,
            -0.5,
            anchorX, anchorY, fov, pal.rose, pal.ringAlpha * 0.85, true
        );
        drawRing(
            165 * ringScale,
            1.45 + Math.sin(t * 0.3) * 0.25,
            t * 0.42 - smoothScroll * 2.8,
            0.8,
            anchorX, anchorY, fov, pal.cyan, pal.ringAlpha * 0.75, false
        );

        // 5. Sacred Twilight 3D Octahedron Crystal (with painter's algorithm depth sort + directional lighting)
        const cScale = (width < 700 ? 0.68 : 0.92) * (1 + Math.sin(smoothScroll * Math.PI) * 0.12);
        const crx = 0.32 + smoothScroll * Math.PI * 2.2 + pointerY * 0.45;
        const cry = t * 0.42 + smoothScroll * Math.PI * 3.2 + pointerX * 0.65;
        const crz = Math.sin(t * 0.35) * 0.18;

        const transformed = crystalVerts.map((v) => {
            let p = { x: v.x * cScale, y: v.y * cScale, z: v.z * cScale };
            p = rotX(p, crx);
            p = rotY(p, cry);
            p = rotZ(p, crz);
            return p;
        });

        // Sort faces back-to-front
        const lightDir = { x: 0.45, y: -0.65, z: -0.62 };
        const sortedFaces = crystalFaces.map((f, idx) => {
            const a = transformed[f[0]], b = transformed[f[1]], c = transformed[f[2]];
            const avgZ = (a.z + b.z + c.z) / 3;
            // Face normal
            const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
            const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
            const nx = uy * vz - uz * vy;
            const ny = uz * vx - ux * vz;
            const nz = ux * vy - uy * vx;
            const len = Math.hypot(nx, ny, nz) || 1;
            const ndotl = Math.max(0.15, (nx * lightDir.x + ny * lightDir.y + nz * lightDir.z) / len);
            return { f, avgZ, ndotl, idx };
        }).sort((m, n) => n.avgZ - m.avgZ);

        sortedFaces.forEach(({ f, ndotl, idx }) => {
            const p0 = project(transformed[f[0]], anchorX, anchorY, fov);
            const p1 = project(transformed[f[1]], anchorX, anchorY, fov);
            const p2 = project(transformed[f[2]], anchorX, anchorY, fov);
            if (!p0 || !p1 || !p2) return;

            const baseCol = idx < 4 ? pal.facetA : pal.facetB;
            const r = Math.min(255, Math.round(baseCol[0] * (0.65 + ndotl * 0.65)));
            const g = Math.min(255, Math.round(baseCol[1] * (0.65 + ndotl * 0.65)));
            const b = Math.min(255, Math.round(baseCol[2] * (0.65 + ndotl * 0.65)));

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.closePath();
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.24)`;
            ctx.fill();
            ctx.strokeStyle = `rgba(${pal.gold[0]}, ${pal.gold[1]}, ${pal.gold[2]}, ${pal.wireAlpha * (0.55 + ndotl * 0.45)})`;
            ctx.lineWidth = 1.15;
            ctx.stroke();
        });

        if (!reducedMotion && !document.hidden) {
            rafId = requestAnimationFrame(render);
        }
    }

    function start() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(render);
    }

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !reducedMotion) {
            start();
        }
    });

    // Re-render one frame on theme change even if reducedMotion is enabled
    window.addEventListener("nephthya:themechange", () => {
        if (reducedMotion) render(performance.now());
    });

    updateScroll();
    start();
})();
