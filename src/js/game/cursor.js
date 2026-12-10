// Шлейф блесток за курсором-варежкой
(() => {
  const utils = window.NYGame && window.NYGame.utils;

  if (!utils || typeof window.matchMedia !== 'function') {
    return;
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }

  const {rand} = utils;

  const settings = {
    trailLife: 0.42,
    pointGap: 4,
    maxPoints: 120,
    followRate: 13,
    moveThreshold: 24,
    glowWidth: 18,
    coreWidth: 3.4,
    bands: 8,
    sparkGap: 14,
    maxSparks: 140,
    burstSparks: 14,
    headRadius: 22,
  };

  const glowSteps = [[1, 0.1], [0.62, 0.16], [0.34, 0.24]];
  const coreSteps = [[1, 1]];

  const canvas = document.createElement('canvas');

  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const view = {width: 1, height: 1, dpr: 1};
  const pointer = {x: 0, y: 0, seen: false, moved: 0};
  const head = {x: 0, y: 0, alpha: 0};
  const trail = {x: 0, y: 0, ready: false};
  const maxNodes = settings.maxPoints + 2;
  const nodes = {
    x: new Float32Array(maxNodes),
    y: new Float32Array(maxNodes),
    nx: new Float32Array(maxNodes),
    ny: new Float32Array(maxNodes),
    count: 0,
  };
  const points = [];
  const sparks = [];

  let colors = null;
  let pathSinceSpark = 0;
  let pointerSpeed = 0;
  let frameId = 0;
  let lastTime = 0;

  const resize = () => {
    view.width = Math.max(1, document.documentElement.clientWidth);
    view.height = Math.max(1, document.documentElement.clientHeight);
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(view.width * view.dpr);
    canvas.height = Math.round(view.height * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);

    clear();
  };

  const readRgb = (name, fallback) => {
    const value = window.getComputedStyle(document.documentElement).getPropertyValue(`--cursor-${name}-rgb`).trim();

    return /^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/.test(value) ? value : fallback;
  };

  const getColors = () => {
    if (!colors) {
      colors = {
        glow: readRgb('glow', '255, 170, 70'),
        core: readRgb('core', '255, 232, 180'),
        spark: readRgb('spark', '255, 247, 234'),
      };
    }

    return colors;
  };

  const createSpark = (x, y, vx, vy) => {
    const spark = {
      x,
      y,
      vx,
      vy,
      age: 0,
      life: rand(0.7, 1.4),
      size: rand(0.8, 2.2),
      star: Math.random() < 0.25,
      spin: rand(0, Math.PI * 2),
      spinSpeed: rand(-4, 4),
      gold: Math.random() < 0.4,
    };

    sparks.push(spark);

    return spark;
  };

  const update = (dt, now) => {
    const instantSpeed = pointer.moved / Math.max(dt, 1e-4);

    pointer.moved = 0;
    pointerSpeed += (instantSpeed - pointerSpeed) * Math.min(1, dt * 15);

    const k = 1 - Math.exp(-dt * settings.followRate);
    const prevX = head.x;
    const prevY = head.y;

    head.x += (pointer.x - head.x) * k;
    head.y += (pointer.y - head.y) * k;

    if (pointerSpeed > settings.moveThreshold) {
      head.alpha = Math.min(1, head.alpha + dt * 7);
    } else {
      head.alpha = Math.max(0, head.alpha - dt * 2.1);
    }

    const moveX = head.x - prevX;
    const moveY = head.y - prevY;
    const moveLength = Math.hypot(moveX, moveY);

    if (!trail.ready) {
      trail.x = head.x;
      trail.y = head.y;
      trail.ready = true;
    }

    const totalX = head.x - trail.x;
    const totalY = head.y - trail.y;
    const totalLength = Math.hypot(totalX, totalY);
    const steps = Math.floor(totalLength / settings.pointGap);

    if (steps > 0) {
      const stepX = totalX / totalLength * settings.pointGap;
      const stepY = totalY / totalLength * settings.pointGap;

      for (let i = 1; i <= steps; i += 1) {
        points.push({x: trail.x + stepX * i, y: trail.y + stepY * i, time: now});
      }

      trail.x += stepX * steps;
      trail.y += stepY * steps;
    }

    const expireBefore = now - settings.trailLife;

    while (points.length && points[0].time < expireBefore) {
      points.shift();
    }

    if (points.length > settings.maxPoints) {
      points.splice(0, points.length - settings.maxPoints);
    }

    pathSinceSpark += moveLength;

    while (pathSinceSpark >= settings.sparkGap && sparks.length < settings.maxSparks) {
      pathSinceSpark -= settings.sparkGap * rand(0.5, 1.5);

      const along = Math.random();
      const angle = rand(0, Math.PI * 2);
      const spread = rand(0, settings.glowWidth * 0.7);
      const inherit = Math.max(-60, Math.min(60, moveLength / Math.max(dt, 1e-4) * -0.03));

      createSpark(
        prevX + moveX * along + Math.cos(angle) * spread,
        prevY + moveY * along + Math.sin(angle) * spread,
        inherit + rand(-25, 25),
        rand(-40, 10),
      );
    }

    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const spark = sparks[i];

      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= Math.max(0, 1 - 2.2 * dt);
      spark.vy = (spark.vy + 60 * dt) * Math.max(0, 1 - 1.2 * dt);
      spark.spin += spark.spinSpeed * dt;

      if (spark.age >= spark.life) {
        sparks.splice(i, 1);
      }
    }
  };

  const buildNodes = () => {
    const count = pointer.seen ? points.length + 1 : 0;

    nodes.count = count;

    if (!count) {
      return;
    }

    for (let i = 0; i < count; i += 1) {
      const last = i === count - 1;

      nodes.x[i] = last ? head.x : points[i].x;
      nodes.y[i] = last ? head.y : points[i].y;
    }

    for (let i = 0; i < count; i += 1) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(count - 1, i + 1);
      const dx = nodes.x[next] - nodes.x[prev];
      const dy = nodes.y[next] - nodes.y[prev];
      const length = Math.hypot(dx, dy);

      nodes.nx[i] = length > 1e-3 ? -dy / length : 0;
      nodes.ny[i] = length > 1e-3 ? dx / length : 0;
    }
  };

  const drawRibbon = (rgb, width, opacity, steps) => {
    const count = nodes.count;

    if (count < 3 || head.alpha <= 0.004) {
      return;
    }

    const quads = count - 1;
    const bands = Math.min(settings.bands, quads);
    const perBand = Math.ceil(quads / bands);

    ctx.fillStyle = `rgb(${rgb})`;

    for (let step = 0; step < steps.length; step += 1) {
      const stepWidth = width * steps[step][0];
      const stepAlpha = opacity * steps[step][1] * head.alpha;

      for (let band = 0; band < bands; band += 1) {
        const from = band * perBand;
        const to = Math.min(quads, from + perBand);
        const fade = (band + 1) / bands;

        ctx.globalAlpha = stepAlpha * fade * fade;
        ctx.beginPath();

        for (let i = from; i < to; i += 1) {
          const widthFrom = stepWidth * (i + 1) / count / 2;
          const widthTo = stepWidth * (i + 2) / count / 2;

          ctx.moveTo(nodes.x[i] + nodes.nx[i] * widthFrom, nodes.y[i] + nodes.ny[i] * widthFrom);
          ctx.lineTo(nodes.x[i + 1] + nodes.nx[i + 1] * widthTo, nodes.y[i + 1] + nodes.ny[i + 1] * widthTo);
          ctx.lineTo(nodes.x[i + 1] - nodes.nx[i + 1] * widthTo, nodes.y[i + 1] - nodes.ny[i + 1] * widthTo);
          ctx.lineTo(nodes.x[i] - nodes.nx[i] * widthFrom, nodes.y[i] - nodes.ny[i] * widthFrom);
          ctx.closePath();
        }

        if (to === quads) {
          ctx.moveTo(head.x + stepWidth / 2, head.y);
          ctx.arc(head.x, head.y, stepWidth / 2, 0, Math.PI * 2, true);
        }

        ctx.fill();
      }
    }
  };

  const drawHead = (palette) => {
    if (head.alpha <= 0.004) {
      return;
    }

    const gradient = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, settings.headRadius);

    gradient.addColorStop(0, `rgba(${palette.spark}, ${0.95 * head.alpha})`);
    gradient.addColorStop(0.25, `rgba(${palette.core}, ${0.55 * head.alpha})`);
    gradient.addColorStop(1, `rgba(${palette.glow}, 0)`);

    ctx.globalAlpha = 1;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(head.x, head.y, settings.headRadius, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawSparks = (palette) => {
    sparks.forEach((spark) => {
      const progress = spark.age / spark.life;
      const fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
      const twinkle = 0.65 + 0.35 * Math.sin(spark.age * 18 + spark.spin);

      ctx.globalAlpha = Math.max(0, fade * twinkle);
      ctx.fillStyle = `rgb(${spark.gold ? palette.core : palette.spark})`;
      ctx.beginPath();

      if (spark.star) {
        const outer = spark.size * 2.2;
        const inner = outer * 0.28;

        for (let i = 0; i < 8; i += 1) {
          const angle = spark.spin + i * Math.PI / 4;
          const radius = i % 2 === 0 ? outer : inner;
          const px = spark.x + Math.cos(angle) * radius;
          const py = spark.y + Math.sin(angle) * radius;

          if (i === 0) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }

        ctx.closePath();
      } else {
        ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      }

      ctx.fill();
    });
  };

  const render = () => {
    ctx.clearRect(0, 0, view.width, view.height);

    if (head.alpha <= 0.004 && !sparks.length) {
      return;
    }

    const palette = getColors();

    buildNodes();

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    drawRibbon(palette.glow, settings.glowWidth, 1, glowSteps);
    drawHead(palette);
    drawSparks(palette);
    drawRibbon(palette.core, settings.coreWidth, 0.9, coreSteps);

    ctx.restore();
  };

  const frame = (now) => {
    const dt = Math.min((now - lastTime) / 1000, 0.05);

    lastTime = now;

    update(dt, now / 1000);
    render();

    if (points.length || sparks.length || head.alpha > 0.004) {
      frameId = window.requestAnimationFrame(frame);
    } else {
      frameId = 0;
    }
  };

  const startLoop = () => {
    if (!frameId) {
      lastTime = window.performance.now();
      frameId = window.requestAnimationFrame(frame);
    }
  };

  const clear = () => {
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }

    points.length = 0;
    sparks.length = 0;
    pathSinceSpark = 0;
    pointerSpeed = 0;
    head.alpha = 0;
    trail.ready = false;
    pointer.seen = false;

    ctx.clearRect(0, 0, view.width, view.height);
  };

  document.documentElement.addEventListener('mouseleave', clear);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clear();
    }
  });
  window.addEventListener('resize', resize);

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
      return;
    }

    if (!pointer.seen) {
      head.x = event.clientX;
      head.y = event.clientY;
      trail.ready = false;
      pointer.seen = true;
    } else {
      pointer.moved += Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    }

    pointer.x = event.clientX;
    pointer.y = event.clientY;
    startLoop();
  }, {passive: true});

  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
      return;
    }

    for (let i = 0; i < settings.burstSparks && sparks.length < settings.maxSparks; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(60, 200);
      const spark = createSpark(event.clientX, event.clientY, Math.cos(angle) * speed, Math.sin(angle) * speed);

      spark.life = rand(0.4, 0.8);
    }

    startLoop();
  }, {passive: true});

  resize();
})();
