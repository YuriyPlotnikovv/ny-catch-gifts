// Сущности игры: падающие объекты (подарки, леденцы, мешки), сани, Баба-Яга, эффекты
NYGame.entities = (() => {
  const {rand, easeInOut} = NYGame.utils;
  const CONFIG = NYGame.CONFIG;

  const randomMotion = (animated = false) => {
    const motion = CONFIG.motion;
    const roll = Math.random();
    const effects = motion.swayChance + motion.rotationChance;
    const swayChance = animated ? motion.swayChance / effects : motion.swayChance;
    const spinChance = animated ? motion.rotationChance / effects : motion.rotationChance;
    const swaying = roll < swayChance;
    const spinning = !swaying && roll < swayChance + spinChance;

    return {
      speedFactor: rand(...motion.speedJitter),
      swayAmp: swaying ? rand(...motion.swayAmp) : 0,
      swayFreq: rand(...motion.swayFreq),
      swayPhase: Math.random() < 0.5 ? 0 : Math.PI,
      rockAmp: rand(...motion.rockAmp),
      angularSpeed: spinning ? rand(...motion.rotationSpeed) * (Math.random() < 0.5 ? -1 : 1) : 0,
    };
  };

  class FallingObject {
    constructor(options) {
      this.kind = options.kind;
      this.imageIndex = options.imageIndex || 0;
      this.x = options.x;
      this.baseX = options.x;
      this.y = options.y;
      this.size = options.size;
      this.speedFactor = options.speedFactor;
      this.swayAmp = options.swayAmp;
      this.swayFreq = options.swayFreq;
      this.swayPhase = options.swayPhase;
      this.rockAmp = options.rockAmp;
      this.angularSpeed = options.angularSpeed;
      this.points = options.points || 0;
      this.age = 0;
      this.angle = 0;
      this.alpha = 1;
      this.fading = false;
    }

    update(dt, fallSpeed) {
      this.age += dt;
      this.y += fallSpeed * this.speedFactor * dt;

      if (this.swayAmp) {
        const phase = this.age * this.swayFreq * Math.PI * 2;

        this.x = this.baseX + Math.sin(phase + this.swayPhase) * this.swayAmp;
        this.angle = Math.sin(phase + this.swayPhase) * this.rockAmp;
      } else {
        this.x = this.baseX;
        this.angle += this.angularSpeed * dt;
      }

      if (this.fading) {
        this.alpha = Math.max(0, this.alpha - dt * 5);
      }
    }

    get image() {
      const images = NYGame.Assets.images;

      if (this.kind === 'gift' || this.kind === 'intro') {
        return images.gifts[this.imageIndex] || null;
      }

      return images[this.kind] || null;
    }

    get height() {
      const img = this.image;

      return img && img.naturalHeight ? this.size * img.naturalHeight / img.naturalWidth : this.size;
    }

    isOut(height) {
      return (this.fading && this.alpha <= 0) || this.y - this.height / 2 > height;
    }

    draw(ctx) {
      const img = this.image;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.globalAlpha = this.alpha;

      if (img) {
        ctx.drawImage(img, -this.size / 2, -this.height / 2, this.size, this.height);
      } else if (this.kind === 'candy' || this.kind === 'bag') {
        drawRoundPlaceholder(ctx, this.size, this.height, CONFIG.fallback[this.kind]);
      } else {
        drawGiftPlaceholder(ctx, this.size, this.height, CONFIG.fallback.gifts[this.imageIndex % CONFIG.fallback.gifts.length]);
      }

      ctx.restore();
    }
  }

  class Sleigh {
    constructor(options) {
      this.width = options.width;
      this.height = options.height;
      this.duration = options.duration;
      this.viewWidth = options.viewWidth;
      this.viewHeight = options.viewHeight;
      this.yFactor = options.yFactor;
      this.age = 0;
      this.x = -this.width;
      this.y = 0;
      this.angle = 0;
    }

    update(dt) {
      this.age += dt;
      const progress = Math.min(1, this.age / this.duration);

      this.x = -this.width / 2 + (this.viewWidth + this.width) * easeInOut(progress);
      this.y = this.viewHeight * this.yFactor + Math.sin(this.age * 3) * 8;
      this.angle = Math.sin(this.age * 3) * 0.04;
    }

    get done() {
      return this.age >= this.duration;
    }

    draw(ctx) {
      const img = NYGame.Assets.images.sleigh;
      const width = this.width;
      const height = img && img.naturalHeight ? width * img.naturalHeight / img.naturalWidth : width * 0.9;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      if (img) {
        ctx.drawImage(img, -width / 2, -height / 2, width, height);
      } else {
        drawRoundPlaceholder(ctx, width, height * 0.5, CONFIG.fallback.sleigh);
      }

      ctx.restore();
    }
  }

  class Flyer {
    constructor(options) {
      this.kind = 'yaga';
      this.mask = options.mask || null;
      this.width = options.width;
      this.height = options.height;
      this.x = options.x;
      this.y = options.y;
      this.baseY = options.y;
      this.direction = options.direction;
      this.speed = options.speed;
      this.swayAmp = options.swayAmp;
      this.swayFreq = options.swayFreq;
      this.swayPhase = Math.random() * Math.PI * 2;
      this.age = 0;
    }

    update(dt) {
      this.age += dt;
      this.x += this.direction * this.speed * dt;
      this.y = this.baseY + Math.sin(this.age * this.swayFreq * Math.PI * 2 + this.swayPhase) * this.swayAmp;
    }

    isOut(viewWidth) {
      return this.direction > 0 ? this.x - this.width / 2 > viewWidth : this.x + this.width / 2 < 0;
    }

    draw(ctx) {
      const img = NYGame.Assets.images.yaga;

      ctx.save();
      ctx.translate(this.x, this.y);

      if (this.direction < 0) {
        ctx.scale(-1, 1);
      }

      if (img) {
        ctx.drawImage(img, -this.width / 2, -this.height / 2, this.width, this.height);
      } else {
        drawRoundPlaceholder(ctx, this.width, this.height * 0.7, CONFIG.fallback.yaga);
      }

      ctx.restore();
    }

    hit(px, py, tolerance) {
      if (!this.mask) {
        return Math.abs(px - this.x) <= this.width / 2 && Math.abs(py - this.y) <= this.height / 2;
      }

      const mask = this.mask;

      const localX = (px - this.x) * this.direction + this.width / 2;
      const localY = py - this.y + this.height / 2;

      if (localX < 0 || localY < 0 || localX >= this.width || localY >= this.height) {
        return false;
      }

      const x = Math.floor(localX / this.width * mask.width);
      const y = Math.floor(localY / this.height * mask.height);
      const isSolid = (checkX, checkY) => checkX >= 0 && checkY >= 0 && checkX < mask.width && checkY < mask.height
        && mask.alpha[checkY * mask.width + checkX] > 40;

      for (let offsetY = -tolerance; offsetY <= tolerance; offsetY += 1) {
        for (let offsetX = -tolerance; offsetX <= tolerance; offsetX += 1) {
          if (isSolid(x + offsetX, y + offsetY)) {
            return true;
          }
        }
      }

      return false;
    }
  }

  class FloatText {
    constructor(x, y, text, options = {}) {
      this.x = x;
      this.y = y;
      this.text = text;
      this.size = options.size || 22;
      this.color = options.color || CONFIG.fallback.text;
      this.age = 0;
      this.duration = 0.9;
    }

    update(dt) {
      this.age += dt;
      this.y -= 60 * dt;
    }

    get done() {
      return this.age >= this.duration;
    }

    draw(ctx) {
      const progress = this.age / this.duration;

      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.font = `bold ${this.size}px "Montserrat", "Arial", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.strokeText(this.text, this.x, this.y);
      ctx.fillStyle = this.color;
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

  class Pop {
    constructor(x, y, size, color) {
      this.x = x;
      this.y = y;
      this.size = size;
      this.color = color || CONFIG.fallback.pop;
      this.age = 0;
      this.duration = 0.15;
    }

    update(dt) {
      this.age += dt;
    }

    get done() {
      return this.age >= this.duration;
    }

    draw(ctx) {
      const progress = this.age / this.duration;
      const radius = this.size * (0.3 + progress * 0.5);

      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i += 1) {
        const angle = i * Math.PI / 4;
        const inner = radius * 1.15;
        const outer = radius * 1.5;

        ctx.beginPath();
        ctx.moveTo(this.x + Math.cos(angle) * inner, this.y + Math.sin(angle) * inner);
        ctx.lineTo(this.x + Math.cos(angle) * outer, this.y + Math.sin(angle) * outer);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  const drawRoundPlaceholder = (ctx, width, height, color) => {
    const radius = Math.min(width, height) * 0.18;

    ctx.fillStyle = color;
    ctx.beginPath();

    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-width / 2, -height / 2, width, height, radius);
    } else {
      ctx.rect(-width / 2, -height / 2, width, height);
    }

    ctx.fill();
  };

  const drawGiftPlaceholder = (ctx, width, height, color) => {
    drawRoundPlaceholder(ctx, width, height, color);

    ctx.fillStyle = CONFIG.fallback.ribbon;
    ctx.fillRect(-width * 0.08, -height / 2, width * 0.16, height);
    ctx.fillRect(-width / 2, -height * 0.3, width, height * 0.16);
  };

  const createAlphaMask = (image) => {
    if (!image || !image.naturalWidth || typeof document === 'undefined') {
      return null;
    }

    const width = Math.max(1, Math.round(image.naturalWidth / 8));
    const height = Math.max(1, Math.round(image.naturalHeight / 8));
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', {willReadFrequently: true});

    ctx.drawImage(image, 0, 0, width, height);

    const data = ctx.getImageData(0, 0, width, height).data;
    const alpha = new Uint8Array(width * height);

    for (let i = 0; i < alpha.length; i += 1) {
      alpha[i] = data[i * 4 + 3];
    }

    return {width, height, alpha};
  };

  return {FallingObject, Sleigh, Flyer, FloatText, Pop, randomMotion, createAlphaMask};
})();
