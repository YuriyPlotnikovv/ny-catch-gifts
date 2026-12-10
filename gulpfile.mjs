import gulp from 'gulp';
import fs from 'fs';
import path from 'path';
import plumber from 'gulp-plumber';
import sourcemaps from 'gulp-sourcemaps';
import sass from 'gulp-dart-sass';
import postcss from 'gulp-postcss';
import autoprefixer from 'autoprefixer';
import csso from 'postcss-csso';
import rename from 'gulp-rename';
import terser from 'gulp-terser';
import imagemin from 'gulp-imagemin';
import imageminMozjpeg from 'imagemin-mozjpeg';
import imageminOptipng from 'imagemin-optipng';
import imageminSvgo from 'imagemin-svgo';
import webp from 'gulp-webp';
import svgstore from 'gulp-svgstore';
import cheerio from 'gulp-cheerio';
import {deleteAsync as del} from 'del';
import concat from 'gulp-concat';
import cleanCSS from 'gulp-clean-css';
import babel from 'gulp-babel';
import cached from 'gulp-cached';
import remember from 'gulp-remember';
import notify from 'gulp-notify';
import browserSync from 'browser-sync';

const sync = browserSync.create();

const errorHandler = notify.onError('Error: <%= error.message %>');

// Адрес локального PHP-сервера для browser-sync: аргумент --proxy= > DEV_PROXY > localhost:8080
const getDevProxy = () => {
  const arg = process.argv.slice(2).find((item) => item.startsWith('--proxy='));

  if (arg) {
    return arg.slice('--proxy='.length);
  }

  return process.env.DEV_PROXY || 'http://localhost:8080';
};

const paths = {
  styles: {
    src: 'src/css/style.scss',
    dest: 'public/css',
    watch: 'src/css/**/*.scss',
  },
  scripts: {
    src: ['src/js/game/*.js', 'src/js/modules/*.js'],
    dest: 'public/js',
    watch: ['src/js/game/*.js', 'src/js/modules/*.js'],
  },
  gameAssets: {
    vector: 'src/assets/img/**/*.svg',
    raster: 'src/assets/img/**/*.{png,jpg,jpeg}',
    watch: 'src/assets/img/**/*.{svg,png,jpg,jpeg,webp}',
  },
  sprite: {
    src: 'src/img/svg/*.svg',
    dest: 'public/img',
  },
  copy: {
    src: [
      'src/fonts/**/*.{woff,woff2}',
      'src/img/*.{png,jpg,jpeg,webp,ico,svg}',
      'src/js/vendor/*.js',
      'src/assets/*.{mp3,ogg,wav}',
    ],
    dest: 'public',
  },
  php: [
    'index.php',
    'site.webmanifest.php',
    'ajax/**/*.php',
    'core/**/*.php',
    'include/**/*.php',
    'lang/**/*.php',
  ],
  clean: 'public',
};

// Генерация style.scss со списком @use
const generateStyleFile = (done) => {
  const styleFilePath = './src/css/style.scss';
  const sections = [
    {dir: './src/css/global', prefix: './global'},
    {dir: './src/css/blocks', prefix: './blocks'},
    {dir: './src/css/pages', prefix: './pages'},
  ];

  const content = sections
    .map(({dir, prefix}) => {
      if (!fs.existsSync(dir)) {
        return '';
      }

      return fs.readdirSync(dir)
        .filter((file) => file.endsWith('.scss'))
        .sort()
        .map((file) => `@use "${prefix}/${path.basename(file, '.scss')}";`)
        .join(String.fromCharCode(10));
    })
    .filter(Boolean)
    .join(String.fromCharCode(10, 10));

  fs.writeFileSync(styleFilePath, content + String.fromCharCode(10));
  done();
};

// Стили
const styles = () => {
  const stream = gulp.src(paths.styles.src, {encoding: false})
    .pipe(plumber({errorHandler}))
    .pipe(sourcemaps.init())
    .pipe(sass.sync({outputStyle: 'compressed', charset: false}).on('error', sass.logError))
    .pipe(postcss([autoprefixer(), csso()]))
    .pipe(cleanCSS({level: 2}))
    .pipe(concat('style.min.css'))
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest(paths.styles.dest));

  return sync.active ? stream.pipe(sync.stream()) : stream;
};

// Скрипты
const scripts = () => {
  return gulp.src(paths.scripts.src, {encoding: false})
    .pipe(plumber({errorHandler}))
    .pipe(cached('scripts'))
    .pipe(sourcemaps.init())
    .pipe(babel({presets: ['@babel/preset-env']}))
    .pipe(terser())
    .pipe(remember('scripts'))
    .pipe(concat('script.min.js'))
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest(paths.scripts.dest));
};

// Игровые картинки: вектор (viewBox сохраняется — картинки рисуются на canvas)
const gameAssetsVector = () => {
  return gulp.src(paths.gameAssets.vector, {encoding: false})
    .pipe(imagemin([
      imageminSvgo({multipass: true, plugins: [{name: 'preset-default', params: {overrides: {removeViewBox: false}}}]}),
    ]))
    .pipe(gulp.dest('public/assets/img'));
};

// Игровые картинки: растр (webp + оригинал)
const gameAssetsRaster = () => {
  return gulp.src(paths.gameAssets.raster, {encoding: false})
    .pipe(imagemin([
      imageminMozjpeg({quality: 75, progressive: true}),
      imageminOptipng({optimizationLevel: 5}),
    ]))
    .pipe(webp({quality: 80}))
    .pipe(gulp.dest('public/assets/img'))
    .on('end', () => {
      gulp.src(['src/assets/img/**/*.webp'], {encoding: false})
        .pipe(gulp.dest('public/assets/img'));
    });
};

const gameAssets = gulp.parallel(gameAssetsVector, gameAssetsRaster);

// Спрайт: id и классы внутри иконок получают префикс имени файла.
const sprite = () => {
  return gulp.src(paths.sprite.src, {encoding: false})
    .pipe(plumber({errorHandler}))
    .pipe(cheerio({
      run: function ($, file) {
        const fileName = path.basename(file.relative, path.extname(file.relative));

        $('[id]').each(function () {
          $(this).attr('id', `${fileName}-${$(this).attr('id')}`);
        });

        $('[class]').each(function () {
          const className = $(this).attr('class');

          $(this).attr('class', className.split(' ').map((cls) => `${fileName}-${cls}`).join(' '));
        });

        $('*').each(function () {
          ['href', 'xlink:href', 'fill', 'stroke'].forEach((attribute) => {
            const value = $(this).attr(attribute);

            if (value && value.includes('#')) {
              $(this).attr(attribute, value.replace('#', `#${fileName}-`));
            }
          });
        });
      },
      parserOptions: {xmlMode: true},
    }))
    .pipe(svgstore({inlineSvg: true}))
    .pipe(rename('sprite.svg'))
    .pipe(gulp.dest(paths.sprite.dest));
};

// Копирование
const copy = (done) => {
  gulp.src(paths.copy.src, {base: 'src', encoding: false})
    .pipe(gulp.dest(paths.copy.dest));

  done();
};

// Очистка
const clean = () => {
  return del([paths.clean], {force: true});
};

// Сервер и слежение
const serve = (done) => {
  sync.init({
    proxy: getDevProxy(),
    port: 3000,
    open: false,
    notify: false,
    cors: true,
  });

  done();
};

const reload = (done) => {
  sync.reload();

  done();
};

const watchFiles = () => {
  gulp.watch(paths.styles.watch, styles);
  gulp.watch(paths.scripts.watch, gulp.series(scripts, reload))
    .on('unlink', (filePath) => {
      const absolutePath = typeof filePath === 'string' ? filePath : filePath.path;

      delete cached.caches.scripts[absolutePath];
      remember.forget('scripts', absolutePath);
    });
  gulp.watch(paths.gameAssets.watch, gulp.series(gameAssets, reload));
  gulp.watch(paths.sprite.src, gulp.series(sprite, reload));
  gulp.watch(paths.php, reload);
};

// Сборка
const build = gulp.series(
  clean,
  copy,
  gameAssets,
  generateStyleFile,
  gulp.parallel(styles, scripts, sprite),
);

const dev = gulp.series(build, serve, watchFiles);

export {
  generateStyleFile,
  styles,
  scripts,
  gameAssetsVector,
  gameAssetsRaster,
  gameAssets,
  sprite,
  copy,
  clean,
  build,
  serve,
  watchFiles,
  dev,
};

export default dev;
