/* =========================================================
   NEPHTHYA ANYA — INTERACTIVE WEBGL 2.5D LIVE2D-STYLE RIG
   Real-time GPU mesh deformation on transparent sprite:
   - True 3D cylindrical head yaw/pitch/roll following cursor
   - Independent stable torso with subtle body angle follow
   - Spring-damper secondary physics for hair & sheer sleeves
   - Organic idle breathing (ParamBreath)
   - Automatic natural eye blink + interactive click bounce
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

    // If WebGL is unavailable, keep the transparent <img> visible
    if (!gl) {
        canvas.style.display = "none";
        if (fallbackImg) fallbackImg.style.display = "block";
        return;
    }

    const vsSource = `
        attribute vec2 a_uv;
        varying vec2 v_uv;

        uniform vec2 u_head;      // x: yaw (-1..1), y: pitch (-1..1)
        uniform float u_roll;     // head roll radians
        uniform vec2 u_body;      // subtle body follow
        uniform float u_hairSway; // spring physics lag
        uniform float u_breath;   // 0..1 breathing wave
        uniform float u_blink;    // 0..1 eye blink closure
        uniform float u_bounce;   // click happy bounce
        uniform float u_aspect;   // image width / height

        // Smooth Gaussian bell helper
        float gauss(float d, float sigma) {
            return exp(-(d * d) / (2.0 * sigma * sigma));
        }

        void main() {
            vec2 uv = a_uv;
            // Base clip-space position (centered, slight margin for movement)
            float scale = 0.90;
            vec2 pos = vec2((uv.x - 0.5) * 2.0 * scale, (0.5 - uv.y) * 2.0 * scale);

            // Anatomy masks tuned to Nephthya summer sprite (584x960)
            // Head center: (0.50, 0.165), Neck pivot: (0.50, 0.285)
            float headMask = smoothstep(0.31, 0.21, uv.y) * gauss(uv.x - 0.5, 0.28);
            float faceCenter = gauss(uv.x - 0.5, 0.16) * gauss(uv.y - 0.175, 0.085);
            float upperHead = smoothstep(0.30, 0.14, uv.y);

            // 1. TRUE 3D HEAD TURN (Cylindrical projection shift for face features)
            // Center of face shifts strongly toward cursor while outer contour shifts less,
            // creating realistic 3D head yaw & pitch turn!
            float yawShift = u_head.x * (0.042 * headMask + 0.048 * faceCenter);
            float pitchShift = -u_head.y * (0.036 * headMask + 0.032 * faceCenter);

            // Perspective foreshortening on the side the head turns toward
            float dxFromCenter = uv.x - 0.5;
            float perspectiveX = 1.0 - u_head.x * dxFromCenter * 0.28 * upperHead;
            float perspectiveY = 1.0 + u_head.y * (uv.y - 0.17) * 0.20 * upperHead;

            pos.x = pos.x * perspectiveX + yawShift;
            pos.y = pos.y * perspectiveY + pitchShift;

            // 2. HEAD ROLL around neck pivot (0.50, 0.285)
            vec2 neckPivot = vec2(0.0, (0.5 - 0.285) * 2.0 * scale);
            float rollAngle = u_roll * headMask;
            float cr = cos(rollAngle);
            float sr = sin(rollAngle);
            vec2 relNeck = pos - neckPivot;
            pos = neckPivot + vec2(relNeck.x * cr - relNeck.y * sr, relNeck.x * sr + relNeck.y * cr);

            // 3. NATURAL EYE BLINK (vertically pinches eye band at uv.y ~ 0.168)
            if (u_blink > 0.001) {
                float leftEye = gauss(uv.x - 0.438, 0.042) * gauss(uv.y - 0.168, 0.022);
                float rightEye = gauss(uv.x - 0.562, 0.042) * gauss(uv.y - 0.168, 0.022);
                float eyeMask = clamp(leftEye + rightEye, 0.0, 1.0);
                // Pinch toward eyelid center line
                float eyeLineY = (0.5 - 0.168) * 2.0 * scale;
                pos.y = mix(pos.y, eyeLineY, eyeMask * u_blink * 0.72);
            }

            // 4. SECONDARY HAIR & SHEER SLEEVE PHYSICS (spring lag)
            float sideMask = smoothstep(0.11, 0.30, abs(uv.x - 0.5)) * smoothstep(0.10, 0.45, uv.y) * smoothstep(0.95, 0.65, uv.y);
            pos.x += u_hairSway * 0.045 * sideMask;
            pos.y -= abs(u_hairSway) * 0.012 * sideMask;

            // 5. ORGANIC BREATHING (chest & shoulders expand gently)
            float chestMask = gauss(uv.y - 0.44, 0.16) * smoothstep(0.16, 0.30, uv.y);
            pos.y += u_breath * 0.016 * (smoothstep(0.95, 0.22, uv.y));
            pos.x *= 1.0 + u_breath * 0.012 * chestMask;

            // 6. SUBTLE BODY FOLLOW & CLICK BOUNCE
            float bodyFollow = smoothstep(1.0, 0.28, uv.y);
            pos.x += u_body.x * 0.026 * bodyFollow;
            pos.y += (-u_body.y * 0.016 + u_bounce * 0.045) * bodyFollow;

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

            // Subtle directional rim light shift as head turns (adds 3D volume)
            float lightShift = (v_uv.x - 0.5) * u_head.x * 0.06;
            col.rgb = clamp(col.rgb + lightShift, 0.0, 1.0);

            gl_FragColor = col;
        }
    `;

    function compileShader(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error("Live2D shader error:", gl.getShaderInfoLog(shader));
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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Live2D program link error:", gl.getProgramInfoLog(program));
        return;
    }
    gl.useProgram(program);

    // Build 26 x 40 high-density deformable mesh grid
    const cols = 26;
    const rows = 40;
    const vertices = [];
    const indices = [];

    for (let r = 0; r <= rows; r++) {
        const v = r / rows;
        for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            vertices.push(u, v);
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
        head: gl.getUniformLocation(program, "u_head"),
        roll: gl.getUniformLocation(program, "u_roll"),
        body: gl.getUniformLocation(program, "u_body"),
        hairSway: gl.getUniformLocation(program, "u_hairSway"),
        breath: gl.getUniformLocation(program, "u_breath"),
        blink: gl.getUniformLocation(program, "u_blink"),
        bounce: gl.getUniformLocation(program, "u_bounce"),
        aspect: gl.getUniformLocation(program, "u_aspect"),
        tex: gl.getUniformLocation(program, "u_tex")
    };

    // Load transparent summer pink Nephthya sprite (WebP with PNG fallback)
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
        const cssH = Math.min(560, window.innerWidth < 640 ? 400 : window.innerWidth < 980 ? 470 : 560);
        const cssW = Math.round(cssH * imgAspect * 1.12);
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

    // Tracking & physics state
    let targetX = 0;
    let targetY = 0;
    let headX = 0;
    let headY = 0;
    let bodyX = 0;
    let bodyY = 0;
    let roll = 0;
    let hairPos = 0;
    let hairVel = 0;
    let bounce = 0;
    let bounceVel = 0;

    // Blink scheduler
    let blinkAmount = 0;
    let nextBlinkAt = performance.now() + 2600;
    let blinkStart = 0;
    let isBlinking = false;

    function triggerBlink(now) {
        if (isBlinking) return;
        isBlinking = true;
        blinkStart = now;
    }

    // Global mouse/pointer tracking across entire window
    window.addEventListener(
        "pointermove",
        (e) => {
            const rect = canvas.getBoundingClientRect();
            const headCenterX = rect.left + rect.width * 0.5;
            const headCenterY = rect.top + rect.height * 0.22;
            const normX = (e.clientX - headCenterX) / (window.innerWidth * 0.42);
            const normY = (e.clientY - headCenterY) / (window.innerHeight * 0.42);
            targetX = Math.max(-1, Math.min(1, normX));
            targetY = Math.max(-1, Math.min(1, normY));
        },
        { passive: true }
    );

    window.addEventListener("pointerleave", () => {
        targetX = 0;
        targetY = 0;
    });

    // Interactive tap/click reaction (happy bounce + blink)
    canvas.addEventListener("click", () => {
        bounceVel = 0.24;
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

        if (!reducedMotion) {
            // Smooth Live2D-like interpolation toward cursor
            const prevHeadX = headX;
            headX += (targetX - headX) * 0.11;
            headY += (targetY - headY) * 0.11;

            // Body follows more slowly than head
            bodyX += (targetX - bodyX) * 0.055;
            bodyY += (targetY - bodyY) * 0.055;

            // Head roll responds to horizontal look + slight idle tilt
            const targetRoll = -headX * 0.075 + Math.sin(t * 0.85) * 0.014;
            roll += (targetRoll - roll) * 0.1;

            // Spring-damper secondary physics for long pink hair & sheer sleeves
            const headAccel = (headX - prevHeadX) * 14.0;
            const springTarget = -headX * 0.55 - headAccel;
            hairVel += (springTarget - hairPos) * 0.09;
            hairVel *= 0.84;
            hairPos += hairVel;

            // Click bounce spring
            bounceVel += (0 - bounce) * 0.16;
            bounceVel *= 0.78;
            bounce += bounceVel;

            // Automatic natural eye blink every 3.2 - 5.8s
            if (!isBlinking && now >= nextBlinkAt) {
                triggerBlink(now);
            }
            if (isBlinking) {
                const elapsed = now - blinkStart;
                const duration = 170;
                if (elapsed >= duration) {
                    isBlinking = false;
                    blinkAmount = 0;
                    nextBlinkAt = now + 3000 + Math.random() * 2800;
                } else {
                    blinkAmount = Math.sin((elapsed / duration) * Math.PI);
                }
            }
        }

        const breath = reducedMotion ? 0 : Math.sin(t * 1.9) * 0.5 + 0.5;

        if (glowEl && !reducedMotion) {
            glowEl.style.transform = `translate3d(${(-headX * 18).toFixed(1)}px, ${(-headY * 14).toFixed(1)}px, -40px)`;
        }

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.uniform2f(uniforms.head, headX, headY);
        gl.uniform1f(uniforms.roll, roll);
        gl.uniform2f(uniforms.body, bodyX, bodyY);
        gl.uniform1f(uniforms.hairSway, hairPos);
        gl.uniform1f(uniforms.breath, breath);
        gl.uniform1f(uniforms.blink, blinkAmount);
        gl.uniform1f(uniforms.bounce, bounce);
        gl.uniform1f(uniforms.aspect, imgAspect);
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
