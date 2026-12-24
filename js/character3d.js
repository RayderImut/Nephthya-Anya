/* =========================================================
   NEPHTHYA ANYA — FULL INTERACTIVE 3D MODEL (THREE.JS)
   True articulated 3D anime-stylized character in her
   pastel pink summer beach outfit:
   - Real 3D geometry & bone hierarchy (hips -> torso -> chest
     -> neck -> head -> eyes/eyelids/hair/earrings + arms)
   - True 3D head yaw/pitch/roll + 3D eye-gaze tracking cursor
   - Real 3D spring physics on hair strands, earrings, chest,
     sheer beach sleeves, and ruffled summer skirt
   - Click & drag to orbit 360° in 3D space + click wave bounce
   - Syncs lighting with Twilight Dark / Divine Light themes
========================================================= */

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js";

(function initNephthya3D() {
    const container = document.getElementById("character3dMount");
    const fallbackWrap = document.getElementById("live2dFallback");
    const fallbackCanvas = document.getElementById("live2dCanvas");
    const resetBtn = document.getElementById("reset3dViewBtn");
    if (!container) return;

    // Renderer with transparent background
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: "high-performance"
        });
    } catch (e) {
        return; // Keep fallback visible
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.className = "character-3d-canvas";
    renderer.domElement.setAttribute("aria-label", "Interactive 3D Model of Nephthya Anya (move mouse to track, drag to rotate 360 degrees)");
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Hide 2D fallback once 3D renderer is mounted
    if (fallbackWrap) fallbackWrap.style.display = "none";
    if (fallbackCanvas) fallbackCanvas.style.display = "none";

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 1.38, 4.15);
    camera.lookAt(0, 1.24, 0);

    function resize() {
        const w = Math.max(300, container.clientWidth || 460);
        const h = Math.max(400, container.clientHeight || 540);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // =========================================================
    // LIGHTING (Studio 3-Point + Rim Light synced with theme)
    // =========================================================
    const hemiLight = new THREE.HemisphereLight(0xfff4f8, 0x3b2848, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.75);
    keyLight.position.set(2.6, 3.8, 3.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffb5d8, 0.85);
    fillLight.position.set(-3.0, 2.0, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe8b959, 1.15);
    rimLight.position.set(0.4, 2.8, -3.2);
    scene.add(rimLight);

    function syncThemeLighting() {
        const isDark = document.documentElement.getAttribute("data-theme") !== "light";
        if (isDark) {
            hemiLight.intensity = 1.1;
            keyLight.intensity = 1.75;
            rimLight.color.setHex(0xf2c464);
            rimLight.intensity = 1.35;
        } else {
            hemiLight.intensity = 1.35;
            keyLight.intensity = 1.55;
            rimLight.color.setHex(0xe86f99);
            rimLight.intensity = 0.95;
        }
    }
    syncThemeLighting();
    window.addEventListener("nephthya:themechange", syncThemeLighting);

    // =========================================================
    // MATERIALS (Anime Stylized Soft PBR)
    // =========================================================
    const skinMat = new THREE.MeshStandardMaterial({
        color: 0xd99e7b,
        roughness: 0.58,
        metalness: 0.02
    });
    const blushMat = new THREE.MeshBasicMaterial({
        color: 0xe87382,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
    });
    const hairMat = new THREE.MeshStandardMaterial({
        color: 0xf0889c,
        roughness: 0.42,
        metalness: 0.08
    });
    const hairShadowMat = new THREE.MeshStandardMaterial({
        color: 0xd96e86,
        roughness: 0.48,
        metalness: 0.06
    });
    const dressMat = new THREE.MeshStandardMaterial({
        color: 0xffd2e0,
        roughness: 0.62,
        metalness: 0.02,
        side: THREE.DoubleSide
    });
    const ruffleMat = new THREE.MeshStandardMaterial({
        color: 0xffc0d4,
        roughness: 0.55,
        metalness: 0.04,
        side: THREE.DoubleSide
    });
    const sheerSleeveMat = new THREE.MeshPhysicalMaterial({
        color: 0xffe4ee,
        roughness: 0.35,
        metalness: 0.0,
        transparent: true,
        opacity: 0.62,
        transmission: 0.2,
        side: THREE.DoubleSide
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
        color: 0xf4a4be,
        roughness: 0.45,
        metalness: 0.05
    });
    const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf0c259,
        roughness: 0.22,
        metalness: 0.88
    });
    const hibiscusMat = new THREE.MeshStandardMaterial({
        color: 0xff5e8e,
        roughness: 0.45,
        metalness: 0.05
    });
    const leafMat = new THREE.MeshStandardMaterial({
        color: 0x4ca662,
        roughness: 0.5
    });
    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfffdfd });
    const lashMat = new THREE.MeshBasicMaterial({ color: 0x2a1822 });
    const rightIrisMat = new THREE.MeshStandardMaterial({
        color: 0xe6a11e,
        emissive: 0x7a4800,
        emissiveIntensity: 0.35,
        roughness: 0.2
    });
    const leftIrisMat = new THREE.MeshStandardMaterial({
        color: 0xd6246a,
        emissive: 0x6b0b34,
        emissiveIntensity: 0.35,
        roughness: 0.2
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1b0f18 });
    const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // =========================================================
    // ARTICULATED 3D BONE HIERARCHY
    // =========================================================
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle 3D celestial pedestal ring beneath Nephthya
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, 0.08, 0);
    const ringGeo1 = new THREE.TorusGeometry(0.76, 0.012, 16, 96);
    const ringMesh1 = new THREE.Mesh(ringGeo1, goldMat);
    ringMesh1.rotation.x = Math.PI / 2;
    pedestalGroup.add(ringMesh1);

    const ringGeo2 = new THREE.TorusGeometry(0.62, 0.007, 12, 72);
    const ringMesh2 = new THREE.Mesh(ringGeo2, ribbonMat);
    ringMesh2.rotation.x = Math.PI / 2;
    pedestalGroup.add(ringMesh2);
    rootGroup.add(pedestalGroup);

    // Character root (hips pivot)
    const characterGroup = new THREE.Group();
    rootGroup.add(characterGroup);

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.78, 0);
    characterGroup.add(hipsGroup);

    // Legs (upper thighs visible beneath summer dress)
    [-0.145, 0.145].forEach((x) => {
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.42, 12, 20), skinMat);
        thigh.position.set(x, -0.32, 0.01);
        hipsGroup.add(thigh);
    });

    // Summer Dress Skirt (LatheGeometry bell silhouette with physics pivot)
    const skirtGroup = new THREE.Group();
    skirtGroup.position.set(0, 0.18, 0);
    hipsGroup.add(skirtGroup);

    const skirtPts = [
        new THREE.Vector2(0.19, 0.22),
        new THREE.Vector2(0.24, 0.04),
        new THREE.Vector2(0.35, -0.22),
        new THREE.Vector2(0.45, -0.44),
        new THREE.Vector2(0.49, -0.52)
    ];
    const skirtMesh = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 40), dressMat);
    skirtGroup.add(skirtMesh);

    // Bottom ruffle trim
    const ruffleHem = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.036, 12, 48), ruffleMat);
    ruffleHem.rotation.x = Math.PI / 2;
    ruffleHem.position.y = -0.50;
    skirtGroup.add(ruffleHem);

    // Torso Group (rotates with body follow & breathes)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.18, 0);
    hipsGroup.add(torsoGroup);

    // Upper torso + bodice
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.34, 28), dressMat);
    waist.position.set(0, 0.20, 0);
    torsoGroup.add(waist);

    const upperChestSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.24, 28), skinMat);
    upperChestSkin.position.set(0, 0.48, -0.01);
    torsoGroup.add(upperChestSkin);

    // Shoulders
    const shoulderBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.42, 12, 20), skinMat);
    shoulderBar.rotation.z = Math.PI / 2;
    shoulderBar.position.set(0, 0.56, -0.02);
    torsoGroup.add(shoulderBar);

    // Chest / Bust Group with dedicated 3D spring physics
    const chestGroup = new THREE.Group();
    chestGroup.position.set(0, 0.41, 0.11);
    torsoGroup.add(chestGroup);

    [-0.105, 0.105].forEach((x) => {
        const bust = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 24), dressMat);
        bust.scale.set(1.0, 0.96, 1.05);
        bust.position.set(x, 0, 0.02);
        chestGroup.add(bust);
    });

    // Top ruffle neckline + center bow
    const topRuffle = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 12, 36), ruffleMat);
    topRuffle.rotation.x = Math.PI / 2 + 0.12;
    topRuffle.position.set(0, 0.08, -0.04);
    chestGroup.add(topRuffle);

    // Center bow on chest
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 14), ribbonMat);
    bowCenter.position.set(0, 0.05, 0.125);
    chestGroup.add(bowCenter);
    [-1, 1].forEach((dir) => {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 10, 20), ribbonMat);
        loop.position.set(dir * 0.042, 0.055, 0.12);
        loop.rotation.y = dir * 0.35;
        chestGroup.add(loop);

        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.11, 6, 10), ribbonMat);
        tail.position.set(dir * 0.022, -0.03, 0.13);
        tail.rotation.z = dir * 0.18;
        chestGroup.add(tail);
    });

    // Halter straps
    [-1, 1].forEach((dir) => {
        const strapCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(dir * 0.16, 0.48, 0.11),
            new THREE.Vector3(dir * 0.11, 0.62, 0.04),
            new THREE.Vector3(dir * 0.06, 0.68, -0.05)
        ]);
        const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 14, 0.012, 8, false), ribbonMat);
        torsoGroup.add(strap);
    });

    // Gold Ankh Necklace (☥)
    const necklaceGroup = new THREE.Group();
    necklaceGroup.position.set(0, 0.62, 0.02);
    torsoGroup.add(necklaceGroup);

    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 10, 32), goldMat);
    chain.rotation.x = Math.PI / 2 + 0.32;
    necklaceGroup.add(chain);

    const ankhGroup = new THREE.Group();
    ankhGroup.position.set(0, -0.09, 0.115);
    const ankhLoop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 18), goldMat);
    ankhLoop.scale.set(0.82, 1.2, 1);
    ankhLoop.position.y = 0.028;
    const ankhStem = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.068, 0.009), goldMat);
    ankhStem.position.y = -0.022;
    const ankhBar = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.011, 0.009), goldMat);
    ankhBar.position.y = -0.002;
    ankhGroup.add(ankhLoop, ankhStem, ankhBar);
    necklaceGroup.add(ankhGroup);

    // Arms + Sheer Off-Shoulder Beach Cardigan Sleeves
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.27, 0.54, -0.01);
    torsoGroup.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.27, 0.54, -0.01);
    torsoGroup.add(rightArmGroup);

    function buildArm(group, side) {
        const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.28, 10, 16), skinMat);
        upperArm.position.set(side * 0.04, -0.17, 0);
        upperArm.rotation.z = side * 0.16;
        group.add(upperArm);

        const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 10, 16), skinMat);
        foreArm.position.set(side * 0.10, -0.45, 0.02);
        foreArm.rotation.z = side * 0.18;
        group.add(foreArm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), skinMat);
        hand.scale.set(0.85, 1.25, 0.65);
        hand.position.set(side * 0.15, -0.63, 0.03);
        group.add(hand);

        // Sheer flowing beach sleeve
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.155, 0.54, 22, 1, true), sheerSleeveMat);
        sleeve.position.set(side * 0.09, -0.34, 0.01);
        sleeve.rotation.z = side * 0.17;
        group.add(sleeve);

        // Sleeve ribbon accent
        const sleeveTie = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), ribbonMat);
        sleeveTie.position.set(side * 0.03, -0.25, 0.09);
        group.add(sleeveTie);
    }
    buildArm(leftArmGroup, -1);
    buildArm(rightArmGroup, 1);

    // =========================================================
    // NECK & 3D HEAD (TRUE 3D YAW / PITCH / ROLL)
    // =========================================================
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.62, -0.01);
    torsoGroup.add(neckGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.18, 20), skinMat);
    neck.position.y = 0.07;
    neckGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.17, 0.01);
    neckGroup.add(headGroup);

    // Sculpted anime head shape
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.245, 32, 32), skinMat);
    cranium.scale.set(0.96, 1.05, 0.94);
    cranium.position.y = 0.17;
    headGroup.add(cranium);

    // Subtle tapered chin
    const chin = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.16, 24), skinMat);
    chin.rotation.x = Math.PI;
    chin.scale.set(1.0, 0.85, 0.82);
    chin.position.set(0, 0.015, 0.055);
    headGroup.add(chin);

    // Cute nose & warm smile
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), skinMat);
    nose.position.set(0, 0.115, 0.232);
    headGroup.add(nose);

    const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.042, 0.068, 0.212),
        new THREE.Vector3(0, 0.056, 0.222),
        new THREE.Vector3(0.042, 0.068, 0.212)
    ]);
    const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, 0.0055, 6, false), lashMat);
    headGroup.add(smile);

    // Cheek blush
    [-0.105, 0.105].forEach((x) => {
        const blush = new THREE.Mesh(new THREE.CircleGeometry(0.046, 18), blushMat);
        blush.position.set(x, 0.105, 0.212);
        blush.rotation.y = x > 0 ? 0.35 : -0.35;
        headGroup.add(blush);
    });

    // Ears + Gold Egyptian Star Drop Earrings (with physics swing!)
    const earringLeft = new THREE.Group();
    const earringRight = new THREE.Group();
    [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 14), skinMat);
        ear.scale.set(0.55, 1.1, 0.7);
        ear.position.set(side * 0.225, 0.145, -0.01);
        headGroup.add(ear);

        const eGroup = side < 0 ? earringLeft : earringRight;
        eGroup.position.set(side * 0.235, 0.10, -0.005);
        const dropRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 8, 16), goldMat);
        dropRing.position.y = -0.025;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), goldMat);
        star.scale.set(0.8, 1.4, 0.4);
        star.position.y = -0.07;
        eGroup.add(dropRing, star);
        headGroup.add(eGroup);
    });

    // =========================================================
    // 3D HETEROCHROMIA EYES + EYE OF HORUS + BLINK EYELIDS
    // =========================================================
    const eyePupilGroups = [];
    const eyelidGroups = [];

    function buildEye(side, irisMaterial) {
        // side: -1 is character's right eye (viewer's left) -> GOLDEN AMBER + EYE OF HORUS
        // side: +1 is character's left eye (viewer's right) -> CRIMSON MAGENTA
        const eyeAnchor = new THREE.Group();
        eyeAnchor.position.set(side * 0.088, 0.155, 0.205);
        eyeAnchor.rotation.y = side * 0.22;
        headGroup.add(eyeAnchor);

        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 18), scleraMat);
        sclera.scale.set(1.15, 0.72, 0.42);
        eyeAnchor.add(sclera);

        const pupilGroup = new THREE.Group();
        pupilGroup.position.set(0, 0, 0.016);
        eyeAnchor.add(pupilGroup);
        eyePupilGroups.push(pupilGroup);

        const iris = new THREE.Mesh(new THREE.CircleGeometry(0.028, 22), irisMaterial);
        pupilGroup.add(iris);

        const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.013, 16), pupilMat);
        pupil.position.z = 0.002;
        pupilGroup.add(pupil);

        const shine1 = new THREE.Mesh(new THREE.CircleGeometry(0.008, 12), highlightMat);
        shine1.position.set(0.01, 0.01, 0.004);
        const shine2 = new THREE.Mesh(new THREE.CircleGeometry(0.004, 10), highlightMat);
        shine2.position.set(-0.009, -0.008, 0.004);
        pupilGroup.add(shine1, shine2);

        // Eyelash arch
        const lashCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.055, 0.004, 0.015),
            new THREE.Vector3(0, 0.032, 0.022),
            new THREE.Vector3(0.058, 0.012, 0.015)
        ]);
        const lash = new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 12, 0.0065, 6, false), lashMat);
        eyeAnchor.add(lash);

        // Animated 3D upper eyelid for blink
        const eyelid = new THREE.Mesh(
            new THREE.SphereGeometry(0.050, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
            skinMat
        );
        eyelid.scale.set(1.16, 0.85, 0.48);
        eyelid.position.set(0, 0.018, 0.004);
        eyelid.rotation.x = -1.15; // Open state
        eyeAnchor.add(eyelid);
        eyelidGroups.push(eyelid);

        // Eyebrow
        const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.068, 6, 8), hairShadowMat);
        brow.rotation.z = Math.PI / 2 - side * 0.08;
        brow.position.set(0, 0.062, 0.018);
        eyeAnchor.add(brow);

        // Iconic Black Eye of Horus mark under character's right eye (viewer's left)
        if (side < 0) {
            const horusCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.026, -0.028, 0.024),
                new THREE.Vector3(0.018, -0.030, 0.026),
                new THREE.Vector3(0.024, -0.066, 0.022)
            ]);
            const horus1 = new THREE.Mesh(new THREE.TubeGeometry(horusCurve, 10, 0.0042, 6, false), lashMat);
            const spiralCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.002, -0.030, 0.026),
                new THREE.Vector3(-0.022, -0.058, 0.023),
                new THREE.Vector3(-0.044, -0.054, 0.020),
                new THREE.Vector3(-0.040, -0.040, 0.021)
            ]);
            const horus2 = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 12, 0.0038, 6, false), lashMat);
            eyeAnchor.add(horus1, horus2);
        }
    }
    buildEye(-1, rightIrisMat); // Golden right eye + Eye of Horus
    buildEye(1, leftIrisMat);   // Magenta left eye

    // =========================================================
    // 3D CORAL-PINK HAIR + HIBISCUS FLOWER (WITH PHYSICS!)
    // =========================================================
    const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.264, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairMat
    );
    hairCap.scale.set(1.0, 1.04, 0.99);
    hairCap.position.set(0, 0.19, -0.015);
    headGroup.add(hairCap);

    // Layered Front Bangs (sway subtly)
    const bangsGroup = new THREE.Group();
    bangsGroup.position.set(0, 0.34, 0.14);
    headGroup.add(bangsGroup);

    [-0.14, -0.08, -0.02, 0.04, 0.10, 0.15].forEach((bx, idx) => {
        const len = idx === 2 || idx === 3 ? 0.21 : 0.18;
        const strand = new THREE.Mesh(new THREE.ConeGeometry(0.044, len, 10), idx % 2 === 0 ? hairMat : hairShadowMat);
        strand.rotation.x = Math.PI + 0.18;
        strand.rotation.z = -bx * 0.9;
        strand.position.set(bx, -len * 0.45, 0.085 - Math.abs(bx) * 0.35);
        bangsGroup.add(strand);
    });

    // Long Side Hair Locks (independent 3D spring swing)
    const sideHairLeft = new THREE.Group();
    sideHairLeft.position.set(-0.21, 0.24, 0.04);
    headGroup.add(sideHairLeft);

    const sideHairRight = new THREE.Group();
    sideHairRight.position.set(0.21, 0.24, 0.04);
    headGroup.add(sideHairRight);

    function buildSideLock(group, side) {
        const frontLockCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0.03),
            new THREE.Vector3(side * 0.02, -0.24, 0.08),
            new THREE.Vector3(-side * 0.02, -0.52, 0.10),
            new THREE.Vector3(-side * 0.04, -0.68, 0.06)
        ]);
        const frontLock = new THREE.Mesh(new THREE.TubeGeometry(frontLockCurve, 18, 0.026, 10, false), hairMat);
        group.add(frontLock);

        const outerLockCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.02, -0.02, -0.04),
            new THREE.Vector3(side * 0.09, -0.32, -0.06),
            new THREE.Vector3(side * 0.15, -0.66, -0.04),
            new THREE.Vector3(side * 0.10, -0.92, -0.08)
        ]);
        const outerLock = new THREE.Mesh(new THREE.TubeGeometry(outerLockCurve, 20, 0.042, 10, false), hairShadowMat);
        group.add(outerLock);
    }
    buildSideLock(sideHairLeft, -1);
    buildSideLock(sideHairRight, 1);

    // Flowing Long Back Hair Curtain (sways in 3D!)
    const backHairGroup = new THREE.Group();
    backHairGroup.position.set(0, 0.22, -0.18);
    headGroup.add(backHairGroup);

    for (let i = -3; i <= 3; i++) {
        const bx = i * 0.072;
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(bx * 0.7, 0.06, 0.02),
            new THREE.Vector3(bx * 1.15, -0.34, -0.05),
            new THREE.Vector3(bx * 1.35, -0.78, -0.08),
            new THREE.Vector3(bx * 1.15, -1.08, -0.02)
        ]);
        const lock = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 18, 0.056 - Math.abs(i) * 0.005, 10, false),
            Math.abs(i) % 2 === 0 ? hairMat : hairShadowMat
        );
        backHairGroup.add(lock);
    }

    // 3D Hibiscus Hair Flower on Nephthya's left side (viewer's right)
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(0.20, 0.30, 0.11);
    flowerGroup.rotation.set(0.2, 0.55, -0.3);
    for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 14), hibiscusMat);
        petal.scale.set(1.15, 0.72, 0.28);
        petal.position.set(Math.cos(a) * 0.048, Math.sin(a) * 0.048, 0);
        petal.rotation.z = a;
        flowerGroup.add(petal);
    }
    const stamen = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), goldMat);
    stamen.position.z = 0.022;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), leafMat);
    leaf.scale.set(1.3, 0.55, 0.2);
    leaf.position.set(0.06, -0.04, -0.015);
    leaf.rotation.z = -0.5;
    flowerGroup.add(stamen, leaf);
    headGroup.add(flowerGroup);

    // Floating 3D Sparkles around character
    const sparkles = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.024, 0);
    for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(sparkGeo, i % 2 === 0 ? goldMat : hibiscusMat);
        const angle = (i / 10) * Math.PI * 2;
        const r = 0.72 + (i % 3) * 0.18;
        m.userData = { angle, r, y: 0.4 + (i % 5) * 0.35, speed: 0.4 + (i % 4) * 0.16 };
        scene.add(m);
        sparkles.push(m);
    }

    // =========================================================
    // INTERACTION: CURSOR TRACKING + 360° DRAG ORBIT + CLICK WAVE
    // =========================================================
    let pointerActive = false;
    let targetLookX = 0;
    let targetLookY = 0;

    let isDragging = false;
    let dragStartX = 0;
    let dragDistance = 0;
    let orbitYaw = 0;
    let targetOrbitYaw = 0;

    function updateCursorLook(clientX, clientY) {
        pointerActive = true;
        const rect = renderer.domElement.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.28;
        const nx = (clientX - cx) / Math.max(240, window.innerWidth * 0.36);
        const ny = (clientY - cy) / Math.max(200, window.innerHeight * 0.36);
        targetLookX = Math.max(-1, Math.min(1, nx));
        targetLookY = Math.max(-1, Math.min(1, ny));
    }

    window.addEventListener("pointermove", (e) => {
        if (isDragging) {
            const dx = e.clientX - dragStartX;
            dragStartX = e.clientX;
            dragDistance += Math.abs(dx);
            targetOrbitYaw += dx * 0.012;
        }
        updateCursorLook(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener("mousemove", (e) => updateCursorLook(e.clientX, e.clientY), { passive: true });
    window.addEventListener("mouseleave", () => {
        pointerActive = false;
        isDragging = false;
    });

    renderer.domElement.addEventListener("pointerdown", (e) => {
        isDragging = true;
        dragStartX = e.clientX;
        dragDistance = 0;
        renderer.domElement.style.cursor = "grabbing";
    });

    window.addEventListener("pointerup", () => {
        if (isDragging && dragDistance < 6) {
            triggerHappyReaction();
        }
        isDragging = false;
        renderer.domElement.style.cursor = "grab";
    });

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            targetOrbitYaw = 0;
        });
    }

    // Physics Springs
    function makeSpring(k, d) {
        return { x: 0, y: 0, vx: 0, vy: 0, k, d };
    }
    function stepSpring(s, tx, ty) {
        s.vx = (s.vx + (tx - s.x) * s.k) * s.d;
        s.vy = (s.vy + (ty - s.y) * s.k) * s.d;
        s.x += s.vx;
        s.y += s.vy;
    }

    const hairSpring = makeSpring(0.09, 0.83);
    const chestSpring = makeSpring(0.16, 0.78);
    const skirtSpring = makeSpring(0.08, 0.85);
    const earringSpring = makeSpring(0.11, 0.84);

    let headYaw = 0, headPitch = 0, bodyYaw = 0, bodyPitch = 0;
    let bounce = 0, bounceVel = 0;
    let waveTimer = 0;

    // Blink scheduler
    let blinkAmt = 0;
    let isBlinking = false;
    let blinkStart = 0;
    let nextBlinkAt = performance.now() + 2400;

    function triggerBlink(now) {
        if (isBlinking) return;
        isBlinking = true;
        blinkStart = now;
    }

    function triggerHappyReaction() {
        bounceVel = 0.055;
        chestSpring.vy += 0.032;
        hairSpring.vy += 0.14;
        waveTimer = 1.4;
        triggerBlink(performance.now());
    }

    // =========================================================
    // ANIMATION LOOP (60 FPS TRUE 3D RIG)
    // =========================================================
    const t0 = performance.now();

    function animate(now) {
        requestAnimationFrame(animate);
        if (document.hidden) return;

        const t = (now - t0) * 0.001;
        const breath = Math.sin(t * 2.1);
        const breathCos = Math.cos(t * 2.1);

        // Idle gentle gaze when pointer is idle
        const aimX = pointerActive ? targetLookX : Math.sin(t * 0.72) * 0.35;
        const aimY = pointerActive ? targetLookY : Math.sin(t * 0.55) * 0.16;

        const prevHeadYaw = headYaw;
        const prevBodyYaw = bodyYaw;

        headYaw += (aimX * 0.62 - headYaw) * 0.13;
        headPitch += (aimY * 0.36 - headPitch) * 0.13;
        bodyYaw += (aimX * 0.24 - bodyYaw) * 0.07;
        bodyPitch += (aimY * 0.12 - bodyPitch) * 0.07;
        orbitYaw += (targetOrbitYaw - orbitYaw) * 0.10;

        // Bounce spring
        bounceVel = (bounceVel - bounce * 0.18) * 0.78;
        bounce += bounceVel;

        // Secondary 3D spring physics driven by real angular velocity
        const headVel = (headYaw - prevHeadYaw) * 14;
        const bodyVel = (bodyYaw - prevBodyYaw) * 16;

        stepSpring(hairSpring, -headYaw * 0.32 - headVel, -bounceVel * 4.5);
        stepSpring(chestSpring, -bodyVel * 0.06, breathCos * 0.008 - bounceVel * 0.35);
        stepSpring(skirtSpring, -bodyYaw * 0.28 - bodyVel * 0.8, Math.sin(t * 2.3) * 0.04);
        stepSpring(earringSpring, -headYaw * 0.45 - headVel * 1.4, 0);

        // Apply 3D Bone Transforms
        rootGroup.rotation.y = orbitYaw;
        characterGroup.position.y = bounce;

        // Torso & breathing
        torsoGroup.rotation.y = bodyYaw;
        torsoGroup.rotation.x = bodyPitch * 0.6;
        torsoGroup.rotation.z = -bodyYaw * 0.14 + Math.sin(t * 0.9) * 0.018;
        torsoGroup.position.y = 0.18 + breath * 0.012;

        // Chest 3D spring bounce
        chestGroup.position.y = 0.41 + chestSpring.y + breath * 0.008;
        chestGroup.position.x = chestSpring.x;
        chestGroup.scale.set(1 + breath * 0.015, 1 + chestSpring.y * 1.2, 1 + breath * 0.02);

        // Head true 3D turn around neck
        headGroup.rotation.y = headYaw;
        headGroup.rotation.x = headPitch;
        headGroup.rotation.z = -headYaw * 0.16 + Math.sin(t * 1.1) * 0.025;

        // 3D Eye gaze tracking
        eyePupilGroups.forEach((pg) => {
            pg.position.x = THREE.MathUtils.clamp(aimX * 0.014, -0.014, 0.014);
            pg.position.y = THREE.MathUtils.clamp(-aimY * 0.010, -0.010, 0.010);
        });

        // Natural 3D eyelid blink
        if (!isBlinking && now >= nextBlinkAt) triggerBlink(now);
        if (isBlinking) {
            const elapsed = now - blinkStart;
            const dur = 165;
            if (elapsed >= dur) {
                isBlinking = false;
                blinkAmt = 0;
                nextBlinkAt = now + 2600 + Math.random() * 2600;
            } else {
                blinkAmt = Math.sin((elapsed / dur) * Math.PI);
            }
        }
        eyelidGroups.forEach((lid) => {
            lid.rotation.x = -1.15 + blinkAmt * 1.12;
        });

        // Hair, Earrings, Skirt & Arms 3D Physics
        bangsGroup.rotation.z = hairSpring.x * 0.25 + Math.sin(t * 2.5) * 0.02;
        sideHairLeft.rotation.z = hairSpring.x * 0.48 + Math.sin(t * 2.3) * 0.04;
        sideHairRight.rotation.z = hairSpring.x * 0.48 - Math.sin(t * 2.3 + 0.5) * 0.04;
        backHairGroup.rotation.z = hairSpring.x * 0.55 + Math.sin(t * 2.0) * 0.04;
        backHairGroup.rotation.x = 0.06 + Math.abs(hairSpring.x) * 0.12 + hairSpring.y * 0.2;

        earringLeft.rotation.z = earringSpring.x * 0.65;
        earringRight.rotation.z = earringSpring.x * 0.65;

        skirtGroup.rotation.z = skirtSpring.x * 0.22 + Math.sin(t * 2.1) * 0.028;
        skirtGroup.rotation.x = skirtSpring.y * 0.18;

        // Arms sway gently (plus cheerful wave on click!)
        if (waveTimer > 0) {
            waveTimer = Math.max(0, waveTimer - 0.016);
            const wavePhase = Math.sin(t * 14) * 0.28;
            rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 2.35 + wavePhase, 0.16);
            leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.18, 0.12);
        } else {
            leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.06 + Math.sin(t * 1.8) * 0.04 - bodyYaw * 0.12, 0.1);
            rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 0.06 - Math.sin(t * 1.8) * 0.04 - bodyYaw * 0.12, 0.1);
        }

        // Pedestal rings & 3D sparkles orbit smoothly
        pedestalGroup.rotation.y = t * 0.32;
        sparkles.forEach((sp, idx) => {
            const d = sp.userData;
            const a = d.angle + t * d.speed;
            sp.position.set(
                Math.cos(a) * d.r,
                d.y + Math.sin(t * 2.2 + idx) * 0.08,
                Math.sin(a) * d.r
            );
            sp.rotation.x = t * 1.4 + idx;
            sp.rotation.y = t * 1.8;
        });

        renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
})();
