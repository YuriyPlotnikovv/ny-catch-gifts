// Игровой движок: фазы idle → intro → ready → running ⇄ paused → ended
NYGame.Engine = {
  create(options) {
    const {FallingObject, Sleigh, Flyer, FloatText, Pop, randomMotion, createAlphaMask} = NYGame.entities;
    const {rand, randInt, clamp} = NYGame.utils;
    const CONFIG = NYGame.CONFIG;
    const canvas = options.canvas;
    const ctx = canvas.getContext('2d');
    const callbacks = options.callbacks || {};
    const reducedMotion = Boolean(options.reducedMotion);
    const messages = options.messages || {};
    const assets = options.assets || NYGame.Assets.images;
    const notify = (name, ...args) => {
      if (typeof callbacks[name] === 'function') {
        callbacks[name](...args);
      }
    };

    const state = {
      phase: 'idle',
      time: 0,
      score: 0,
      lives: CONFIG.lives.base,
      level: 0,
      spawnInterval: CONFIG.gift.spawnInterval,
      fallSpeed: CONFIG.fall.baseSpeed,
      spawnTimer: 0,
      candyTimer: 0,
      bagTimer: 0,
      yagaTimer: 0,
      candyBlocked: false,
      burst: false,
      burstEndsAt: 0,
      nextBurstAt: CONFIG.burst.period,
      introTimer: 0,
      nextDropAt: 0,
      readyTimer: 0,
      lastSecond: -1,
      sleigh: null,
      objects: [],
      flyers: [],
      effects: [],
      texts: [],
      lines: [],
    };

    const view = {width: 0, height: 0, dpr: 1};
    let frameId = 0;
    let lastTime = 0;
    let coarsePointer = false;
    let yagaMask = null;

    const getYagaMask = () => {
      if (!yagaMask) {
        yagaMask = createAlphaMask(assets.yaga);
      }

      return yagaMask;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const prevWidth = view.width;
      const prevHeight = view.height;

      view.width = Math.max(1, rect.width);
      view.height = Math.max(1, rect.height);
      view.dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(view.width * view.dpr);
      canvas.height = Math.round(view.height * view.dpr);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);

      if (prevWidth > 0 && prevHeight > 0) {
        const kx = view.width / prevWidth;
        const ky = view.height / prevHeight;

        state.objects.forEach((item) => {
          item.baseX *= kx;
          item.x *= kx;
          item.y *= ky;
        });

        state.flyers.forEach((flyer) => {
          flyer.x *= kx;
          flyer.y *= ky;
          flyer.baseY *= ky;
        });

        if (state.sleigh) {
          state.sleigh.viewWidth = view.width;
          state.sleigh.viewHeight = view.height;
        }
      }

      draw();
    };

    const getFallSpeed = () => {
      const speed = state.burst ? Math.min(state.fallSpeed * CONFIG.burst.speedMultiplier, CONFIG.burst.maxSpeed) : state.fallSpeed;

      return speed * view.height;
    };

    const itemSize = (
      settings,
      jitter,
    ) => clamp(Math.min(view.width, view.height) * settings.sizeFactor, settings.minSize, settings.maxSize) * rand(...jitter);

    const spawnRange = (size, swayAmp) => {
      const min = size / 2 + swayAmp;

      return [min, Math.max(min, view.width - min)];
    };

    const spawnGift = () => {
      const gift = CONFIG.gift;
      const size = itemSize(gift, gift.sizeJitter);
      const motion = randomMotion();
      const [minX, maxX] = spawnRange(size, motion.swayAmp);

      state.objects.push(new FallingObject({
        kind: 'gift',
        imageIndex: randInt(0, Math.max(0, assets.gifts.length - 1)),
        x: rand(minX, maxX),
        y: -size,
        size,
        ...motion,
      }));
    };

    const spawnBonus = (kind) => {
      const settings = CONFIG[kind];
      const size = itemSize(settings, settings.sizeJitter);
      const motion = randomMotion();
      const [minX, maxX] = spawnRange(size, motion.swayAmp);
      const item = new FallingObject({
        kind,
        x: rand(minX, maxX),
        y: 0,
        size,
        points: kind === 'bag' ? randInt(...settings.score) : 0,
        ...motion,
      });

      item.y = -item.height;

      state.objects.push(item);
    };

    const spawnYaga = () => {
      const settings = CONFIG.yaga;
      const img = assets.yaga;
      const width = clamp(Math.min(view.width, view.height) * settings.sizeFactor, settings.minSize, settings.maxSize);
      const height = img && img.naturalWidth ? width * img.naturalHeight / img.naturalWidth : width * 0.66;
      const direction = Math.random() < 0.5 ? -1 : 1;

      state.flyers.push(new Flyer({
        mask: getYagaMask(),
        width,
        height,
        x: direction > 0 ? -width / 2 : view.width + width / 2,
        y: rand(...settings.yRange) * view.height,
        direction,
        speed: (view.width + width) / rand(...settings.duration),
        swayAmp: rand(...settings.swayAmp),
        swayFreq: rand(...settings.swayFreq),
      }));
    };

    const spawnIntroGift = () => {
      const intro = CONFIG.intro;
      const sleigh = state.sleigh;
      const size = itemSize(CONFIG.gift, CONFIG.gift.sizeJitter) * intro.giftScale;
      const motion = randomMotion(true);
      const [minX, maxX] = spawnRange(size, motion.swayAmp);

      state.objects.push(new FallingObject({
        kind: 'intro',
        imageIndex: randInt(0, Math.max(0, assets.gifts.length - 1)),
        x: clamp(sleigh.x + rand(-intro.giftScatter, intro.giftScatter) * sleigh.width, minX, maxX),
        y: sleigh.y + sleigh.width * 0.3,
        size,
        ...motion,
        speedFactor: (intro.fallSpeed / CONFIG.fall.baseSpeed) * motion.speedFactor,
      }));
    };

    const countItems = (kind) => state.objects.filter((item) => item.kind === kind).length;

    const addText = (x, y, text, options) => {
      state.texts.push(new FloatText(x, y, text, options));
    };

    const loseLife = () => {
      if (state.phase !== 'running') {
        return;
      }

      state.lives = Math.max(0, state.lives - 1);
      notify('onLives', state.lives);

      if (state.lives <= CONFIG.lives.base) {
        state.candyBlocked = false;
      }

      if (state.lives <= 0) {
        endGame('lives');
      }
    };

    const gainLife = () => {
      state.lives = Math.min(CONFIG.lives.max, state.lives + 1);
      notify('onLives', state.lives);

      if (state.lives >= CONFIG.lives.max) {
        state.candyBlocked = true;
      }
    };

    const catchItem = (item, index) => {
      state.objects.splice(index, 1);
      state.effects.push(new Pop(item.x, item.y, item.size));

      if (item.kind === 'gift') {
        state.score += 1;
        notify('onScore', state.score);
        addText(item.x, item.y - item.size / 2, '+1');
      } else if (item.kind === 'candy') {
        gainLife();
        addText(item.x, item.y - item.size / 2, messages.candy || '+1', {color: CONFIG.fallback.candyText});
      } else {
        state.score += item.points;
        notify('onScore', state.score);
        addText(item.x, item.y - item.size / 2, `+${item.points}`);
      }
    };

    const catchYaga = (index) => {
      const flyer = state.flyers[index];
      const loss = Math.min(state.score, randInt(...CONFIG.yaga.steal));

      state.flyers.splice(index, 1);
      state.score -= loss;
      state.effects.push(new Pop(flyer.x, flyer.y, flyer.width, CONFIG.fallback.yagaPop));
      addText(flyer.x, flyer.y - flyer.height / 2, `−${loss}`, {size: 26, color: CONFIG.fallback.yagaText});
      notify('onScore', state.score);
    };

    const hitTest = (px, py) => {
      const hit = CONFIG.hit;
      const passes = [true, false];

      for (let p = 0; p < passes.length; p += 1) {
        for (let i = state.objects.length - 1; i >= 0; i -= 1) {
          const item = state.objects[i];
          const isBonus = item.kind === 'candy' || item.kind === 'bag';

          if (item.kind === 'intro' || isBonus !== passes[p]) {
            continue;
          }

          const pad = Math.max(item.size * hit.padding, (hit.minTarget - item.size) / 2) + (coarsePointer ? hit.touchPad : 0);

          if (Math.abs(px - item.x) <= item.size / 2 + pad && Math.abs(py - item.y) <= item.height / 2 + pad) {
            return {item, index: i};
          }
        }
      }

      return null;
    };

    const onPointerDown = (px, py) => {
      if (state.phase !== 'running') {
        return;
      }

      const yagaIndex = state.flyers.findIndex((flyer) => {
        if (!flyer.mask) {
          flyer.mask = getYagaMask();
        }

        return flyer.hit(px, py, coarsePointer ? 0 : 2);
      });

      if (yagaIndex !== -1) {
        catchYaga(yagaIndex);

        return;
      }

      const found = hitTest(px, py);

      if (found) {
        catchItem(found.item, found.index);
      }
    };

    const updateDifficulty = () => {
      const level = Math.floor(state.time / CONFIG.fall.levelStep);

      state.level = level;
      state.spawnInterval = Math.max(CONFIG.gift.minSpawnInterval, CONFIG.gift.spawnInterval * Math.pow(CONFIG.gift.intervalDecay, level));
      state.fallSpeed = Math.min(CONFIG.fall.maxSpeed, CONFIG.fall.baseSpeed * Math.pow(CONFIG.fall.speedGrowth, level));
    };

    const updateBurst = () => {
      if (!state.burst && state.time >= state.nextBurstAt) {
        state.burst = true;
        state.burstEndsAt = state.time + CONFIG.burst.duration;
        state.nextBurstAt = state.time + CONFIG.burst.period;
        notify('onBurst', true);
      }

      if (state.burst && state.time >= state.burstEndsAt) {
        state.burst = false;
        notify('onBurst', false);
      }
    };

    const updateLines = (dt) => {
      if (!state.burst) {
        state.lines = [];

        return;
      }

      while (state.lines.length < 14) {
        state.lines.push({x: rand(0, view.width), y: rand(-view.height, 0), length: rand(40, 140)});
      }

      state.lines.forEach((line) => {
        line.y += getFallSpeed() * 2.2 * dt;

        if (line.y > view.height) {
          line.y = -line.length;
          line.x = rand(0, view.width);
        }
      });
    };

    const updateIntro = (dt) => {
      const intro = CONFIG.intro;

      state.introTimer += dt;
      state.sleigh.update(dt);

      while (state.introTimer >= state.nextDropAt && state.nextDropAt <= intro.duration * 0.75) {
        spawnIntroGift();
        state.nextDropAt += intro.dropEvery;
      }

      state.objects.forEach((item) => item.update(dt, CONFIG.fall.baseSpeed * view.height));
      state.objects = state.objects.filter((item) => !item.isOut(view.height));

      if (state.sleigh.done) {
        state.sleigh = null;
        state.phase = 'ready';
        state.readyTimer = 0;
        notify('onReady');
      }
    };

    const updateReady = (dt) => {
      state.readyTimer += dt;
      state.objects.forEach((item) => item.update(dt, CONFIG.fall.baseSpeed * view.height));
      state.objects = state.objects.filter((item) => !item.isOut(view.height));

      if (state.readyTimer >= CONFIG.intro.readyDuration) {
        start();
      }
    };

    const updateRunning = (dt) => {
      state.time += dt;
      updateDifficulty();
      updateBurst();
      updateLines(dt);

      const fallSpeed = getFallSpeed();

      state.spawnTimer -= dt;

      while (state.spawnTimer <= 0) {
        spawnGift();
        state.spawnTimer += state.spawnInterval;
      }

      state.candyTimer -= dt;

      if (state.candyTimer <= 0) {
        if (!state.candyBlocked && countItems('candy') < CONFIG.candy.maxOnScreen) {
          spawnBonus('candy');
        }

        state.candyTimer = rand(...CONFIG.candy.interval);
      }

      state.bagTimer -= dt;

      if (state.bagTimer <= 0) {
        if (countItems('bag') < CONFIG.bag.maxOnScreen) {
          spawnBonus('bag');
        }

        state.bagTimer = rand(...CONFIG.bag.interval);
      }

      state.yagaTimer -= dt;

      if (state.yagaTimer <= 0) {
        if (state.burst || state.flyers.length >= CONFIG.yaga.maxOnScreen) {
          state.yagaTimer = rand(2, 4);
        } else {
          spawnYaga();
          state.yagaTimer = rand(...CONFIG.yaga.interval);
        }
      }

      for (let i = state.flyers.length - 1; i >= 0; i -= 1) {
        const flyer = state.flyers[i];

        flyer.update(dt);

        if (flyer.isOut(view.width)) {
          state.flyers.splice(i, 1);
        }
      }

      for (let i = state.objects.length - 1; i >= 0; i -= 1) {
        const item = state.objects[i];

        item.update(dt, fallSpeed);

        if (item.isOut(view.height)) {
          state.objects.splice(i, 1);

          if (item.kind === 'gift' || item.kind === 'bag') {
            notify('onMiss');
            loseLife();
          }
        }
      }

      const second = Math.floor(state.time);

      if (second !== state.lastSecond) {
        state.lastSecond = second;
        notify('onTime', state.time);
      }
    };

    const updateEffects = (dt) => {
      state.effects.forEach((item) => item.update(dt));
      state.texts.forEach((item) => item.update(dt));
      state.effects = state.effects.filter((item) => !item.done);
      state.texts = state.texts.filter((item) => !item.done);
    };

    const draw = () => {
      ctx.clearRect(0, 0, view.width, view.height);

      if (state.lines.length) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 2;

        state.lines.forEach((line) => {
          ctx.beginPath();
          ctx.moveTo(line.x, line.y);
          ctx.lineTo(line.x, line.y + line.length);
          ctx.stroke();
        });

        ctx.restore();
      }

      if (state.sleigh) {
        state.sleigh.draw(ctx);
      }

      state.objects.forEach((item) => item.draw(ctx));
      state.flyers.forEach((item) => item.draw(ctx));
      state.effects.forEach((item) => item.draw(ctx));
      state.texts.forEach((item) => item.draw(ctx));
    };

    const frame = (now) => {
      const dt = Math.min((now - lastTime) / 1000, CONFIG.loop.maxDt);

      lastTime = now;

      if (state.phase === 'intro') {
        updateIntro(dt);
      } else if (state.phase === 'ready') {
        updateReady(dt);
      } else if (state.phase === 'running') {
        updateRunning(dt);
      }

      updateEffects(dt);

      if (['intro', 'ready', 'running'].includes(state.phase)) {
        draw();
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

    const stopLoop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const reset = () => {
      stopLoop();
      state.phase = 'idle';
      state.time = 0;
      state.score = 0;
      state.lives = CONFIG.lives.base;
      state.level = 0;
      state.spawnInterval = CONFIG.gift.spawnInterval;
      state.fallSpeed = CONFIG.fall.baseSpeed;
      state.spawnTimer = 0;
      state.candyTimer = 0;
      state.bagTimer = 0;
      state.yagaTimer = 0;
      state.candyBlocked = false;
      state.burst = false;
      state.burstEndsAt = 0;
      state.nextBurstAt = CONFIG.burst.period;
      state.introTimer = 0;
      state.readyTimer = 0;
      state.lastSecond = -1;
      state.sleigh = null;
      state.objects = [];
      state.flyers = [];
      state.effects = [];
      state.texts = [];
      state.lines = [];

      notify('onScore', 0);
      notify('onLives', state.lives);
      notify('onTime', 0);
      draw();
    };

    const playIntro = () => {
      if (!['idle', 'ended'].includes(state.phase)) {
        return;
      }

      reset();

      if (reducedMotion) {
        state.phase = 'ready';
        notify('onReady');
      } else {
        const intro = CONFIG.intro;
        const width = Math.min(view.width, view.height) * intro.sleighFactor;

        state.phase = 'intro';
        state.sleigh = new Sleigh({
          width,
          height: width,
          duration: intro.duration,
          viewWidth: view.width,
          viewHeight: view.height,
          yFactor: intro.yFactor,
        });
        state.introTimer = 0;
        state.nextDropAt = intro.firstDropAt;
      }

      startLoop();
    };

    const start = () => {
      state.objects.forEach((item) => {
        item.fading = true;
      });

      state.phase = 'running';
      state.time = 0;
      state.spawnTimer = 0.5;
      state.candyTimer = rand(...CONFIG.candy.interval);
      state.bagTimer = rand(...CONFIG.bag.interval);
      state.yagaTimer = rand(...CONFIG.yaga.firstDelay);
      notify('onStarted');
    };

    const pause = () => {
      if (state.phase !== 'running') {
        return;
      }

      state.phase = 'paused';
      stopLoop();
    };

    const resume = () => {
      if (state.phase !== 'paused') {
        return;
      }

      state.phase = 'running';
      startLoop();
    };

    const endGame = (reason = 'manual') => {
      if (!['running', 'paused', 'intro', 'ready'].includes(state.phase)) {
        return;
      }

      state.phase = 'ended';
      stopLoop();
      state.burst = false;
      notify('onBurst', false);
      notify('onGameOver', {score: state.score, reason, time: state.time});
    };

    const finite = (value, fallback = 0) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

    const snapshot = () => {
      if (!['running', 'paused'].includes(state.phase)) {
        return null;
      }

      return {
        time: state.time,
        score: state.score,
        lives: state.lives,
        spawnTimer: state.spawnTimer,
        candyTimer: state.candyTimer,
        bagTimer: state.bagTimer,
        yagaTimer: state.yagaTimer,
        candyBlocked: state.candyBlocked,
        burst: state.burst,
        burstEndsAt: state.burstEndsAt,
        nextBurstAt: state.nextBurstAt,
        objects: state.objects.map((item) => ({
          kind: item.kind,
          imageIndex: item.imageIndex,
          x: item.x / view.width,
          baseX: item.baseX / view.width,
          y: item.y / view.height,
          size: item.size,
          speedFactor: item.speedFactor,
          swayAmp: item.swayAmp,
          swayFreq: item.swayFreq,
          swayPhase: item.swayPhase,
          rockAmp: item.rockAmp,
          angularSpeed: item.angularSpeed,
          points: item.points,
          age: item.age,
          angle: item.angle,
          alpha: item.alpha,
          fading: item.fading,
        })),
        flyers: state.flyers.map((flyer) => ({
          width: flyer.width,
          height: flyer.height,
          x: flyer.x / view.width,
          y: flyer.y / view.height,
          baseY: flyer.baseY / view.height,
          direction: flyer.direction,
          speed: flyer.speed / view.width,
          swayAmp: flyer.swayAmp,
          swayFreq: flyer.swayFreq,
          swayPhase: flyer.swayPhase,
          age: flyer.age,
        })),
      };
    };

    const restore = (data) => {
      if (state.phase !== 'idle' || !data || !Array.isArray(data.objects) || !Array.isArray(data.flyers)) {
        return false;
      }

      reset();

      state.phase = 'paused';
      state.time = Math.max(0, finite(data.time));
      state.score = Math.max(0, Math.round(finite(data.score)));
      state.lives = clamp(Math.round(finite(data.lives, CONFIG.lives.base)), 1, CONFIG.lives.max);
      state.spawnTimer = Math.max(0, finite(data.spawnTimer));
      state.candyTimer = Math.max(0, finite(data.candyTimer));
      state.bagTimer = Math.max(0, finite(data.bagTimer));
      state.yagaTimer = Math.max(0, finite(data.yagaTimer));
      state.candyBlocked = Boolean(data.candyBlocked);
      state.burstEndsAt = Math.max(0, finite(data.burstEndsAt));
      state.nextBurstAt = Math.max(0, finite(data.nextBurstAt, CONFIG.burst.period));
      state.burst = Boolean(data.burst) && state.time < state.burstEndsAt;

      data.objects.forEach((item) => {
        if (!item || !['gift', 'candy', 'bag'].includes(item.kind)) {
          return;
        }

        const size = finite(item.size);

        if (size <= 0) {
          return;
        }

        const object = new FallingObject({
          kind: item.kind,
          imageIndex: Math.abs(Math.round(finite(item.imageIndex))) % Math.max(1, assets.gifts.length),
          x: finite(item.x) * view.width,
          y: finite(item.y) * view.height,
          size,
          speedFactor: Math.max(0.01, finite(item.speedFactor, 1)),
          swayAmp: finite(item.swayAmp),
          swayFreq: finite(item.swayFreq),
          swayPhase: finite(item.swayPhase),
          rockAmp: finite(item.rockAmp),
          angularSpeed: finite(item.angularSpeed),
          points: Math.max(0, Math.round(finite(item.points))),
        });

        object.baseX = finite(item.baseX, finite(item.x)) * view.width;
        object.age = Math.max(0, finite(item.age));
        object.angle = finite(item.angle);
        object.alpha = clamp(finite(item.alpha, 1), 0, 1);
        object.fading = Boolean(item.fading);

        state.objects.push(object);
      });

      data.flyers.forEach((item) => {
        if (!item) {
          return;
        }

        const width = finite(item.width);

        if (width <= 0) {
          return;
        }

        const flyer = new Flyer({
          mask: getYagaMask(),
          width,
          height: Math.max(1, finite(item.height, width * 0.66)),
          x: finite(item.x) * view.width,
          y: finite(item.y) * view.height,
          direction: item.direction < 0 ? -1 : 1,
          speed: Math.max(0, finite(item.speed) * view.width),
          swayAmp: finite(item.swayAmp),
          swayFreq: finite(item.swayFreq, 0.6),
        });

        flyer.baseY = finite(item.baseY) * view.height;
        flyer.swayPhase = finite(item.swayPhase);
        flyer.age = Math.max(0, finite(item.age));

        state.flyers.push(flyer);
      });

      updateDifficulty();
      state.lastSecond = Math.floor(state.time);

      notify('onScore', state.score);
      notify('onLives', state.lives);
      notify('onTime', state.time);
      draw();

      return true;
    };

    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();

      onPointerDown(event.clientX - rect.left, event.clientY - rect.top);
    });

    if (typeof window.matchMedia === 'function') {
      const query = window.matchMedia('(pointer: coarse)');

      coarsePointer = query.matches;
    }

    resize();

    if (typeof window.ResizeObserver === 'function') {
      new ResizeObserver(() => resize()).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
      window.addEventListener('orientationchange', resize);
    }

    return {
      reset,
      playIntro,
      pause,
      resume,
      end: endGame,
      snapshot,
      restore,
      resize,
      onPointerDown,
      getState: () => state,
    };
  },
};
