/* =========================================================
   NEPHTHYA ANYA — FULL MULTI-ZONE WEBGL LIVE2D PHYSICS RIG
   High-density 36x56 GPU deformable mesh on transparent sprite:
   - True 3D cylindrical head yaw/pitch/roll tracking cursor
   - Independent body sway/twist around hip pivot + breathing
   - Multi-zone spring-damper hair physics (bangs + long locks)
   - Soft 2-axis damped spring chest physics (VTuber standard)
   - Beach-breeze cloth wave & lag for sheer sleeves + dress hem
   - Automatic natural eye blink, idle micro-look & click reaction
========================================================= */

(function () {
    const canvas = document.getElementById("live2dCanvas");
    const fallbackImg = document.getElementById("live2dFallback");
    const stage = document.getElementById("heroStage3D");
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        powerPreference: "high-performance"
    });

    if (!gl) {
        canvas.style.display = "none";
        if (fallbackImg) fallbackImg.style.display = "block";
        return;
    }

    const vsSource = `
        attribute vec2 a_uv;
        varying vec2 v_uv;

        uniform float u_time;       // elapsed seconds for organic waves
        uniform vec2 u_head;        // x: yaw (-1..1), y: pitch (-1..1)
        uniform float u_headRoll;   // head tilt radians around neck
        uniform vec2 u_body;        // body follow (-1..1)
        uniform float u_bodyRoll;   // torso sway radians around hip
        uniform vec2 u_hair;        // spring-lagged hair sway (x, y)
        uniform vec2 u_chest;       // damped 2-axis chest physics (x, y)
        uniform vec2 u_cloth;       // cloth & sleeve spring sway (x, y)
        uniform float u_breath;     // 0..1 breathing cycle
        uniform float u_blink;      // 0..1 eye blink closure
        uniform float u_bounce;     // click happy bounce

        float gauss(float d, float sigma) {
            return exp(-(d * d) / (2.0 * sigma * sigma));
        }

        vec2 rotateAround(vec2 p, vec2 pivot, float angle) {
            float c = cos(angle);
            float s = sin(angle);
            vec2 r = p - pivot;
            return pivot + vec2(r.x * c - r.y * s, r.x * s + r.y * c);
        }

        void main() {
            vec2 uv = a_uv;
            float scale = 0.89;
            vec2 pos = vec2((uv.x - 0.5) * 2.0 * scale, (0.5 - uv.y) * 2.0 * scale);

            // =====================================================
            // 1. BODY SWAY, TWIST & BREATHING (Hip pivot at y=0.92)
            // =====================================================
            vec2 hipPivot = vec2(0.0, (0.5 - 0.92) * 2.0 * scale);
            float torsoWeight = smoothstep(0.98, 0.30, uv.y);
            pos = rotateAround(pos, hipPivot, u_bodyRoll * torsoWeight);

            // Subtle torso 3D turn & vertical follow
            pos.x += u_body.x * 0.042 * torsoWeight;
            pos.y += (-u_body.y * 0.022 + u_bounce * 0.05) * torsoWeight;

            // Organic breathing: shoulders & upper torso rise and expand gently
            float upperTorso = smoothstep(0.82, 0.24, uv.y);
            float ribExpand = gauss(uv.y - 0.44, 0.14) * gauss(uv.x - 0.5, 0.28);
            pos.y += u_breath * 0.020 * upperTorso;
            pos.x *= 1.0 + u_breath * 0.015 * ribExpand;

            // =====================================================
            // 2. SOFT CHEST / BUST SPRING PHYSICS (V: 0.38..0.52)
            // =====================================================
            float leftChest = gauss(uv.x - 0.425, 0.072) * gauss(uv.y - 0.445, 0.056);
            float rightChest = gauss(uv.x - 0.575, 0.072) * gauss(uv.y - 0.445, 0.056);
            float chestMask = clamp(leftChest + rightChest, 0.0, 1.0);

            pos.x += u_chest.x * 0.032 * chestMask;
            pos.y += u_chest.y * 0.038 * chestMask;
            // Subtle squash/stretch volume preservation during bounce
            pos.x += (uv.x - 0.5) * (-u_chest.y * 0.08) * chestMask;

            // =====================================================
            // 3. CLOTH, SHEER SLEEVES & SUMMER DRESS FLUTTER
            // =====================================================
            // Sheer off-shoulder beach cardigan sleeves (outer left & right)
            float sleeveSide = smoothstep(0.18, 0.33, abs(uv.x - 0.5));
            float sleeveVert = smoothstep(0.34, 0.52, uv.y) * smoothstep(0.88, 0.72, uv.y);
            float sleeveMask = sleeveSide * sleeveVert;
            float sleeveWave = sin(u_time * 2.3 + uv.y * 9.0 + uv.x * 4.0) * 0.012;
            pos.x += (u_cloth.x * 0.062 + sleeveWave) * sleeveMask;
            pos.y += (u_cloth.y * 0.024 + cos(u_time * 2.1 + uv.y * 7.0) * 0.006) * sleeveMask;

            // Dress skirt & ruffles (V: 0.55..0.93)
            float dressMask = smoothstep(0.52, 0.78, uv.y) * smoothstep(0.98, 0.86, uv.y) * gauss(uv.x - 0.5, 0.34);
            float dressWave = sin(u_time * 2.1 + uv.x * 11.0 - uv.y * 4.0) * 0.011;
            pos.x += (u_cloth.x * 0.048 + dressWave) * dressMask;
            pos.y += sin(u_time * 2.5 + uv.x * 9.0) * 0.005 * dressMask;

            // =====================================================
            // 4. TRUE 3D HEAD TURN (YAW, PITCH, ROLL AROUND NECK)
            // =====================================================
            // Head region (V: 0.02..0.28), Neck pivot: (0.50, 0.275)
            float headMask = smoothstep(0.305, 0.215, uv.y) * gauss(uv.x - 0.5, 0.30);
            float faceCenter = gauss(uv.x - 0.5, 0.145) * gauss(uv.y - 0.172, 0.078);
            float upperHead = smoothstep(0.295, 0.13, uv.y);

            // Cylindrical 3D head rotation: center facial features travel further than outer contour
            float yawShift = u_head.x * (0.056 * headMask + 0.064 * faceCenter);
            float pitchShift = -u_head.y * (0.046 * headMask + 0.042 * faceCenter);

            // Perspective foreshortening on the turned cheek
            float dx = uv.x - 0.5;
            float dy = uv.y - 0.172;
            float perspX = 1.0 - u_head.x * dx * 0.34 * upperHead;
            float perspY = 1.0 + u_head.y * dy * 0.24 * upperHead;

            pos.x = pos.x * perspX + yawShift;
            pos.y = pos.y * perspY + pitchShift;

            // Rotate head around neck joint
            vec2 neckPivot = vec2(0.0, (0.5 - 0.275) * 2.0 * scale);
            pos = rotateAround(pos, neckPivot, u_headRoll * headMask);

            // =====================================================
            // 5. MULTI-LAYER HAIR PHYSICS (BANGS + LONG PINK LOCKS)
            // =====================================================
            // Front bangs sway gently with head acceleration
            float bangsMask = gauss(uv.x - 0.5, 0.12) * gauss(uv.y - 0.12, 0.065);
            pos.x += (u_hair.x * 0.024 + sin(u_time * 2.6 + uv.x * 12.0) * 0.004) * bangsMask;

            // Long flowing pink side hair (extends from head down past shoulders)
            float longHairSide = smoothstep(0.10, 0.26, abs(uv.x - 0.5)) * smoothstep(0.42, 0.24, abs(uv.x - 0.5));
            float longHairVert = smoothstep(0.11, 0.26, uv.y) * smoothstep(0.60, 0.44, uv.y);
            float longHairMask = longHairSide * longHairVert;
            float hairBreeze = sin(u_time * 2.7 + uv.y * 10.0 + sign(uv.x - 0.5) * 1.2) * 0.013;
            pos.x += (u_hair.x * 0.072 + hairBreeze) * longHairMask;
            pos.y += (u_hair.y * 0.022 - abs(u_hair.x) * 0.014) * longHairMask;

            // =====================================================
            // 6. NATURAL EYE BLINK (UV.y ~ 0.168)
            // =====================================================
            if (u_blink > 0.001) {
                float leftEye = gauss(uv.x - 0.436, 0.044) * gauss(uv.y - 0.168, 0.022);
                float rightEye = gauss(uv.x - 0.564, 0.044) * gauss(uv.y - 0.168, 0.022);
                float eyeMask = clamp(leftEye + rightEye, 0.0, 1.0);
                float eyeLineY = (0.5 - 0.168) * 2.0 * scale + pitchShift;
                pos.y = mix(pos.y, eyeLineY, eyeMask * u_blink * 0.78);
            }

            v_uv = uv;
            gl_Position = vec4(pos, 0.0, 1.0);
        }
    `;

    const fsSource = `
        precision mediump float;
        varying vec2 v_uv;
        uniform sampler2D u_tex;
        uniform vec2 u_head;

        void main() {
            vec4 col = texture2D(u_tex, v_uv);
            if (col.a < 0.02) discard;

            // Subtle 3D directional rim light shift as Nephthya turns her head
            float lightShift = (v_uv.x - 0.5) * u_head.x * 0.065;
            col.rgb = clamp(col.rgb + lightShift, 0.0, 1.0);

            gl_FragColor = col;
        }
    `;

    function compileShader(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error("Live2D rig shader error:", gl.getShaderInfoLog(shader));
            return null;
        }
        return shader;
    }

    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(gl.LINK_STATUS)) {
        console.error("Live2D rig link error:", gl.getProgramInfoLog(program));
        return;
    }
    gl.useProgram(program);

    // High-density 36 x 56 mesh grid for silky-smooth organic rigging
    const cols = 36;
    const rows = 56;
    const vertices = [];
    const indices = [];

    for (let r = 0; r <= rows; r++) {
        const v = r / rows;
        for (let c = 0; c <= cols; c++) {
            vertices.push(c / cols, v);
        }
    }

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const i0 = r * (cols + 1) + c;
            const i1 = i0 + 1;
            const i2 = i0 + (cols + 1);
            const i3 = i2 + 1;
            indices.push(i0, i1, i2, i1, i3, i2);
        }
    }

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    const aUv = gl.getAttribLocation(program, "a_uv");
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const uniforms = {
        time: gl.getUniformLocation(program, "u_time"),
        head: gl.getUniformLocation(program, "u_head"),
        headRoll: gl.getUniformLocation(program, "u_headRoll"),
        body: gl.getUniformLocation(program, "u_body"),
        bodyRoll: gl.getUniformLocation(program, "u_bodyRoll"),
        hair: gl.getUniformLocation(program, "u_hair"),
        chest: gl.getUniformLocation(program, "u_chest"),
        cloth: gl.getUniformLocation(program, "u_cloth"),
        breath: gl.getUniformLocation(program, "u_breath"),
        blink: gl.getUniformLocation(program, "u_blink"),
        bounce: gl.getUniformLocation(program, "u_bounce"),
        tex: gl.getUniformLocation(program, "u_tex")
    };

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let textureReady = false;
    let imgAspect = 584 / 960;

    function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssH = Math.min(560, window.innerWidth < 640 ? 410 : window.innerWidth < 980 ? 480 : 560);
        const cssW = Math.round(cssH * imgAspect * 1.16);
        canvas.style.width = cssW + "px";
        canvas.style.height = cssH + "px";
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        imgAspect = img.naturalWidth / img.naturalHeight;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        textureReady = true;
        if (fallbackImg) fallbackImg.style.display = "none";
        canvas.style.opacity = "1";
        resizeCanvas();
        if (reducedMotion) renderFrame(performance.now());
    };
    img.onerror = () => {
        if (!img.dataset.pngTried) {
            img.dataset.pngTried = "1";
            img.src = "assets/images/character/nephthya-live2d.png";
        }
    };
    img.src = "assets/images/character/nephthya-live2d.webp";

    window.addEventListener("resize", resizeCanvas, { passive: true });
    resizeCanvas();

    // Spring helper (2D damped harmonic oscillator)
    function makeSpring(stiffness, damping) {
        return { x: 0, y: 0, vx: 0, vy: 0, k: stiffness, d: damping };
    }
    function stepSpring(sp, tx, ty) {
        sp.vx = (sp.vx + (tx - sp.x) * sp.k) * sp.d;
        sp.vy = (sp.vy + (ty - sp.y) * sp.k) * sp.d;
        sp.x += sp.vx;
        sp.y += sp.vy;
    }

    // Rig state
    let pointerActive = false;
    let targetX = 0;
    let targetY = 0;
    let headX = 0;
    let headY = 0;
    let headRoll = 0;
    let bodyX = 0;
    let bodyY = 0;
    let bodyRoll = 0;

    const hairSpring = makeSpring(0.095, 0.83);
    const chestSpring = makeSpring(0.145, 0.80);
    const clothSpring = makeSpring(0.075, 0.85);

    let bounce = 0;
    let bounceVel = 0;

    // Natural eye blink scheduler
    let blinkAmount = 0;
    let nextBlinkAt = performance.now() + 2400;
    let blinkStart = 0;
    let isBlinking = false;

    function triggerBlink(now) {
        if (isBlinking) return;
        isBlinking = true;
        blinkStart = now;
    }

    function updatePointerFromCoords(clientX, clientY) {
        pointerActive = true;
        const rect = canvas.getBoundingClientRect();
        const headCenterX = rect.left + rect.width * 0.5;
        const headCenterY = rect.top + rect.height * 0.21;
        const normX = (clientX - headCenterX) / (window.innerWidth * 0.38);
        const normY = (clientY - headCenterY) / (window.innerHeight * 0.38);
        targetX = Math.max(-1, Math.min(1, normX));
        targetY = Math.max(-1, Math.min(1, normY));
    }

    window.addEventListener("pointermove", (e) => updatePointerFromCoords(e.clientX, e.clientY), { passive: true });
    window.addEventListener(
        "touchmove",
        (e) => {
            if (e.touches && e.touches[0]) {
                updatePointerFromCoords(e.touches[0].clientX, e.touches[0].clientY);
            }
        },
        { passive: true }
    );
    window.addEventListener("pointerleave", () => {
        pointerActive = false;
    });

    // Interactive click/tap impulse (happy bounce + chest & hair jiggle + blink)
    canvas.addEventListener("click", () => {
        bounceVel = 0.26;
        chestSpring.vy += 0.36;
        chestSpring.vx += (Math.random() - 0.5) * 0.14;
        hairSpring.vy += 0.22;
        clothSpring.vy += 0.20;
        triggerBlink(performance.now());
    });

    const glowEl = stage ? stage.querySelector(".character-glow") : null;
    const t0 = performance.now();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    function renderFrame(now) {
        if (!textureReady) {
            if (!reducedMotion) requestAnimationFrame(renderFrame);
            return;
        }

        const t = (now - t0) * 0.001;
        const breath = reducedMotion ? 0 : Math.sin(t * 2.0) * 0.5 + 0.5;
        const breathVel = reducedMotion ? 0 : Math.cos(t * 2.0);

        if (!reducedMotion) {
            // Gentle idle look-around when cursor hasn't moved recently
            const idleX = Math.sin(t * 0.72) * 0.18;
            const idleY = Math.sin(t * 0.55) * 0.10;
            const aimX = pointerActive ? targetX : idleX;
            const aimY = pointerActive ? targetY : idleY;

            const prevHeadX = headX;
            const prevHeadY = headY;
            const prevBodyX = bodyX;
            const prevBodyY = bodyY;

            // Head tracks cursor responsively
            headX += (aimX - headX) * 0.13;
            headY += (aimY - headY) * 0.13;

            // Body follows more softly behind head
            bodyX += (aimX - bodyX) * 0.065;
            bodyY += (aimY - bodyY) * 0.065;

            // Head & torso roll
            const targetHeadRoll = -headX * 0.09 + Math.sin(t * 0.9) * 0.018;
            const targetBodyRoll = -bodyX * 0.036 + Math.sin(t * 0.75) * 0.012;
            headRoll += (targetHeadRoll - headRoll) * 0.11;
            bodyRoll += (targetBodyRoll - bodyRoll) * 0.08;

            // Accelerations drive secondary Live2D spring physics
            const headDx = (headX - prevHeadX) * 16.0;
            const headDy = (headY - prevHeadY) * 14.0;
            const bodyDx = (bodyX - prevBodyX) * 18.0;
            const bodyDy = (bodyY - prevBodyY) * 16.0;

            // Click bounce spring
            bounceVel = (bounceVel + (0 - bounce) * 0.16) * 0.78;
            bounce += bounceVel;

            // 1. Hair physics lags behind head movement
            stepSpring(hairSpring, -headX * 0.65 - headDx, -headY * 0.35 - headDy - bounceVel * 2.2);

            // 2. Soft chest physics responds to breathing, body motion, and bounce
            stepSpring(
                chestSpring,
                -bodyX * 0.25 - bodyDx * 1.4,
                breathVel * 0.24 - bodyDy * 1.3 - bounceVel * 3.4
            );

            // 3. Cloth & sheer sleeves follow body sway with softer lag
            stepSpring(clothSpring, -bodyX * 0.72 - bodyDx * 1.6, -bodyDy * 0.9 - bounceVel * 2.0);

            // Automatic natural eye blink
            if (!isBlinking && now >= nextBlinkAt) {
                triggerBlink(now);
            }
            if (isBlinking) {
                const elapsed = now - blinkStart;
                const duration = 165;
                if (elapsed >= duration) {
                    isBlinking = false;
                    blinkAmount = 0;
                    nextBlinkAt = now + 2800 + Math.random() * 2600;
                } else {
                    blinkAmount = Math.sin((elapsed / duration) * Math.PI);
                }
            }
        }

        if (glowEl && !reducedMotion) {
            glowEl.style.transform = `translate3d(${(-headX * 20).toFixed(1)}px, ${(-headY * 15).toFixed(1)}px, -40px)`;
        }

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform1f(uniforms.time, reducedMotion ? 0 : t);
        gl.uniform2f(uniforms.head, headX, headY);
        gl.uniform1f(uniforms.headRoll, headRoll);
        gl.uniform2f(uniforms.body, bodyX, bodyY);
        gl.uniform1f(uniforms.bodyRoll, bodyRoll);
        gl.uniform2f(uniforms.hair, hairSpring.x, hairSpring.y);
        gl.uniform2f(uniforms.chest, chestSpring.x, chestSpring.y);
        gl.uniform2f(uniforms.cloth, clothSpring.x, clothSpring.y);
        gl.uniform1f(uniforms.breath, breath);
        gl.uniform1f(uniforms.blink, blinkAmount);
        gl.uniform1f(uniforms.bounce, bounce);
        gl.uniform1i(uniforms.tex, 0);

        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

        if (!reducedMotion && !document.hidden) {
            requestAnimationFrame(renderFrame);
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !reducedMotion) {
            requestAnimationFrame(renderFrame);
        }
    });

    requestAnimationFrame(renderFrame);
})();
