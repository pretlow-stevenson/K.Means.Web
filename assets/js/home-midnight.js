(() => {
  'use strict';
  const hero = document.querySelector('.hero-visual[data-midnight]');
  if (
    !hero ||
    !window.ResizeObserver ||
    !window.IntersectionObserver ||
    !window.PointerEvent ||
    !window.CSS?.supports('width: 1cqw') ||
    !CSS.supports('selector(:has(*))')
  ) {
    return;
  }
  const year = Number(hero.dataset.midnight);
  if (!Number.isInteger(year)) return;

  const calendar = new AbortController();
  let alarm, scene, opens, midnight, closes;

  // Calendar boundaries belong to the visitor. Keep this alarm separate from rendering:
  // a paused, hidden or scrolled-away hero must still retire on January 8.
  function syncCalendar() {
    if (calendar.signal.aborted) return;
    clearTimeout(alarm);
    const now = Date.now();
    opens = +new Date(year - 1, 11, 27);
    midnight = +new Date(year, 0, 1);
    closes = +new Date(year, 0, 8);
    if (now >= closes || !Number.isFinite(closes)) {
      scene?.destroy();
      scene = null;
      calendar.abort();
      return;
    }
    if (now < opens) {
      scene?.destroy();
      scene = null;
    } else {
      scene ??= mount();
      if (!scene) {
        // WebKit can execute deferred scripts before it applies the page styles.
        // Allow the first paint and pageshow to retry before falling back.
        if (document.readyState === 'complete') calendar.abort();
        return;
      }
      scene.sync();
    }
    // Recheck for clock or time zone changes, and never sleep past the next boundary.
    const next = now < opens ? opens : now < midnight ? midnight : closes;
    alarm = setTimeout(syncCalendar, Math.min(60000, Math.max(0, next - Date.now())));
  }
  for (const type of ['focus', 'pageshow']) {
    window.addEventListener(type, syncCalendar, { signal: calendar.signal });
  }
  document.addEventListener('visibilitychange', syncCalendar, { signal: calendar.signal });
  syncCalendar();
  if (!scene && !calendar.signal.aborted && Date.now() >= opens) requestAnimationFrame(syncCalendar);

  function mount() {
    // Keep the regular hero intact if the seasonal stylesheet failed to load.
    const rail = parseFloat(getComputedStyle(hero).getPropertyValue('--midnight-rail'));
    if (!(rail > 0 && rail < 100)) return;
    const fragment = hero.querySelector('template').content.cloneNode(true);
    const get = (selector) => fragment.querySelector(selector);
    const art = get('.midnight-art'),
      canvas = get('canvas'),
      logo = hero.querySelector('.hero-logo');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const orb = get('.midnight-ball'),
      launcher = get('.midnight-launch');
    const title = get('.midnight-title span'),
      timer = get('.midnight-digits'),
      eventLabel = get('.midnight-event');
    const digits = [...timer.querySelectorAll('b')],
      tip = get('.midnight-tip'),
      pause = get('.midnight-play');
    const announcement = get('.midnight-announcement');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const pauseKey = 'kmeans-midnight-paused';
    const listeners = new AbortController();
    let paused = false;
    try {
      paused = sessionStorage.getItem(pauseKey) === 'true';
    } catch {
      /* Storage is optional. */
    }
    // Draw in one 520-unit coordinate system at every breakpoint. Use the same
    // rail and radius for the CSS hit target and the mark's visible margins.
    const PI = Math.PI,
      tau = 2 * PI,
      W = 520,
      X = (W * rail) / 100,
      radius = 36;
    art.style.setProperty('--crystal-radius', (100 * radius) / W + '%');
    art.prepend(logo);
    hero.append(fragment);
    const lerp = (a, b, t) => a + (b - a) * t;
    const rand = (a, b) => lerp(a, b, Math.random());
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const ease = (t) => {
      t = clamp(t);
      return t * t * (3 - 2 * t);
    };
    const write = (el, text) => {
      if (el.textContent !== text) el.textContent = text;
    };
    const colors = ['#be812c', '#917042', '#8c655c', '#465e89', '#76898d', '#e4aa50', '#ba7154'];
    const palettes = [
      ['#8b581d', '#ce8d27', '#ad7448', '#eab553'],
      ['#344c78', '#427f8f', '#97aabd', '#7d668f'],
      ['#884f71', '#c07661', '#dc916f', '#94587b'],
      ['#78613e', '#b3844a', '#516c83', '#d1a456']
    ];
    let H = 370,
      topY = 60,
      floor = 310;
    let still = motion.matches || paused,
      visible = true,
      phase = '',
      lastLabel = '';
    let frame = 0,
      wake = 0,
      previous = 0,
      elapsed = 0,
      countdown = 0,
      previousSecond = 0;
    let yaw = 0.6,
      spin = 0.55,
      pos = 0,
      velocity = 0,
      ringAge = 10,
      landing = false;
    const sparkles = [],
      connections = [];
    let rockets = [],
      motes = [],
      particles = [],
      numbers = null;
    let lift = null,
      hold = null,
      finale = -1,
      finaleStart = 0,
      palette = 0,
      tickMark = 0;
    const newYear = String(year);
    const finaleDuration = 7.65;
    const replayThreshold = 0.84;
    function size() {
      if (listeners.signal.aborted) return;
      const { width: w, height: h } = art.getBoundingClientRect();
      if (!w || !h) return;
      H = (W * h) / w;
      const density = Math.min(2.5, devicePixelRatio || 1);
      canvas.width = Math.round(w * 1.12 * density);
      canvas.height = Math.round(h * 1.14 * density);
      const px = canvas.width / (W * 1.12);
      topY = Math.max(54, H * 0.165);
      floor = H - topY;
      ctx.setTransform(
        px,
        0,
        0,
        canvas.height / (H * 1.14),
        canvas.width * (0.06 / 1.12),
        canvas.height * (0.07 / 1.14)
      );
      numbers = null;
      if (!sparkles.length) {
        for (let i = 0; i < 61; i++) {
          const a = i * 2.39996,
            r = rand(0.67, 1);
          sparkles.push({
            x: W * (0.5 + Math.cos(a) * r * 0.502),
            v: 0.5 + Math.sin(a) * r * 0.505,
            seed: rand(0, tau),
            freq: rand(0.6, 1.5),
            s: i % 7 === 0 ? rand(4, 7) : rand(0.65, 1.8),
            k: colors[i % colors.length]
          });
        }
        sparkles.forEach((p, i) => {
          if (i % 5) return;
          const near = sparkles
            .filter((q) => p !== q)
            .sort((a, b) => Math.hypot(a.x - p.x, (a.v - p.v) * H) - Math.hypot(b.x - p.x, (b.v - p.v) * H));
          for (const q of near.slice(0, 2))
            if (Math.abs(p.x - q.x) < 75) connections.push([i, sparkles.indexOf(q)]);
        });
      }
      positionBall();
      paint();
    }

    function circle(x, y, r, c, a = 1) {
      if (r <= 0 || a <= 0) return;
      ctx.globalAlpha = clamp(a);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fill();
    }
    function line(x, y, u, v, c, width = 1, a = 1) {
      ctx.globalAlpha = clamp(a);
      ctx.lineWidth = width;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
    }
    function halo(x, y, r, c, a) {
      if (a <= 0) return;
      const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
      fill.addColorStop(0, c);
      fill.addColorStop(1, c + '00');
      circle(x, y, r, fill, a);
    }
    function star(x, y, r, k, a) {
      if (a <= 0 || r < 0.1) return;
      ctx.globalAlpha = clamp(a);
      ctx.fillStyle = k;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.36);
      ctx.quadraticCurveTo(x + 0.09 * r, y - 0.1 * r, x + r, y);
      ctx.quadraticCurveTo(x + 0.1 * r, y + 0.08 * r, x, y + r * 1.36);
      ctx.quadraticCurveTo(x - 0.11 * r, y + 0.08 * r, x - r, y);
      ctx.quadraticCurveTo(x - 0.09 * r, y - 0.1 * r, x, y - 1.36 * r);
      ctx.fill();
      circle(x, y, r * 0.14, '#ffffff', a);
    }

    // A rotating triangular mesh. Each flat face catches one strip of a cool or warm studio reflection.
    const vertices = [],
      faces = [];
    for (let row = 0; row <= 10; row++) {
      const angle = (PI * row) / 10;
      for (let i = 0; i < 18; i++) {
        const lon = (tau * (i + (row % 2) * 0.5)) / 18;
        vertices.push([Math.sin(angle) * Math.cos(lon), -Math.cos(angle), Math.sin(angle) * Math.sin(lon)]);
        if (row === 10) continue;
        const a = row * 18 + i,
          b = row * 18 + ((i + 1) % 18);
        if (row % 2) faces.push([a, b, b + 18], [a, b + 18, a + 18]);
        else faces.push([a, b, a + 18], [b, b + 18, a + 18]);
      }
    }
    function jewel(x, y, rot, alpha = 1) {
      const R = radius;
      const ca = Math.cos(rot),
        sa = Math.sin(rot),
        ct = 0.952,
        st = 0.306;
      const mesh = vertices.map(([a, b, c]) => {
        const z = a * sa + c * ca;
        return [a * ca - c * sa, b * ct + z * st, z * ct - b * st];
      });
      ctx.save();
      ctx.translate(x, y);
      halo(0, 0, R * 1.68, '#fff7dd', 0.83 * alpha);
      circle(0, 0, R - 0.35, '#b6b5b4', alpha);
      const glints = [];
      for (const [i, j, l] of faces) {
        const a = mesh[i],
          b = mesh[j],
          c = mesh[l];
        const z = (a[2] + b[2] + c[2]) / 3;
        if (z <= 0.005) continue;
        const nx = (a[0] + b[0] + c[0]) / 3,
          ny = (a[1] + b[1] + c[1]) / 3;
        const alt = (nx * 0.4 - ny * 0.87) * z * 2,
          az = 2 * nx * z;
        const shift = Math.sin((i * 53 + l * 31) * 0.97);
        const band = Math.sin(alt * 7.3 + az * 2.4 + shift * 0.62);
        let value = clamp(
          0.62 + band * 0.26 - 0.21 * ny + 0.13 * shift + 0.13 * z + 0.052 * Math.sin(rot * 4 + i),
          0.13,
          0.99
        );
        const warm = alt < -0.25 || Math.sin(az * 5 + alt * 4 + shift * 0.8) > 0.78;
        const gleam = Math.pow(Math.max(0, -0.55 * nx - 0.69 * ny + 0.55 * z), 15);
        value = clamp(value + gleam * 0.8);
        const light = 20 + 80 * value;
        ctx.fillStyle = 'hsl(' + (warm ? 38 : 212) + ' ' + (warm ? 40 : 14) + '% ' + light + '%)';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(a[0] * R, a[1] * R);
        ctx.lineTo(b[0] * R, b[1] * R);
        ctx.lineTo(c[0] * R, c[1] * R);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.61)';
        ctx.lineWidth = 0.43;
        ctx.stroke();
        if (value > 0.945 && a[2] > 0.12 && (i + j + l) % 11 === 0) glints.push([a[0], a[1], value]);
      }
      const rim = ctx.createRadialGradient(0, 0, R * 0.62, 0, 0, R);
      rim.addColorStop(0, '#ffffff00');
      rim.addColorStop(0.67, '#fffefa0b');
      rim.addColorStop(0.91, '#685e550e');
      rim.addColorStop(1, '#54483866');
      circle(0, 0, R, rim, alpha);
      ctx.strokeStyle = '#ffffffcc';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      for (const [u, v, light] of glints) {
        const s = Math.max(0, Math.cos(12 * rot + u * 2 + v * 3)) ** 18;
        if (s > 0.02) star(u * R, v * R, 9 * s, '#fff', alpha * light);
      }
      const shine = 0.5 + 0.5 * Math.cos(rot * 7);
      halo(-0.48 * R, -0.64 * R, 18, '#ffffff', alpha * 0.84);
      star(-0.48 * R, -0.64 * R, 6 + 6 * shine, '#fff', alpha);
      star(0.72 * R, 0.08 * R, 6 + 4 * (1 - shine), '#fff', alpha);
      ctx.restore();
    }

    function dial(y, alpha) {
      const start = topY - 14,
        end = floor + 17;
      line(X, start, X, end, '#927746', 0.85, 0.54 * alpha);
      line(X, topY, X, y, '#b28436', 1.45, 0.87 * alpha);
      for (let i = 0; i <= 10; i++) {
        const yy = lerp(topY, floor, i / 10);
        const n = i % 5 === 0 ? 10 : 4;
        line(X - n, yy, X + n, yy, '#8b713e', i % 5 === 0 ? 1.5 : 1, 0.59 * alpha);
      }
      circle(X, start, 2.3, '#8b7040', alpha);
      ctx.save();
      ctx.translate(X, floor + radius + 3);
      ctx.scale(1, 0.16);
      halo(0, 0, 58, '#715023', (0.1 + pos * 0.23) * alpha);
      ctx.globalAlpha = 0.52 * alpha;
      ctx.strokeStyle = '#917040';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, tau);
      ctx.stroke();
      ctx.restore();
      if (ringAge < 0.92) {
        ctx.save();
        ctx.translate(X, floor + radius);
        ctx.scale(1, 0.25);
        ctx.globalAlpha = alpha * (1 - ringAge / 0.92);
        ctx.strokeStyle = '#cda25b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 20 + ringAge * 90, 0, tau);
        ctx.stroke();
        ctx.restore();
      }
      jewel(X, y, yaw, alpha);
    }

    function stardust() {
      const n = phase === 'eve' || phase === 'last' ? 1 : 0.58;
      const xy = sparkles.map((p) => [
        p.x + 6 * Math.sin(elapsed * 0.26 + p.seed),
        H * p.v + 5 * Math.cos(0.4 * elapsed + p.seed)
      ]);
      for (const [p, q] of connections) {
        line(...xy[p], ...xy[q], '#a49068', 0.75, n * 0.23);
      }
      sparkles.forEach((p, i) => {
        const a = 0.5 + 0.49 * Math.sin(p.seed + elapsed * p.freq);
        const [x, y] = xy[i];
        if (p.s > 2) star(x, y, p.s * (0.56 + 0.65 * a), p.k, 0.12 + n * a * 0.84);
        else circle(x, y, p.s, p.k, 0.18 + n * a * 0.64);
      });
    }
    function glitter(x, y, n = 5, speed = 90) {
      if (still) return;
      for (let i = 0; i < n; i++) {
        const a = rand(0, tau),
          v = rand(4, speed);
        motes.push({
          x,
          y,
          vx: v * Math.cos(a),
          vy: v * Math.sin(a) - 32,
          age: 0,
          life: rand(0.34, 1.12),
          size: rand(1.1, 4.6),
          color: colors[i % colors.length]
        });
      }
      if (motes.length > 160) motes.splice(0, motes.length - 160);
    }
    function burst(x, y, power = 1, scheme = palette++ % 4, angle = 0) {
      if (still) return;
      const colors = palettes[scheme],
        count = Math.round(44 * power),
        style = scheme % 3;
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count + rand(-0.017, 0.017) + angle;
        const speed =
          power * rand(117, 192) * (i % 4 === 1 ? 0.61 : 1) * (style === 2 ? 0.8 + 0.24 * Math.cos(6 * a) : 1);
        const vx = speed * Math.cos(a),
          vy = speed * Math.sin(a) * (style === 1 ? 0.82 : 1);
        const life = rand(1.14, 1.95);
        particles.push({
          x,
          y,
          vx,
          vy,
          age: 0,
          life,
          color: colors[i % 4],
          s: rand(1.05, 2.05),
          a,
          seed: rand(0, tau)
        });
      }
      if (particles.length > 560) particles.splice(0, particles.length - 560);
      glitter(x, y, 16, 128 * power);
    }
    function shoot(x, y, power, dx = 0, dy = 0) {
      if (still) return;
      const destX = clamp(x + dx * 0.25, 48, W - 48),
        destY = clamp(y + dy * 0.16, 43, H * 0.73);
      rockets.push({
        x: clamp(x - dx * 0.5 + rand(-54, 54), 45, W - 45),
        y: H * 0.985,
        tx: destX,
        ty: destY,
        power,
        age: 0,
        arc: clamp(-dx * 0.32 + rand(-24, 24), -60, 60),
        duration: rand(0.35, 0.54)
      });
      if (rockets.length > 9) rockets.shift();
    }
    function drawEffects() {
      for (const p of rockets) {
        const at = (t) => [lerp(p.x, p.tx, t) + Math.sin(PI * t) * p.arc, lerp(p.y, p.ty, 1 - (1 - t) ** 1.52)];
        const progress = clamp(p.age / p.duration);
        for (let i = 1; i <= 9; i++) {
          line(
            ...at(clamp(progress - (i - 1) * 0.024)),
            ...at(clamp(progress - i * 0.024)),
            '#ad7128',
            1.85 - i * 0.14,
            1 - i * 0.1
          );
        }
        star(...at(progress), 5, '#c49243', 1);
        circle(...at(progress), 2.3, '#fff', 1);
      }
      for (const p of particles) {
        const t = p.age,
          fade = clamp(1 - (t / p.life) ** 1.7);
        const v = (1 - Math.exp(-1.63 * t)) / 1.63,
          d = (1 - Math.exp(-1.63 * Math.max(0, t - 0.235))) / 1.63;
        const x = p.x + v * p.vx,
          y = p.y + v * p.vy + 31 * t * t,
          tx = p.x + d * p.vx,
          ty = p.y + d * p.vy + 31 * Math.max(0, t - 0.235) ** 2;
        line(tx, ty, x, y, p.color, p.s * 0.84, fade * 0.74);
        if (p.s > 1.55 && t > 0.1) {
          circle(tx, ty, 0.88, p.color, fade * 0.57);
          circle(lerp(x, tx, 0.5), lerp(y, ty, 0.5), 1.1, p.color, fade * 0.86);
        }
        const twinkle = 0.68 + 0.32 * Math.cos(t * 17 + p.seed);
        circle(x, y, p.s, p.color, fade * twinkle);
        if (twinkle > 0.925 && p.s > 1.48) star(x, y, 3.8 * twinkle, p.color, fade);
      }
      for (const p of motes) {
        const t = p.age,
          f = 1 - t / p.life;
        star(p.x + p.vx * t, p.y + p.vy * t + 61 * t * t, p.size * f, p.color, f);
      }
      if (hold) {
        const { x, y, power } = hold;
        const n = 8,
          r = 12 + power * 15;
        for (let j = 0; j < n; j++) {
          const a = (j * tau) / n + elapsed * 2.3;
          star(x + r * Math.cos(a), y + r * Math.sin(a), 2.2 + 2 * power, '#b38136', 0.85);
        }
        circle(x, y, 3 + power * 5, '#ddad54', 0.8);
      }
    }
    function prepareYear() {
      // Sample our own type, then let each point travel from one of the midnight bursts.
      const mask = document.createElement('canvas');
      mask.width = W;
      mask.height = Math.ceil(H);
      const pen = mask.getContext('2d', { willReadFrequently: true });
      if (!pen) return;
      let sz = 196;
      function type() {
        pen.font = '600 ' + sz + 'px "Source Serif 4", Georgia, serif';
      }
      type();
      sz *= 436 / pen.measureText(newYear).width;
      type();
      pen.textBaseline = 'alphabetic';
      pen.textAlign = 'center';
      const m = pen.measureText(newYear);
      const y = H * 0.5 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      const center = W * 0.5 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
      pen.fillText(newYear, center, y);
      let pixels;
      try {
        pixels = pen.getImageData(0, 0, W, mask.height).data;
      } catch {
        // Privacy settings can block pixel reads. Draw plain type instead.
        return;
      }
      const origin = [
        [130, H * 0.32],
        [W * 0.78, H * 0.38],
        [W * 0.5, H * 0.33],
        [X, floor]
      ];
      for (let py = 1; py < mask.height; py += 4) {
        for (let x = 1; x < W; x += 4) {
          if (pixels[(py * W + x) * 4 + 3] < 95) continue;
          const j = numbers.length;
          const [u, v] = origin[j % origin.length];
          const a = rand(0, tau),
            r = rand(10, 124);
          const mix = (x * 0.004 + py * 0.009) % 1;
          const color =
            mix < 0.25
              ? '#a47129'
              : mix < 0.36
                ? '#dba95c'
                : mix < 0.67
                  ? '#5c4935'
                  : mix < 0.78
                    ? '#a59471'
                    : '#3d4c5f';
          numbers.push({
            x,
            y: py,
            u: u + r * Math.cos(a),
            v: v + r * Math.sin(a),
            jitter: rand(-42, 42),
            delay: rand(0, 0.61),
            seed: a,
            s: rand(1.18, 2.12),
            color
          });
        }
      }
    }
    function drawYear(t) {
      if (numbers === null) {
        numbers = [];
        prepareYear();
      }
      if (!numbers.length) {
        ctx.save();
        ctx.globalAlpha = ease((t - 1) / 1.2) * (1 - ease((t - 5) / 1.65));
        ctx.fillStyle = '#5c4935';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 168px "Source Serif 4", Georgia, serif';
        ctx.fillText(newYear, W / 2, H / 2, W * 0.84);
        ctx.restore();
        return;
      }
      const center = 250 + Math.sin(t * 1.9) * 260;
      for (const p of numbers) {
        const a = ease((t - 0.7 - p.delay) / 1.65),
          b = ease((t - 4.85 - p.delay) / 1.72);
        const alpha = ease((t - 0.91 - p.delay) / 0.88) * (1 - b);
        if (alpha < 0.01) continue;
        const x = lerp(p.u, p.x, a) + Math.sin(a * PI) * p.jitter * 1.5 + Math.cos(p.seed) * 132 * b;
        const y = lerp(p.v, p.y, a) + Math.sin(a * PI) * p.jitter + (p.jitter - 56) * b * 1.8;
        const glint = Math.cos(p.seed + t * 3.1);
        const lit = clamp(1 - Math.abs(center - p.x) / 28);
        circle(x, y, p.s * (1 + 0.16 * glint), lit > 0.76 ? '#d19637' : p.color, alpha * (0.92 + 0.08 * glint));
        if (glint > 0.987 && p.s > 1.65) star(x, y, 4 + lit * 4, '#e4ae56', alpha);
      }
    }
    function positionBall() {
      const next = Number(((lerp(topY, floor, pos) * 100) / H).toFixed(3)) + '%';
      if (orb.style.top !== next) orb.style.top = next;
    }
    function paint() {
      if (!phase || !visible || document.hidden || !canvas.width) return;
      ctx.clearRect(-W * 0.07, -H * 0.08, W * 1.15, H * 1.16);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const veil = finale < 0 ? 0 : ease(finale / 0.86) * (1 - ease((finale - 5.9) / 1.55));
      const opacity = veil > 0 ? String(1 - veil) : '';
      if (logo.style.opacity !== opacity) logo.style.opacity = opacity;
      stardust();
      if (veil > 0) {
        halo(W * 0.43, H * 0.46, 220, '#fff1ce', 0.81 * veil);
        halo(W * 0.71, H * 0.54, 136, '#e1effd', 0.77 * veil);
      }
      if (veil < 0.997) dial(lerp(topY, floor, pos), 1 - veil);
      if (phase === 'last' && !still) {
        const p = 1 - tickMark / 0.59;
        if (p > 0) halo(X, lerp(topY, floor, pos), 49 + (1 - p) * 19, '#fff3b6', 0.55 * p);
      }
      drawEffects();
      if (finale > 0.3 && finale < 7.28) drawYear(finale);
      ctx.globalAlpha = 1;
    }

    const show = [
      [0, X / W, 0.82, 1.28, 0],
      [0.16, 0.24, 0.36, 1.25, 1],
      [0.41, 0.73, 0.29, 1.32, 2],
      [0.68, 0.52, 0.32, 1.08, 0],
      [1.04, 0.19, 0.69, 0.86, 3],
      [1.42, 0.86, 0.62, 0.78, 1],
      [2.27, 0.19, 0.16, 0.6, 2],
      [2.75, 0.74, 0.82, 0.59, 0],
      [3.16, 0.84, 0.14, 0.64, 3],
      [4.09, 0.1, 0.77, 0.51, 1],
      [4.4, 0.89, 0.63, 0.48, 2],
      [5.63, 0.48, 0.42, 1.19, 0]
    ];
    function updateControls() {
      const locked = still || phase === 'last' || landing || finale >= 0;
      if (still && (document.activeElement === orb || document.activeElement === launcher)) {
        pause.focus({ preventScroll: true });
      } else if (locked && document.activeElement === orb) {
        launcher.focus({ preventScroll: true });
      }
      orb.disabled = locked;
      launcher.disabled = still;
    }
    function celebrate(start = Date.now()) {
      const age = Math.max(0, (Date.now() - start) / 1000);
      if (still || age >= finaleDuration) return;
      finaleStart = start;
      finale = age;
      ringAge = age;
      pos = 1;
      velocity = 0;
      spin = 4.5;
      landing = false;
      updateControls();
      for (const [t, x, y, p, k] of show) if (t <= age && age - t < 0.35) burst(x * W, y * H, p, k);
    }
    function releaseAll() {
      for (const [el, drag] of [
        [orb, lift],
        [launcher, hold]
      ]) {
        if (drag && el.hasPointerCapture(drag.id)) el.releasePointerCapture(drag.id);
      }
      lift = null;
      hold = null;
    }
    function clearScene() {
      releaseAll();
      motes = [];
      rockets = [];
      particles = [];
      finale = -1;
      velocity = 0;
      spin = 0.55;
      ringAge = 10;
      landing = false;
      tickMark = 1;
      logo.style.opacity = '';
      pos = phase === 'year' ? 1 : 0;
      updateControls();
    }
    function updatePhase(next, t) {
      const prev = phase;
      phase = next;
      lastLabel = '';
      hero.dataset.season = phase;
      const after = phase === 'year';
      if (prev === 'year' || (prev === 'last' && !after)) clearScene();
      if (phase === 'last' || after) {
        releaseAll();
        velocity = 0;
        pos = after ? 1 : still ? 0 : clamp(1 - countdown / 10000);
        spin = after ? 0.25 : 1;
      }
      timer.hidden = after || phase === 'last';
      eventLabel.hidden = !timer.hidden;
      eventLabel.toggleAttribute('data-large', phase === 'last');
      orb.setAttribute('aria-label', after ? 'Replay the New Year ball drop' : 'Spin the crystal ball');
      write(title, after ? 'Happy New Year' : phase === 'last' ? 'Seconds to midnight' : 'Until ' + newYear);
      if (after) {
        const atMidnight = t - midnight < finaleDuration * 1000;
        write(announcement, atMidnight ? 'Happy New Year! ' + newYear : '');
        if (atMidnight) celebrate(midnight);
      } else {
        write(announcement, phase === 'last' ? 'The final countdown has begun.' : '');
      }
      updateControls();
    }
    function interactionTip() {
      if (still) return 'Motion paused';
      if (hold) return 'Release to launch';
      if (phase === 'last') return 'Tap the sky for fireworks';
      if (finale >= 0 || landing) return 'Tap to add fireworks';
      if (phase === 'year') {
        return lift && pos < replayThreshold ? 'Release to replay' : 'Lift the ball to replay · Tap for fireworks';
      }
      return lift ? 'Flick sideways to spin' : 'Drag the ball · Hold for fireworks';
    }
    function labels() {
      if (!phase) return;
      const after = phase === 'year';
      const msg = interactionTip();
      const greeting = finale >= 0.58 && finale < 6.27;
      const key = phase + ' ' + msg + ' ' + (after ? greeting : Math.ceil(countdown / 1000));
      if (key === lastLabel) return;
      lastLabel = key;
      write(tip, msg);
      if (after) {
        write(eventLabel, greeting ? 'Happy New Year' : newYear);
        write(title, greeting ? 'Midnight' : 'Happy New Year');
      } else {
        const s = Math.max(0, Math.ceil(countdown / 1000));
        if (phase === 'last') {
          if (previousSecond !== s) {
            tickMark = 0;
            previousSecond = s;
            glitter(X, lerp(topY, floor, pos), 7, 38);
          }
          write(eventLabel, String(s));
        } else {
          [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((n, i) =>
            write(digits[i], String(n).padStart(2, '0'))
          );
        }
      }
    }
    function simulate(dt, timestamp) {
      elapsed += dt;
      ringAge += dt;
      tickMark += dt;
      if (finale >= 0) {
        // Tie the sequence to real time so resuming after a stall never replays missed bursts.
        const was = finale;
        finale = (timestamp - finaleStart) / 1000;
        if (finale >= finaleDuration || finale < 0) {
          finale = -1;
          updateControls();
        } else {
          for (const [t, x, y, p, k] of show) {
            if (was < t && finale >= t && finale - t < 0.35) burst(x * W, y * H, p, k);
          }
        }
      }
      if (hold) hold.power = clamp(hold.power + dt * 1.25);
      if (phase === 'last') {
        pos = clamp(1 - countdown / 10000);
        spin = 1.22 + 2.9 * pos;
      } else if (!lift && !landing) {
        const rest = phase === 'year' ? 1 : 0;
        const steps = Math.ceil(dt / 0.009);
        for (let i = 0; i < steps; i++) {
          const h = dt / steps;
          velocity += (64 * (rest - pos) - 8.8 * velocity) * h;
          pos += velocity * h;
          if (pos > 1.008 || pos < -0.026) {
            pos = clamp(pos, -0.026, 1.008);
            velocity *= -0.34;
          }
        }
        if (Math.abs(rest - pos) + Math.abs(velocity) < 0.001) {
          pos = rest;
          velocity = 0;
        }
      } else if (landing) {
        velocity += 4.1 * dt;
        pos += velocity * dt;
        if (pos >= 1) {
          celebrate(timestamp);
          write(announcement, 'Happy New Year! ' + year);
        }
      }
      if (!lift) {
        yaw += dt * spin;
        spin += ((phase === 'eve' ? 0.44 : 0.24) - spin) * (1 - Math.exp(-1.87 * dt));
      }
      for (const p of rockets) {
        p.age += dt;
        if (p.age >= p.duration) burst(p.tx, p.ty, p.power);
      }
      rockets = rockets.filter((r) => r.age < r.duration);
      motes = motes.filter((p) => (p.age += dt) < p.life);
      particles = particles.filter((p) => (p.age += dt) < p.life);
      if ((phase === 'eve' || phase === 'year') && Math.random() < dt * 0.56 && finale < 0 && !landing)
        glitter(rand(22, W - 22), rand(25, H - 32), 3, 23);
    }

    function stop() {
      cancelAnimationFrame(frame);
      clearTimeout(wake);
      previous = 0;
    }
    function run(stamp = performance.now()) {
      if (listeners.signal.aborted || !visible || document.hidden) return;
      const t = Date.now();
      if (t < opens || t >= closes) {
        syncCalendar();
        return;
      }
      countdown = midnight - t;
      const next =
        t >= midnight ? 'year' : countdown <= 10000 ? 'last' : countdown <= 86400000 ? 'eve' : 'early';
      if (next !== phase) updatePhase(next, t);
      const idle = !(
        hold ||
        lift ||
        landing ||
        particles.length ||
        rockets.length ||
        motes.length ||
        finale >= 0 ||
        phase === 'last' ||
        Math.abs(velocity) > 0.002 ||
        Math.abs(spin) > 0.7
      );
      if (!still && previous && stamp - previous < (idle ? 38 : 12)) {
        frame = requestAnimationFrame(run);
        return;
      }
      const dt = previous ? clamp((stamp - previous) / 1000, 0, 0.085) : 0;
      previous = stamp;
      if (!still) simulate(dt, t);
      positionBall();
      labels();
      paint();
      if (!still) frame = requestAnimationFrame(run);
      else if (phase !== 'year') wake = setTimeout(run, 1000 - (t % 1000));
    }
    function sync() {
      stop();
      if (!visible || document.hidden) clearScene();
      else run();
    }
    function setMotion(value) {
      still = value;
      clearScene();
      pause.toggleAttribute('data-still', still);
      pause.title = still ? 'Play animation' : 'Pause animation';
      pause.setAttribute('aria-label', pause.title);
    }
    pause.addEventListener('click', () => {
      paused = !still;
      try {
        sessionStorage.setItem(pauseKey, String(paused));
      } catch {
        /* Keep the in-page choice. */
      }
      setMotion(paused);
      sync();
    });
    motion.addEventListener(
      'change',
      (e) => {
        setMotion(e.matches || paused);
        sync();
      },
      { signal: listeners.signal }
    );
    function point(ev) {
      const r = art.getBoundingClientRect();
      return { x: ((ev.clientX - r.left) * W) / r.width, y: ((ev.clientY - r.top) * H) / r.height };
    }
    function ready(ev) {
      return ev.isPrimary && ev.button === 0 && phase && !still;
    }
    function replay(fromTop) {
      if (orb.disabled) return;
      if (fromTop) pos = 0;
      pos = clamp(pos);
      velocity = 0;
      landing = true;
      spin = 4.3;
      glitter(X, lerp(topY, floor, pos), 17);
      updateControls();
      sync();
    }
    orb.addEventListener('pointerdown', (ev) => {
      if (!ready(ev) || orb.disabled || lift || hold) return;
      const { x, y } = point(ev);
      orb.setPointerCapture(ev.pointerId);
      lift = { id: ev.pointerId, x, y, origin: pos, grab: y, when: performance.now(), dist: 0 };
      velocity = 0;
      spin = 0;
      glitter(X, lerp(topY, floor, pos), 9, 60);
    });
    orb.addEventListener('pointermove', (ev) => {
      if (lift?.id !== ev.pointerId) return;
      const { x, y } = point(ev),
        dx = x - lift.x,
        dy = y - lift.y,
        stamp = performance.now();
      const dt = Math.max(0.009, (stamp - lift.when) / 1000);
      pos = clamp(lift.origin + (y - lift.grab) / (floor - topY));
      velocity = clamp(dy / dt / (floor - topY), -2.8, 2.8);
      lift.dist += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.03 + dy * 0.01;
      spin = clamp((dx * 0.034 + dy * 0.008) / dt, -13, 13);
      if (Math.abs(dx) + Math.abs(dy) > 1) glitter(X + rand(-18, 18), lerp(topY, floor, pos), 2, 47);
      Object.assign(lift, { x, y, when: stamp });
      positionBall();
    });
    function drop(ev) {
      if (lift?.id !== ev.pointerId) return;
      const tap = lift.dist < 7;
      if (performance.now() - lift.when > 120) velocity = 0;
      lift = null;
      if (ev.type !== 'pointerup') {
        velocity = 0;
        spin = 0.55;
        return;
      }
      if (phase === 'year' && (pos < replayThreshold || tap)) {
        replay(tap);
        return;
      }
      if (tap) {
        spin = 9;
        velocity = 2.2;
      }
      glitter(X, lerp(topY, floor, pos), 20, 120);
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) orb.addEventListener(type, drop);
    orb.addEventListener('click', (ev) => {
      if (ev.detail || orb.disabled || lift) return;
      if (phase === 'year') replay(true);
      else {
        spin = 9;
        velocity = 2;
        glitter(X, topY, 18);
      }
    });
    orb.addEventListener('keydown', (ev) => {
      if (orb.disabled || lift || !ev.key.startsWith('Arrow')) return;
      ev.preventDefault();
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') spin = ev.key === 'ArrowLeft' ? -10 : 10;
      else if (phase === 'year' && ev.key === 'ArrowUp') replay(true);
      else velocity = ev.key === 'ArrowUp' ? -2.9 : 2.9;
      glitter(X, lerp(topY, floor, pos), 12);
    });
    launcher.addEventListener('pointerdown', (ev) => {
      if (!ready(ev) || hold || lift) return;
      const { x, y } = point(ev);
      launcher.setPointerCapture(ev.pointerId);
      hold = { id: ev.pointerId, x, y, startX: x, startY: y, power: 0 };
      glitter(x, y, 7, 38);
    });
    launcher.addEventListener('pointermove', (ev) => {
      if (hold?.id !== ev.pointerId) return;
      Object.assign(hold, point(ev));
      glitter(hold.x, hold.y, 2, 26);
    });
    launcher.addEventListener('pointerup', (ev) => {
      if (hold?.id !== ev.pointerId) return;
      const { x, y, startX, startY, power } = hold;
      hold = null;
      shoot(x, y, 0.8 + 0.74 * power, x - startX, y - startY);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      launcher.addEventListener(type, (e) => {
        if (e.pointerId === hold?.id) hold = null;
      });
    }
    launcher.addEventListener('click', (ev) => {
      if (!ev.detail) shoot(rand(0.25, 0.75) * W, rand(0.18, 0.56) * H, 1.15);
    });

    hero.addEventListener(
      'keydown',
      (ev) => {
        if (ev.key === 'Escape') {
          clearScene();
          sync();
        }
      },
      { signal: listeners.signal }
    );

    // Discard transient input and effects while hidden. The next visible frame reads
    // the real clock, even after a suspended tab or a back/forward cache restore.
    const resize = new ResizeObserver(size);
    const observer = new IntersectionObserver(([entry]) => {
      if (listeners.signal.aborted) return;
      visible = entry.isIntersecting;
      sync();
    });
    function destroy() {
      stop();
      listeners.abort();
      observer.disconnect();
      resize.disconnect();
      releaseAll();
      if (hero.contains(document.activeElement)) {
        hero.closest('.hero').querySelector('.hero-actions a:last-child')?.focus({ preventScroll: true });
      }
      logo.style.removeProperty('opacity');
      hero.prepend(logo);
      art.remove();
      pause.closest('.midnight-caption').remove();
      delete hero.dataset.season;
      canvas.width = canvas.height = 0;
    }
    hero.dataset.season = 'early';
    setMotion(still);
    size();
    resize.observe(art);
    observer.observe(hero);
    document.fonts?.ready.then(() => {
      if (!listeners.signal.aborted) numbers = null;
    });
    return { sync, destroy };
  }
})();
