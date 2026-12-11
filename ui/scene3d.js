/**
 * Pure zero-dependency 60fps 3D AI Neural Telemetry Engine for backchannel.
 * 1. Ambient 3D perspective neural lattice + synaptic particles behind the canvas.
 * 2. Interactive 3D Holographic AI Neural Core (Fibonacci sphere, tilted orbital
 *    rings, depth-sorted glowing nodes, travelling synaptic arcs, mouse spin &
 *    shockwave pulse on OmniRoute probes).
 */
window.BackchannelScene3D = (() => {
  const reducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const EMERALD = [63, 192, 122];
  const CYAN = [56, 217, 192];
  const ARC_CYAN = [88, 236, 255];
  const MINT = [167, 243, 208];
  const AMBER = [229, 169, 59];

  let ambientPulseFn = null;

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  /* =========================================================================
     1. IRON MAN / J.A.R.V.I.S. 3D SPINNING NEUTRON GLOBE HOLOGRAM (background)
     ========================================================================= */
  function initAmbient(canvas) {
    if (!canvas) return { destroy() {} };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { destroy() {} };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let running = true;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let globeYaw = 0.35;
    let globeVel = 0.0042;
    let shockwave = 0;

    // Dense 3D Neutron-Proton Nucleus cluster at the heart of the globe (26 nucleons)
    const nucleons = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    const NUC_COUNT = 26;
    for (let i = 0; i < NUC_COUNT; i++) {
      const layer = i < 8 ? 0.095 : 0.175;
      const y = 1 - (i / (NUC_COUNT - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = golden * i;
      nucleons.push({
        x: Math.cos(th) * r * layer,
        y: y * layer,
        z: Math.sin(th) * r * layer,
        isNeutron: i % 2 === 0,
        phase: i * 0.71,
        radius: i < 8 ? 0.058 : 0.052
      });
    }

    // 4 Iron Man / Rutherford-Bohr 3D Neutron Orbital Shells + HUD Gyro Rings
    const shells = [
      { rx: 1.06, ry: 1.06, tiltX: 0.48, tiltY: 0.25, tiltZ: 0.18, speed: 0.95, color: ARC_CYAN, particles: 3, dashed: false },
      { rx: 1.18, ry: 1.18, tiltX: -0.64, tiltY: 0.55, tiltZ: -0.32, speed: -0.78, color: EMERALD, particles: 3, dashed: false },
      { rx: 1.30, ry: 1.30, tiltX: 1.12, tiltY: -0.35, tiltZ: 0.44, speed: 0.62, color: CYAN, particles: 2, dashed: true },
      { rx: 1.42, ry: 1.42, tiltX: -0.18, tiltY: -0.78, tiltZ: 0.68, speed: -0.50, color: ARC_CYAN, particles: 2, dashed: true }
    ];

    // Sparse ambient holographic dust motes orbiting far outside the globe
    const dust = Array.from({ length: 42 }, (_, i) => ({
      a: (i / 42) * Math.PI * 2,
      r: 1.45 + (i % 7) * 0.16,
      y: ((i * 0.37) % 2 - 1) * 1.15,
      sp: (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 5) * 0.03),
      cyan: i % 2 === 0
    }));

    function triggerShockwave() {
      shockwave = 0.01;
      globeVel = 0.024;
    }
    ambientPulseFn = triggerShockwave;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const onMove = (ev) => {
      pointer.tx = (ev.clientX / Math.max(1, width) - 0.5) * 2;
      pointer.ty = (ev.clientY / Math.max(1, height) - 0.5) * 2;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    resize();

    function rotateVec(x, y, z, rx, ry, rz) {
      // Rotate Z
      let x1 = x;
      let y1 = y;
      if (rz) {
        const cz = Math.cos(rz);
        const sz = Math.sin(rz);
        x1 = x * cz - y * sz;
        y1 = x * sz + y * cz;
      }
      // Rotate Y
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x2 = x1 * cy - z * sy;
      const z2 = x1 * sy + z * cy;
      // Rotate X
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y3 = y1 * cx - z2 * sx;
      const z3 = y1 * sx + z2 * cx;
      return { x: x2, y: y3, z: z3 };
    }

    function projectPt(v, cx, cy, globeR, camDist) {
      const denom = camDist - v.z;
      if (denom <= 0.3) return null;
      const s = camDist / denom;
      return { x: cx + v.x * globeR * s, y: cy + v.y * globeR * s, s, z: v.z };
    }

    function drawFrame(now) {
      if (!running) return;
      if (!reducedMotion()) {
        rafId = requestAnimationFrame(drawFrame);
      }
      if (document.hidden) return;

      const t = now * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      // Iron Man smooth holographic spin + pointer spin impulse
      const targetVel = 0.0046 + pointer.x * 0.0065;
      globeVel += (targetVel - globeVel) * 0.05;
      globeYaw += globeVel;
      const globePitch = 0.24 + pointer.y * 0.28;

      if (shockwave > 0) {
        shockwave += 0.018;
        if (shockwave >= 1) shockwave = 0;
      }

      ctx.clearRect(0, 0, width, height);

      // Center behind main content canvas (offset right of the 240px sidebar on desktop)
      const cx = width > 860 ? 240 + (width - 240) * 0.52 : width * 0.5;
      const cy = height * 0.50;
      const globeR = Math.min(width > 860 ? width - 240 : width, height) * 0.34;
      const camDist = 3.8;

      // 1. Deep Arc-Reactor holographic backlight bloom
      const bloom = ctx.createRadialGradient(cx, cy, globeR * 0.08, cx, cy, globeR * 1.65);
      bloom.addColorStop(0, rgba(ARC_CYAN, 0.20));
      bloom.addColorStop(0.32, rgba(EMERALD, 0.11));
      bloom.addColorStop(0.68, rgba(CYAN, 0.035));
      bloom.addColorStop(1, 'rgba(6,8,7,0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(cx, cy, globeR * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // 2. Outer Iron Man J.A.R.V.I.S. flat HUD calibration ring with degree ticks
      const hudR = globeR * 1.48;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.06 + pointer.x * 0.12);
      ctx.strokeStyle = rgba(ARC_CYAN, 0.12);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, hudR, 0, Math.PI * 2);
      ctx.stroke();
      for (let deg = 0; deg < 72; deg++) {
        const ang = (deg / 72) * Math.PI * 2;
        const isMajor = deg % 6 === 0;
        const r0 = hudR - (isMajor ? 9 : 4);
        const r1 = hudR + (isMajor ? 5 : 2);
        ctx.strokeStyle = rgba(isMajor ? ARC_CYAN : EMERALD, isMajor ? 0.28 : 0.11);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.stroke();
      }
      // Segmented rotating J.A.R.V.I.S. outer arc brackets
      ctx.rotate(-t * 0.14);
      ctx.strokeStyle = rgba(ARC_CYAN, 0.28);
      ctx.lineWidth = 2;
      for (let b = 0; b < 4; b++) {
        const startA = b * (Math.PI * 0.5) + 0.18;
        ctx.beginPath();
        ctx.arc(0, 0, hudR + 11, startA, startA + 0.42);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Spinning 3D Holographic Latitude & Longitude Globe (Iron Man wireframe sphere)
      const R_GLOBE = 0.92;
      const latSteps = [-60, -35, -12, 12, 35, 60];
      const lonCount = 12;
      const segs = 56;

      // Latitude rings
      for (let li = 0; li < latSteps.length; li++) {
        const lat = (latSteps[li] * Math.PI) / 180;
        const rLat = Math.cos(lat) * R_GLOBE;
        const yLat = Math.sin(lat) * R_GLOBE;
        const isEquatorBand = Math.abs(latSteps[li]) === 12;

        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI * 2;
          const a1 = ((s + 1) / segs) * Math.PI * 2;
          const v0 = rotateVec(Math.cos(a0) * rLat, yLat, Math.sin(a0) * rLat, globePitch, globeYaw, 0.14);
          const v1 = rotateVec(Math.cos(a1) * rLat, yLat, Math.sin(a1) * rLat, globePitch, globeYaw, 0.14);
          const p0 = projectPt(v0, cx, cy, globeR, camDist);
          const p1 = projectPt(v1, cx, cy, globeR, camDist);
          if (!p0 || !p1) continue;
          const zMid = (v0.z + v1.z) * 0.5;
          const front = Math.max(0, Math.min(1, (zMid + 1) * 0.5));
          ctx.strokeStyle = rgba(isEquatorBand ? ARC_CYAN : EMERALD, 0.045 + front * (isEquatorBand ? 0.24 : 0.16));
          ctx.lineWidth = isEquatorBand ? 1.15 : 0.85;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Longitude meridians
      for (let mi = 0; mi < lonCount; mi++) {
        const lon = (mi / lonCount) * Math.PI * 2;
        const cosL = Math.cos(lon);
        const sinL = Math.sin(lon);
        const isPrime = mi % 3 === 0;
        for (let s = 0; s < segs; s++) {
          const a0 = (s / segs) * Math.PI - Math.PI * 0.5;
          const a1 = ((s + 1) / segs) * Math.PI - Math.PI * 0.5;
          const v0 = rotateVec(Math.cos(a0) * cosL * R_GLOBE, Math.sin(a0) * R_GLOBE, Math.cos(a0) * sinL * R_GLOBE, globePitch, globeYaw, 0.14);
          const v1 = rotateVec(Math.cos(a1) * cosL * R_GLOBE, Math.sin(a1) * R_GLOBE, Math.cos(a1) * sinL * R_GLOBE, globePitch, globeYaw, 0.14);
          const p0 = projectPt(v0, cx, cy, globeR, camDist);
          const p1 = projectPt(v1, cx, cy, globeR, camDist);
          if (!p0 || !p1) continue;
          const zMid = (v0.z + v1.z) * 0.5;
          const front = Math.max(0, Math.min(1, (zMid + 1) * 0.5));
          ctx.strokeStyle = rgba(isPrime ? ARC_CYAN : CYAN, 0.04 + front * (isPrime ? 0.22 : 0.12));
          ctx.lineWidth = isPrime ? 1.05 : 0.75;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Glowing holographic nodes at meridian-equator intersections
      for (let mi = 0; mi < lonCount; mi++) {
        const lon = (mi / lonCount) * Math.PI * 2;
        const v = rotateVec(Math.cos(lon) * R_GLOBE, 0, Math.sin(lon) * R_GLOBE, globePitch, globeYaw, 0.14);
        const p = projectPt(v, cx, cy, globeR, camDist);
        if (!p || v.z < -0.2) continue;
        const front = (v.z + 0.2) / 1.2;
        ctx.fillStyle = rgba(ARC_CYAN, 0.35 * front);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2 * p.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgba(MINT, 0.85 * front);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6 * p.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Dense 3D Spinning Neutron-Proton Nucleus Core right inside the globe
      const nucItems = [];
      for (let i = 0; i < nucleons.length; i++) {
        const n = nucleons[i];
        const vib = 1 + 0.055 * Math.sin(t * 3.4 + n.phase);
        const v = rotateVec(n.x * vib, n.y * vib, n.z * vib, globePitch * 1.1 + t * 0.35, -globeYaw * 1.4, t * 0.22);
        const p = projectPt(v, cx, cy, globeR, camDist);
        if (p) nucItems.push({ p, n, z: v.z });
      }
      nucItems.sort((a, b) => a.z - b.z);

      for (let i = 0; i < nucItems.length; i++) {
        const { p, n, z } = nucItems[i];
        const rPx = Math.max(3, n.radius * globeR * p.s);
        const depthNorm = Math.max(0, Math.min(1, (z + 0.25) / 0.5));
        const baseCol = n.isNeutron ? ARC_CYAN : EMERALD;

        // 3D shaded sphere gradient (gives each neutron/proton crisp 3D volume)
        const grad = ctx.createRadialGradient(
          p.x - rPx * 0.32,
          p.y - rPx * 0.32,
          rPx * 0.08,
          p.x,
          p.y,
          rPx
        );
        grad.addColorStop(0, rgba(MINT, 0.72 + depthNorm * 0.24));
        grad.addColorStop(0.55, rgba(baseCol, 0.45 + depthNorm * 0.35));
        grad.addColorStop(1, rgba(baseCol, 0.08));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rPx, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. 4 Sweeping 3D Neutron / Atomic Orbital Rings with fast glowing particles & trails
      for (let si = 0; si < shells.length; si++) {
        const sh = shells[si];
        const orbitSegs = 80;
        ctx.save();
        if (sh.dashed) ctx.setLineDash([5, 6]);
        ctx.beginPath();
        for (let s = 0; s <= orbitSegs; s++) {
          const ang = (s / orbitSegs) * Math.PI * 2;
          const ox = Math.cos(ang) * sh.rx;
          const oz = Math.sin(ang) * sh.ry;
          const v = rotateVec(ox, 0, oz, sh.tiltX + globePitch * 0.55, sh.tiltY + globeYaw * 0.45, sh.tiltZ);
          const p = projectPt(v, cx, cy, globeR, camDist);
          if (!p) continue;
          if (s === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = rgba(sh.color, sh.dashed ? 0.16 : 0.26);
        ctx.lineWidth = sh.dashed ? 1 : 1.35;
        ctx.stroke();
        ctx.restore();

        // Orbiting glowing electrons/neutrons with comet trail
        for (let k = 0; k < sh.particles; k++) {
          const baseAng = t * sh.speed + (k * Math.PI * 2) / sh.particles + si * 1.4;
          for (let tr = 6; tr >= 0; tr--) {
            const ang = baseAng - tr * 0.065 * Math.sign(sh.speed);
            const v = rotateVec(Math.cos(ang) * sh.rx, 0, Math.sin(ang) * sh.ry, sh.tiltX + globePitch * 0.55, sh.tiltY + globeYaw * 0.45, sh.tiltZ);
            const p = projectPt(v, cx, cy, globeR, camDist);
            if (!p) continue;
            const fade = (1 - tr / 7) * (0.35 + Math.max(0, (v.z + 1.5) / 3) * 0.65);
            if (tr === 0) {
              ctx.fillStyle = rgba(sh.color, fade * 0.34);
              ctx.beginPath();
              ctx.arc(p.x, p.y, 9.5 * p.s, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgba(MINT, fade);
              ctx.beginPath();
              ctx.arc(p.x, p.y, 3.1 * p.s, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = rgba(sh.color, fade * 0.45);
              ctx.beginPath();
              ctx.arc(p.x, p.y, (2.4 - tr * 0.25) * p.s, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 6. Far ambient holographic dust particles
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const ang = d.a + t * d.sp;
        const v = rotateVec(Math.cos(ang) * d.r, d.y, Math.sin(ang) * d.r, globePitch * 0.4, globeYaw * 0.2, 0);
        const p = projectPt(v, cx, cy, globeR, camDist);
        if (!p) continue;
        const alpha = 0.16 + 0.14 * Math.sin(t * 2 + i);
        ctx.fillStyle = rgba(d.cyan ? ARC_CYAN : EMERALD, alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.4 * p.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Expanding Iron Man Arc-Reactor shockwave pulse across the whole background globe
      if (shockwave > 0) {
        const rWave = globeR * (0.25 + shockwave * 1.75);
        const alpha = (1 - shockwave) * 0.58;
        ctx.strokeStyle = rgba(ARC_CYAN, alpha);
        ctx.lineWidth = 2.6 * (1 - shockwave * 0.65);
        ctx.beginPath();
        ctx.arc(cx, cy, rWave, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    drawFrame(performance.now());

    return {
      pulse: triggerShockwave,
      destroy() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onMove);
        if (ambientPulseFn === triggerShockwave) ambientPulseFn = null;
      }
    };
  }

  /* =========================================================================
     2. INTERACTIVE 3D HOLOGRAPHIC AI NEURAL CORE (Overview centerpiece)
     ========================================================================= */
  let activeCore = null;
  const savedCoreState = { rotY: 0.4, rotX: 0.28, velY: 0.007, velX: 0.0012, pulseWave: 0 };

  function mountCore(canvas, opts = {}) {
    if (activeCore) {
      activeCore.destroy();
      activeCore = null;
    }
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let running = true;

    // Interactive spin & shockwave state (persists seamlessly across SSE re-renders)
    let rotY = savedCoreState.rotY;
    let rotX = savedCoreState.rotX;
    let velY = savedCoreState.velY;
    let velX = savedCoreState.velX;
    let hover = false;
    let pointerX = 0;
    let pointerY = 0;
    let pulseWave = savedCoreState.pulseWave;

    // Build Fibonacci 3D neural sphere (78 vertices)
    const SPHERE_N = 78;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const spherePts = [];
    for (let i = 0; i < SPHERE_N; i++) {
      const y = 1 - (i / (SPHERE_N - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      spherePts.push({
        x: Math.cos(theta) * radius,
        y,
        z: Math.sin(theta) * radius,
        phase: (i * 0.41) % (Math.PI * 2),
        cyan: i % 4 === 0
      });
    }

    // Precompute neighbor links on sphere surface for crisp wireframe lattice
    const sphereEdges = [];
    for (let i = 0; i < SPHERE_N; i++) {
      for (let j = i + 1; j < SPHERE_N; j++) {
        const dx = spherePts[i].x - spherePts[j].x;
        const dy = spherePts[i].y - spherePts[j].y;
        const dz = spherePts[i].z - spherePts[j].z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 0.29) {
          sphereEdges.push([i, j, d2]);
        }
      }
    }

    // 3 tilted orbital rings (representing the 6-in-1 engines + OmniRoute)
    const orbits = [
      { r: 1.32, tiltX: 0.72, tiltZ: 0.28, speed: 0.75, color: EMERALD, satellites: 2 },
      { r: 1.48, tiltX: -0.62, tiltZ: 0.55, speed: -0.52, color: CYAN, satellites: 2 },
      { r: 1.18, tiltX: 1.24, tiltZ: -0.35, speed: 0.95, color: MINT, satellites: 2 }
    ];

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(120, Math.floor(rect.width || 240));
      height = Math.max(110, Math.floor(rect.height || 148));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const onEnter = () => { hover = true; };
    const onLeave = () => { hover = false; pointerX = 0; pointerY = 0; };
    const onMove = (ev) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((ev.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointerY = ((ev.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    const onClick = () => triggerPulse();

    canvas.addEventListener('pointerenter', onEnter);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('click', onClick);
    window.addEventListener('resize', resize, { passive: true });
    resize();

    function triggerPulse() {
      pulseWave = 0.01;
      velY = 0.042;
    }

    function rotate3D(x, y, z, rx, ry) {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;

      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return { x: x1, y: y2, z: z2 };
    }

    function draw(now) {
      if (!running) return;
      if (!reducedMotion()) {
        rafId = requestAnimationFrame(draw);
      }
      if (document.hidden) return;

      const t = now * 0.001;
      const targetVelY = hover ? 0.012 + pointerX * 0.025 : 0.007;
      const targetVelX = hover ? pointerY * 0.018 : 0.0016 * Math.sin(t * 0.5);
      velY += (targetVelY - velY) * 0.06;
      velX += (targetVelX - velX) * 0.06;
      rotY += velY;
      rotX += velX;
      savedCoreState.rotY = rotY;
      savedCoreState.rotX = rotX;
      savedCoreState.velY = velY;
      savedCoreState.velX = velX;

      if (pulseWave > 0) {
        pulseWave += 0.024;
        if (pulseWave >= 1) pulseWave = 0;
      }
      savedCoreState.pulseWave = pulseWave;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseR = Math.min(width, height) * 0.34;
      const camDist = 3.4;

      // Soft holographic core glow
      const coreGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, baseR * 1.65);
      coreGlow.addColorStop(0, rgba(CYAN, 0.24));
      coreGlow.addColorStop(0.45, rgba(EMERALD, 0.11));
      coreGlow.addColorStop(1, 'rgba(6,8,7,0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Inner AI nucleus energy core
      const breath = 1 + 0.08 * Math.sin(t * 2.8);
      const nucGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, baseR * 0.42 * breath);
      nucGlow.addColorStop(0, rgba(MINT, 0.55));
      nucGlow.addColorStop(0.5, rgba(EMERALD, 0.22));
      nucGlow.addColorStop(1, 'rgba(63,192,122,0)');
      ctx.fillStyle = nucGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.42 * breath, 0, Math.PI * 2);
      ctx.fill();

      // Project sphere points
      const waveBoost = pulseWave > 0 ? Math.sin(pulseWave * Math.PI) * 0.14 : 0;
      const proj = spherePts.map((pt) => {
        const wobble = 1 + waveBoost + 0.03 * Math.sin(t * 2.4 + pt.phase);
        const r3 = rotate3D(pt.x * wobble, pt.y * wobble, pt.z * wobble, rotX, rotY);
        const s = camDist / (camDist - r3.z);
        return {
          sx: cx + r3.x * baseR * s,
          sy: cy + r3.y * baseR * s,
          z: r3.z,
          s,
          pt
        };
      });

      // Draw 3D sphere synaptic wireframe (depth-faded)
      ctx.lineWidth = 0.85;
      for (let i = 0; i < sphereEdges.length; i++) {
        const [aIdx, bIdx] = sphereEdges[i];
        const a = proj[aIdx];
        const b = proj[bIdx];
        const zAvg = (a.z + b.z) * 0.5;
        const depthAlpha = 0.08 + Math.max(0, (zAvg + 1) * 0.5) * 0.34;
        const col = a.pt.cyan ? CYAN : EMERALD;
        ctx.strokeStyle = rgba(col, depthAlpha);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Draw 3 tilted 3D orbital rings + orbiting engine satellites
      for (let oi = 0; oi < orbits.length; oi++) {
        const orb = orbits[oi];
        const segs = 64;
        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const ox = Math.cos(ang) * orb.r;
          const oy = Math.sin(ang) * orb.r * Math.cos(orb.tiltX);
          const oz = Math.sin(ang) * orb.r * Math.sin(orb.tiltX);
          // Apply ring tiltZ
          const cz = Math.cos(orb.tiltZ);
          const sz = Math.sin(orb.tiltZ);
          const rx = ox * cz - oy * sz;
          const ry = ox * sz + oy * cz;
          const r3 = rotate3D(rx, ry, oz, rotX * 0.6, rotY * 0.7);
          const sc = camDist / (camDist - r3.z);
          const px = cx + r3.x * baseR * sc;
          const py = cy + r3.y * baseR * sc;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = rgba(orb.color, 0.28);
        ctx.lineWidth = 1;
        ctx.stroke();

        // Orbiting luminous engine satellites
        for (let k = 0; k < orb.satellites; k++) {
          const ang = t * orb.speed + (k * Math.PI * 2) / orb.satellites + oi * 1.1;
          const ox = Math.cos(ang) * orb.r;
          const oy = Math.sin(ang) * orb.r * Math.cos(orb.tiltX);
          const oz = Math.sin(ang) * orb.r * Math.sin(orb.tiltX);
          const cz = Math.cos(orb.tiltZ);
          const sz = Math.sin(orb.tiltZ);
          const r3 = rotate3D(ox * cz - oy * sz, ox * sz + oy * cz, oz, rotX * 0.6, rotY * 0.7);
          const sc = camDist / (camDist - r3.z);
          const px = cx + r3.x * baseR * sc;
          const py = cy + r3.y * baseR * sc;
          const satAlpha = 0.45 + Math.max(0, (r3.z + 1.5) / 3) * 0.55;

          ctx.fillStyle = rgba(orb.color, satAlpha * 0.32);
          ctx.beginPath();
          ctx.arc(px, py, 5.2 * sc, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = rgba(MINT, satAlpha);
          ctx.beginPath();
          ctx.arc(px, py, 2.1 * sc, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw depth-sorted neural vertices
      const sorted = [...proj].sort((a, b) => a.z - b.z);
      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];
        const depthNorm = Math.max(0, Math.min(1, (p.z + 1.1) / 2.2));
        const twinkle = 0.7 + 0.3 * Math.sin(t * 3.1 + p.pt.phase);
        const r = (0.9 + depthNorm * 1.4) * p.s;
        const col = p.pt.cyan ? CYAN : EMERALD;

        if (depthNorm > 0.55) {
          ctx.fillStyle = rgba(col, 0.22 * depthNorm * twinkle);
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = rgba(depthNorm > 0.68 ? MINT : col, (0.25 + depthNorm * 0.75) * twinkle);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding 3D holographic shockwave ring (triggered on click or Test route)
      if (pulseWave > 0) {
        const ringR = baseR * (0.4 + pulseWave * 1.6);
        const alpha = (1 - pulseWave) * 0.85;
        ctx.strokeStyle = rgba(CYAN, alpha);
        ctx.lineWidth = 2 * (1 - pulseWave * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    draw(performance.now());

    const controller = {
      pulse: triggerPulse,
      destroy() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerenter', onEnter);
        canvas.removeEventListener('pointerleave', onLeave);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('click', onClick);
        window.removeEventListener('resize', resize);
      }
    };
    activeCore = controller;
    return controller;
  }

  /* =========================================================================
     3. 3D BRAND LOGO (sidebar) — the two-arrow mark on a slowly turning tile
     ========================================================================= */
  function mountLogo(canvas) {
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return null;
    const SIZE = 28;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Logo paths in a 24-unit box, centred at 0 (same shapes as the SVG mark)
    const arrows = [
      { color: '#3fc07a', pts: [[[5, 9.5], [14.5, 9.5]], [[14.5, 9.5], [11.5, 6.5]], [[14.5, 9.5], [11.5, 12.5]]] },
      { color: '#ffffff', pts: [[[19, 15.5], [9.5, 15.5]], [[9.5, 15.5], [12.5, 12.5]], [[9.5, 15.5], [12.5, 18.5]]] }
    ];
    const tile = [[0.5, 0.5], [23.5, 0.5], [23.5, 23.5], [0.5, 23.5]];
    let yaw = 0.5;
    let hover = 0;
    let rafId = 0;
    const project = (x, y, z, ry, rx) => {
      x -= 12; y -= 12;
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y1 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      const k = 60 / (60 + z2);
      return [SIZE / 2 + x1 * k * (SIZE / 26), SIZE / 2 + y1 * k * (SIZE / 26)];
    };
    function draw() {
      const ry = Math.sin(yaw) * 0.55;
      const rx = 0.18 + Math.cos(yaw * 0.7) * 0.08;
      ctx.clearRect(0, 0, SIZE, SIZE);
      // tile: back face for depth, then front face
      for (const [z, fill, stroke] of [[2.5, '#070a08', '#141b17'], [-2.5, '#0c100e', '#1e2722']]) {
        ctx.beginPath();
        tile.forEach(([x, y], i) => { const [px, py] = project(x, y, z, ry, rx); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.closePath();
        ctx.fillStyle = fill; ctx.fill();
        ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.75;
      for (const a of arrows) {
        ctx.strokeStyle = a.color;
        ctx.beginPath();
        for (const [[x0, y0], [x1, y1]] of a.pts) {
          const [p0x, p0y] = project(x0, y0, -3, ry, rx);
          const [p1x, p1y] = project(x1, y1, -3, ry, rx);
          ctx.moveTo(p0x, p0y); ctx.lineTo(p1x, p1y);
        }
        ctx.stroke();
      }
    }
    function frame() {
      yaw += 0.012 + hover * 0.03;
      draw();
      rafId = requestAnimationFrame(frame);
    }
    canvas.addEventListener('pointerenter', () => { hover = 1; });
    canvas.addEventListener('pointerleave', () => { hover = 0; });
    if (still) draw(); else frame();
    return { destroy() { cancelAnimationFrame(rafId); } };
  }

  return {
    initAmbient,
    mountCore,
    mountLogo,
    pulseCore() {
      if (activeCore) activeCore.pulse();
      if (ambientPulseFn) ambientPulseFn();
    }
  };
})();
