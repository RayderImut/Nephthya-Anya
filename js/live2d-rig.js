/* =========================================================
   NEPHTHYA ANYA — FULL MULTI-ZONE WEBGL LIVE2D PHYSICS RIG
   High-density 36x56 GPU deformable mesh on transparent sprite:
   - True 3D cylindrical head yaw/pitch/roll tracking cursor
   - Independent body sway/twist around hip pivot + breathing
   - Multi-zone spring-damper hair physics (bangs + long locks)
   - Soft 2-axis damped spring chest physics
   - Beach-breeze cloth wave & lag for sheer sleeves + dress hem
   - Automatic natural eye blink, idle look & click reaction
   - Seamless DOM 2.5D fallback if WebGL/texture is blocked
========================================================= */

(function () {
    const canvas = document.getElementById("live2dCanvas");
    const fallbackWrap = document.getElementById("live2dFallback");
    const fallbackImg = fallbackWrap ? fallbackWrap.querySelector("img") : null;
    const stageInner = document.getElementById("heroStageInner");
    const stage = document.getElementById("heroStage3D");
    if (!canvas) return;

    const glowEl = stage ? stage.querySelector(".character-glow") : null;

    // Shared pointer state (works for both WebGL rig and DOM fallback)
    let pointerActive = false;
    let targetX = 0;
    let targetY = 0;

    function updatePointerFromCoords(clientX, clientY) {
        pointerActive = true;
        const targetEl = canvas.style.display !== "none" ? canvas : (fallbackImg || stageInner);
        if (!targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const headCenterX = rect.left + rect.width * 0.5;
        const headCenterY = rect.top + rect.height * 0.24;
        const normX = (clientX - headCenterX) / Math.max(240, window.innerWidth * 0.34);
        const normY = (clientY - headCenterY) / Math.max(200, window.innerHeight * 0.34);
        targetX = Math.max(-1, Math.min(1, normX));
        targetY = Math.max(-1, Math.min(1, normY));
    }

    window.addEventListener("pointermove", (e) => updatePointerFromCoords(e.clientX, e.clientY), { passive: true });
    window.addEventListener("mousemove", (e) => updatePointerFromCoords(e.clientX, e.clientY), { passive: true });
    window.addEventListener(
        "touchmove",
        (e) => {
            if (e.touches && e.touches[0]) {
                updatePointerFromCoords(e.touches[0].clientX, e.touches[0].clientY);
            }
        },
        { passive: true }
    );
    window.addEventListener("mouseleave", () => {
        pointerActive = false;
    });

    // Automatic DOM 2.5D fallback (runs if WebGL unavailable or file:// blocks texImage2D)
    let domFallbackStarted = false;
    function activateDomFallback() {
        if (domFallbackStarted) return;
        domFallbackStarted = true;
        canvas.style.display = "none";
        if (fallbackWrap) fallbackWrap.style.display = "block";
        if (!fallbackImg) return;

        let cx = 0, cy = 0, bounce = 0, bVel = 0;
        const t0 = performance.now();

        fallbackImg.style.cursor = "pointer";
        fallbackImg.addEventListener("click", () => {
            bVel = 18;
        });

        function tickDom(now) {
            const t = (now - t0) * 0.001;
            const aimX = pointerActive ? targetX : Math.sin(t * 0.8) * 0.2;
            const aimY = pointerActive ? targetY : Math.sin(t * 0.6) * 0.1;
            cx += (aimX - cx) * 0.12;
            cy += (aimY - cy) * 0.12;
            bVel = (bVel - bounce * 0.18) * 0.78;
            bounce += bVel;

            const breathY = Math.sin(t * 2.0) * 7;
            const breathScaleY = 1 + Math.sin(t * 2.0 - 0.3) * 0.016;
            const breathScaleX = 1 - Math.sin(t * 2.0 - 0.3) * 0.008;

            if (stageInner) {
                stageInner.style.transform = `rotateX(${(-cy * 11).toFixed(2)}deg) rotateY(${(cx * 15).toFixed(2)}deg)`;
            }
            fallbackImg.style.transform =
                `translate3d(${(cx * 22).toFixed(1)}px, ${(cy * 14 + breathY - bounce).toFixed(1)}px, 48px) ` +
                `rotateX(${(-cy * 9).toFixed(2)}deg) rotateY(${(cx * 14).toFixed(2)}deg) rotateZ(${(cx * 3.5).toFixed(2)}deg) ` +
                `scale(${breathScaleX.toFixed(4)}, ${breathScaleY.toFixed(4)})`;

            if (glowEl) {
                glowEl.style.transform = `translate3d(${(-cx * 22).toFixed(1)}px, ${(-cy * 16).toFixed(1)}px, -40px)`;
            }
            requestAnimationFrame(tickDom);
        }
        requestAnimationFrame(tickDom);
    }

    const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        powerPreference: "high-performance"
    });

    if (!gl) {
        activateDomFallback();
        return;
    }

    const vsSource = `
        attribute vec2 a_uv;
        varying vec2 v_uv;

        uniform float u_time;
        uniform vec2 u_head;
        uniform float u_headRoll;
        uniform vec2 u_body;
        uniform float u_bodyRoll;
        uniform vec2 u_hair;
        uniform vec2 u_chest;
        uniform vec2 u_cloth;
        uniform float u_breath;
        uniform float u_blink;
        uniform float u_bounce;

        float gauss(float d, float sigma) {
            return exp(-(d * d) / (2.0 * sigma * sigma));
        }

        // Safe reversed smoothstep for WebGL 1.0 / GLSL ES 1.00
        // (calling smoothstep(high, low, x) is undefined behavior on ANGLE/Direct3D!)
        float revSmooth(float high, float low, float x) {
            return 1.0 - smoothstep(low, high, x);
        }

        vec2 rotateAround(vec2 p, vec2 pivot, float angle) {
            float c = cos(angle);
            float s = sin(angle);
            vec2 r = p - pivot;
            return pivot + vec2(r.x * c - r.y * s, r.x * s + r.y * c);
        }

        void main() {
            vec2 uv = a_uv;
            float scale = 0.85;
            vec2 pos = vec2((uv.x - 0.5) * 2.0 * scale, (0.5 - uv.y) * 2.0 * scale);

            // 1. BODY SWAY, TWIST & BREATHING (Hip pivot at y=0.92)
            vec2 hipPivot = vec2(0.0, (0.5 - 0.92) * 2.0 * scale);
            float torsoWeight = revSmooth(0.98, 0.28, uv.y);
            pos = rotateAround(pos, hipPivot, u_bodyRoll * torsoWeight);

            pos.x += u_body.x * 0.068 * torsoWeight;
            pos.y += (-u_body.y * 0.036 + u_bounce * 0.07) * torsoWeight;

            float upperTorso = revSmooth(0.84, 0.22, uv.y);
            float ribExpand = gauss(uv.y - 0.44, 0.14) * gauss(uv.x - 0.5, 0.28);
            pos.y += u_breath * 0.030 * upperTorso;
            pos.x *= 1.0 + u_breath * 0.024 * ribExpand;

            // 2. SOFT CHEST / BUST SPRING PHYSICS (V: 0.37..0.52)
            float leftChest = gauss(uv.x - 0.425, 0.075) * gauss(uv.y - 0.445, 0.058);
            float rightChest = gauss(uv.x - 0.575, 0.075) * gauss(uv.y - 0.445, 0.058);
            float chestMask = clamp(leftChest + rightChest, 0.0, 1.0);

            pos.x += u_chest.x * 0.055 * chestMask;
            pos.y += u_chest.y * 0.068 * chestMask;
            pos.x += (uv.x - 0.5) * (-u_chest.y * 0.13) * chestMask;

            // 3. CLOTH, SHEER SLEEVES, ARMS & SUMMER DRESS FLUTTER
            float sleeveSide = smoothstep(0.18, 0.32, abs(uv.x - 0.5));
            float sleeveVert = smoothstep(0.34, 0.52, uv.y) * revSmooth(0.88, 0.72, uv.y);
            float sleeveMask = sleeveSide * sleeveVert;
            float sleeveWave = sin(u_time * 2.4 + uv.y * 9.0 + uv.x * 4.0) * 0.020;
            pos.x += (u_cloth.x * 0.098 + sleeveWave) * sleeveMask;
            pos.y += (u_cloth.y * 0.038 + cos(u_time * 2.2 + uv.y * 7.0) * 0.010) * sleeveMask;

            // Subtle lower arm / hand gentle sway following motion
            float armMask = smoothstep(0.28, 0.40, abs(uv.x - 0.5)) * smoothstep(0.62, 0.90, uv.y);
            float armSwing = sin(u_time * 1.9 + sign(uv.x - 0.5) * 0.6) * 0.016 + u_body.x * 0.032;
            pos.x += armSwing * armMask;
            pos.y += abs(armSwing) * 0.018 * armMask;

            float dressMask = smoothstep(0.52, 0.78, uv.y) * revSmooth(0.98, 0.86, uv.y) * gauss(uv.x - 0.5, 0.36);
            float dressWave = sin(u_time * 2.2 + uv.x * 11.0 - uv.y * 4.0) * 0.018;
            pos.x += (u_cloth.x * 0.076 + dressWave) * dressMask;
            pos.y += sin(u_time * 2.6 + uv.x * 9.0) * 0.009 * dressMask;

            // 4. TRUE 3D HEAD TURN (YAW, PITCH, ROLL AROUND NECK)
            float headMask = revSmooth(0.31, 0.21, uv.y) * gauss(uv.x - 0.5, 0.32);
            float faceCenter = gauss(uv.x - 0.5, 0.15) * gauss(uv.y - 0.172, 0.082);
            float upperHead = revSmooth(0.30, 0.12, uv.y);

            float yawShift = u_head.x * (0.095 * headMask + 0.110 * faceCenter);
            float pitchShift = -u_head.y * (0.074 * headMask + 0.070 * faceCenter);

            float dx = uv.x - 0.5;
            float dy = uv.y - 0.172;
            float perspX = 1.0 - u_head.x * dx * 0.44 * upperHead;
            float perspY = 1.0 + u_head.y * dy * 0.30 * upperHead;

            pos.x = pos.x * perspX + yawShift;
            pos.y = pos.y * perspY + pitchShift;

            vec2 neckPivot = vec2(0.0, (0.5 - 0.275) * 2.0 * scale);
            pos = rotateAround(pos, neckPivot, u_headRoll * headMask);

            // 5. MULTI-LAYER HAIR PHYSICS (BANGS + LONG PINK LOCKS)
            float bangsMask = gauss(uv.x - 0.5, 0.12) * gauss(uv.y - 0.12, 0.065);
            pos.x += (u_hair.x * 0.045 + sin(u_time * 2.7 + uv.x * 12.0) * 0.008) * bangsMask;

            float longHairSide = smoothstep(0.10, 0.25, abs(uv.x - 0.5)) * revSmooth(0.42, 0.24, abs(uv.x - 0.5));
            float longHairVert = smoothstep(0.10, 0.26, uv.y) * revSmooth(0.62, 0.44, uv.y);
            float longHairMask = longHairSide * longHairVert;
            float hairBreeze = sin(u_time * 2.8 + uv.y * 10.0 + sign(uv.x - 0.5) * 1.2) * 0.022;
            pos.x += (u_hair.x * 0.115 + hairBreeze) * longHairMask;
            pos.y += (u_hair.y * 0.034 - abs(u_hair.x) * 0.018) * longHairMask;

            // 6. NATURAL EYE BLINK (UV.y ~ 0.168)
            if (u_blink > 0.001) {
                float leftEye = gauss(uv.x - 0.436, 0.044) * gauss(uv.y - 0.168, 0.022);
                float rightEye = gauss(uv.x - 0.564, 0.044) * gauss(uv.y - 0.168, 0.022);
                float eyeMask = clamp(leftEye + rightEye, 0.0, 1.0);
                float eyeLineY = (0.5 - 0.168) * 2.0 * scale + pitchShift;
                pos.y = mix(pos.y, eyeLineY, eyeMask * u_blink * 0.82);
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

            float lightShift = (v_uv.x - 0.5) * u_head.x * 0.075;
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
    if (!vs || !fs) {
        activateDomFallback();
        return;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Live2D rig link error:", gl.getProgramInfoLog(program));
        activateDomFallback();
        return;
    }
    gl.useProgram(program);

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
        const cssW = Math.round(cssH * imgAspect * 1.22);
        canvas.style.width = cssW + "px";
        canvas.style.height = cssH + "px";
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
    }

    const img = new Image();
    img.onload = () => {
        try {
            imgAspect = img.naturalWidth / img.naturalHeight;
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            textureReady = true;
            if (fallbackWrap) fallbackWrap.style.display = "none";
            canvas.style.opacity = "1";
            resizeCanvas();
        } catch (err) {
            console.warn("WebGL texture upload blocked, activating DOM 2.5D fallback:", err);
            activateDomFallback();
        }
    };
    img.onerror = () => {
        if (!img.dataset.pngTried) {
            img.dataset.pngTried = "1";
            img.src = "assets/images/character/nephthya-live2d.png";
        } else {
            activateDomFallback();
        }
    };
    img.src = "assets/images/character/nephthya-live2d.webp";

    window.addEventListener("resize", resizeCanvas, { passive: true });
    resizeCanvas();

    function makeSpring(stiffness, damping) {
        return { x: 0, y: 0, vx: 0, vy: 0, k: stiffness, d: damping };
    }
    function stepSpring(sp, tx, ty) {
        sp.vx = (sp.vx + (tx - sp.x) * sp.k) * sp.d;
        sp.vy = (sp.vy + (ty - sp.y) * sp.k) * sp.d;
        sp.x += sp.vx;
        sp.y += sp.vy;
    }

    let headX = 0, headY = 0, headRoll = 0;
    let bodyX = 0, bodyY = 0, bodyRoll = 0;

    const hairSpring = makeSpring(0.10, 0.82);
    const chestSpring = makeSpring(0.15, 0.79);
    const clothSpring = makeSpring(0.08, 0.84);

    let bounce = 0, bounceVel = 0;
    let blinkAmount = 0;
    let nextBlinkAt = performance.now() + 2200;
    let blinkStart = 0;
    let isBlinking = false;

    function triggerBlink(now) {
        if (isBlinking) return;
        isBlinking = true;
        blinkStart = now;
    }

    canvas.addEventListener("click", () => {
        bounceVel = 0.30;
        chestSpring.vy += 0.45;
        chestSpring.vx += (Math.random() - 0.5) * 0.18;
        hairSpring.vy += 0.28;
        clothSpring.vy += 0.25;
        triggerBlink(performance.now());
    });

    const t0 = performance.now();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    function renderFrame(now) {
        if (domFallbackStarted) return;
        if (!textureReady) {
            requestAnimationFrame(renderFrame);
            return;
        }

        const t = (now - t0) * 0.001;
        const breath = Math.sin(t * 2.0) * 0.5 + 0.5;
        const breathVel = Math.cos(t * 2.0);

        const idleX = Math.sin(t * 0.75) * 0.22;
        const idleY = Math.sin(t * 0.58) * 0.12;
        const aimX = pointerActive ? targetX : idleX;
        const aimY = pointerActive ? targetY : idleY;

        const prevHeadX = headX;
        const prevHeadY = headY;
        const prevBodyX = bodyX;
        const prevBodyY = bodyY;

        headX += (aimX - headX) * 0.14;
        headY += (aimY - headY) * 0.14;
        bodyX += (aimX - bodyX) * 0.075;
        bodyY += (aimY - bodyY) * 0.075;

        const targetHeadRoll = -headX * 0.12 + Math.sin(t * 0.9) * 0.022;
        const targetBodyRoll = -bodyX * 0.052 + Math.sin(t * 0.75) * 0.015;
        headRoll += (targetHeadRoll - headRoll) * 0.12;
        bodyRoll += (targetBodyRoll - bodyRoll) * 0.09;

        const headDx = (headX - prevHeadX) * 18.0;
        const headDy = (headY - prevHeadY) * 15.0;
        const bodyDx = (bodyX - prevBodyX) * 20.0;
        const bodyDy = (bodyY - prevBodyY) * 18.0;

        bounceVel = (bounceVel + (0 - bounce) * 0.16) * 0.78;
        bounce += bounceVel;

        stepSpring(hairSpring, -headX * 0.78 - headDx, -headY * 0.42 - headDy - bounceVel * 2.4);
        stepSpring(
            chestSpring,
            -bodyX * 0.34 - bodyDx * 1.6,
            breathVel * 0.30 - bodyDy * 1.5 - bounceVel * 3.8
        );
        stepSpring(clothSpring, -bodyX * 0.85 - bodyDx * 1.8, -bodyDy * 1.1 - bounceVel * 2.2);

        if (!isBlinking && now >= nextBlinkAt) {
            triggerBlink(now);
        }
        if (isBlinking) {
            const elapsed = now - blinkStart;
            const duration = 165;
            if (elapsed >= duration) {
                isBlinking = false;
                blinkAmount = 0;
                nextBlinkAt = now + 2600 + Math.random() * 2400;
            } else {
                blinkAmount = Math.sin((elapsed / duration) * Math.PI);
            }
        }

        // Subtle 3D stage depth tilt synced with character look
        if (stageInner) {
            stageInner.style.transform = `rotateX(${(-bodyY * 7).toFixed(2)}deg) rotateY(${(bodyX * 10).toFixed(2)}deg)`;
        }
        if (glowEl) {
            glowEl.style.transform = `translate3d(${(-headX * 22).toFixed(1)}px, ${(-headY * 16).toFixed(1)}px, -40px)`;
        }

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform1f(uniforms.time, t);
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

        if (!document.hidden) {
            requestAnimationFrame(renderFrame);
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !domFallbackStarted) {
            requestAnimationFrame(renderFrame);
        }
    });

    requestAnimationFrame(renderFrame);
})();
