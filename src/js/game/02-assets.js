// Загрузка картинок игры. Ошибка загрузки не мешает игре: движок рисует заглушку
NYGame.Assets = (() => {
  const images = {
    gifts: [],
    candy: null,
    bag: null,
    sleigh: null,
    yaga: null,
  };

  const loadImage = (url) => new Promise((resolve) => {
    if (!url) {
      resolve(null);

      return;
    }

    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });

  const load = (manifest) => {
    const gifts = manifest.gifts || [];

    images.gifts = gifts.map(() => null);

    const jobs = gifts.map((url, index) => loadImage(url).then((image) => {
      images.gifts[index] = image;
    }));

    ['candy', 'bag', 'sleigh', 'yaga'].forEach((key) => {
      jobs.push(loadImage(manifest[key]).then((image) => {
        images[key] = image;
      }));
    });

    return Promise.all(jobs).then(() => images);
  };

  return {load, images};
})();
