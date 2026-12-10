// Настройки игры: все скорости — доли высоты экрана в секунду
window.NYGame = window.NYGame || {};

NYGame.CONFIG = {
  lives: {
    base: 5,
    max: 8,
  },
  gift: {
    spawnInterval: 1.2,
    minSpawnInterval: 0.35,
    intervalDecay: 0.95,
    sizeFactor: 0.085,
    minSize: 36,
    maxSize: 110,
    sizeJitter: [0.7, 1.3],
  },
  motion: {
    speedJitter: [0.85, 1.15],
    swayChance: 0.4,
    swayAmp: [6, 14],
    swayFreq: [0.3, 0.5],
    rockAmp: [0.08, 0.18],
    rotationChance: 0.3,
    rotationSpeed: [0.35, 0.9],
  },
  fall: {
    baseSpeed: 0.27,
    maxSpeed: 0.6,
    speedGrowth: 1.04,
    levelStep: 10,
  },
  candy: {
    interval: [8, 15],
    sizeFactor: 0.075,
    minSize: 40,
    maxSize: 72,
    sizeJitter: [0.9, 1.1],
    maxOnScreen: 1,
  },
  bag: {
    interval: [20, 35],
    sizeFactor: 0.12,
    minSize: 56,
    maxSize: 120,
    sizeJitter: [0.9, 1.1],
    score: [5, 10],
    maxOnScreen: 1,
  },
  yaga: {
    firstDelay: [12, 18],
    interval: [14, 24],
    duration: [4.5, 6],
    sizeFactor: 0.16,
    minSize: 72,
    maxSize: 200,
    yRange: [0.2, 0.55],
    swayAmp: [10, 18],
    swayFreq: [0.5, 0.8],
    steal: [1, 10],
    maxOnScreen: 1,
  },
  burst: {
    period: 60,
    duration: 10,
    speedMultiplier: 1.8,
    maxSpeed: 0.8,
    bannerDuration: 2000,
  },
  intro: {
    duration: 2.6,
    dropEvery: 0.25,
    firstDropAt: 0.5,
    yFactor: 0.22,
    sleighFactor: 0.25,
    giftScale: 1.2,
    giftScatter: 0.25,
    fallSpeed: 0.45,
    readyDuration: 1.2,
  },
  hit: {
    padding: 0.25,
    minTarget: 60,
    touchPad: 12,
  },
  loop: {
    maxDt: 0.05,
  },
  fallback: {
    gifts: ['#e53935', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#00897b'],
    ribbon: '#f6c945',
    candy: '#e53935',
    candyText: '#8ee38a',
    bag: '#2e7d32',
    sleigh: '#d42426',
    yaga: '#6d4c41',
    pop: '#f6c945',
    yagaPop: '#ff8a80',
    text: '#ffffff',
    yagaText: '#ff8a80',
  },
  audio: {
    volume: 0.3,
  },
  storage: {
    mutedKey: 'ny-muted',
    nameKey: 'ny-name',
    gameKey: 'ny-game', // sessionStorage: снимок игры на время перезагрузки страницы
  },
};

NYGame.utils = {
  rand(min, max) {
    return min + Math.random() * (max - min);
  },

  randInt(min, max) {
    return Math.floor(min + Math.random() * (max - min + 1));
  },

  pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  },

  clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  },

  easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  },

  formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);

    return `${minutes}:${String(total % 60).padStart(2, '0')}`;
  },

  getPluralForm(number, forms) {
    if (number % 100 >= 11 && number % 100 <= 19) {
      return forms[2];
    }

    switch (number % 10) {
      case 1:
        return forms[0];
      case 2:
      case 3:
      case 4:
        return forms[1];
      default:
        return forms[2];
    }
  },
};
