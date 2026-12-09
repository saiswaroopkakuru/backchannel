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
  const MINT = [167, 243, 208];

  function rgba(rgb, a) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  /* =========================================================================
     1. AMBIENT 3D NEURAL DEPTH FIELD (background canvas)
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

    // 3D floating neural nodes in normalized space
    const NODE_COUNT = 54;
    const nodes = Array.from({ length: NODE_COUNT }, (_, i) => ({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 1.6,
      z: (Math.random() - 0.5) * 1.8,
      vx: (Math.random() - 0.5) * 0.0007,
      vy: (Math.random() - 0.5) * 0.0005,
      vz: (Math.random() - 0.5) * 0.0007,
      phase: (i * 0.63) % (Math.PI * 2),
      cyan: i % 3 === 0
    }));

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

    function project(x, y, z, yaw, pitch, fov, cx, cy) {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const depth = z2 + 2.8;
      if (depth <= 0.25) return null;
      const scale = fov / depth;
      return { x: cx + x1 * scale, y: cy + y2 * scale, scale, depth };
    }

    function drawFrame(now) {
      if (!running) return;
      rafId = requestAnimationFrame(drawFrame);
      if (document.hidden) return;

      const t = now * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.56;
      const cy = height * 0.48;
      const fov = Math.min(width, height) * 0.72;
      const yaw = t * 0.065 + pointer.x * 0.22;
      const pitch = -0.18 + pointer.y * 0.14;

      // Subtle 3D perspective floor grid receding into depth
      const gridY = 0.88;
      const gridHalf = 1.65;
      const gridLines = 9;
      ctx.lineWidth = 1;
      for (let i = -gridLines; i <= gridLines; i++) {
        const u = (i / gridLines) * gridHalf;
        const pA = project(u, gridY, -gridHalf, yaw * 0.35, pitch * 0.4 - 0.22, fov, cx, cy + height * 0.16);
        const pB = project(u, gridY, gridHalf, yaw * 0.35, pitch * 0.4 - 0.22, fov, cx, cy + height * 0.16);
        if (pA && pB) {
          const edgeFade = 1 - Math.abs(i) / (gridLines + 1);
          ctx.strokeStyle = rgba(EMERALD, 0.042 * edgeFade);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();
        }
        const qA = project(-gridHalf, gridY, u, yaw * 0.35, pitch * 0.4 - 0.22, fov, cx, cy + height * 0.16);
        const qB = project(gridHalf, gridY, u, yaw * 0.35, pitch * 0.4 - 0.22, fov, cx, cy + height * 0.16);
        if (qA && qB) {
          const zFade = 1 - Math.abs(i) / (gridLines + 1);
          ctx.strokeStyle = rgba(CYAN, 0.032 * zFade);
          ctx.beginPath();
          ctx.moveTo(qA.x, qA.y);
          ctx.lineTo(qB.x, qB.y);
          ctx.stroke();
        }
      }

      // Advance & project 3D neural constellation nodes
      const projected = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.z += n.vz;
        if (n.x > 1.2 || n.x < -1.2) n.vx *= -1;
        if (n.y > 0.9 || n.y < -0.9) n.vy *= -1;
        if (n.z > 1.0 || n.z < -1.0) n.vz *= -1;

        const p = project(n.x, n.y, n.z, yaw, pitch, fov, cx, cy);
        if (p) projected.push({ p, n });
      }

      // Draw nearby 3D synaptic links
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.n.x - b.n.x;
          const dy = a.n.y - b.n.y;
          const dz = a.n.z - b.n.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 0.34) {
            const alpha = (1 - d2 / 0.34) * 0.11;
            ctx.strokeStyle = rgba(a.n.cyan ? CYAN : EMERALD, alpha);
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(a.p.x, a.p.y);
            ctx.lineTo(b.p.x, b.p.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing 3D nodes
      for (let i = 0; i < projected.length; i++) {
        const { p, n } = projected[i];
        const pulse = 0.65 + 0.35 * Math.sin(t * 2.1 + n.phase);
        const r = Math.max(0.8, Math.min(2.6, (p.scale / 220) * 1.45));
        const col = n.cyan ? CYAN : EMERALD;
        ctx.fillStyle = rgba(col, 0.24 * pulse);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(MINT, 0.42 * pulse);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!reducedMotion()) {
      rafId = requestAnimationFrame(drawFrame);
    }

    return {
      destroy() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onMove);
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

  return {
    initAmbient,
    mountCore,
    pulseCore() {
      if (activeCore) activeCore.pulse();
    }
  };
})();
