import { subjects, benefits, facts, timeline, faq, diplomacy, jokes } from './content.mjs';

const name = 'Марат Биккинин';
const practice = 'Частная образовательная практика';
const routes = [
  ['', 'Главная'],
  ['about/', 'Обо мне'],
  ['services/', 'Другие услуги'],
];
const arrow = '<span class="arrow" data-optical aria-hidden="true">→</span>';
const start = (className = '') => `<button class="button ${className}" type="button" data-learning><span data-optical>Начать обучение</span>${arrow}</button>`;
const picture = (file, alt, className, lazy = false) => '<img class="' + className + '" src="{{base}}assets/' + file + '" alt="' + alt + '"' + (lazy ? ' loading="lazy"' : '') + '>';
const price = ([, , amount, unit], multiline = false) =>
  `<span class="price" data-optical><span>${amount}</span>${multiline ? '<br class="price-break"> ' : ' '}<span>${unit}</span></span>`;

function header(page) {
  return `<header class="site-header"><div class="header-inner shell">
    <a class="brand" href="{{base}}">${picture('monogram-ivory.png', '', 'monogram')}<span class="brand-name"><span data-optical>${name}</span></span></a>
    <button type="button" class="menu-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="navigation"><span aria-hidden="true"></span></button>
    <nav class="navigation" id="navigation" aria-label="Основная навигация">
      ${routes.map(([path, title]) => `<a href="{{base}}${path}"${page === path ? ' aria-current="page"' : ''}><span data-optical>${title}</span></a>`).join('')}
    </nav>
  </div></header>`;
}

const footer = `<footer class="site-footer"><div class="shell"><span>${name}</span><span>${practice}</span></div></footer>`;
const taramName = 'Тарам «Жаворонок»';
const bureau = 'Независимое дипломатическое бюро';
const taramFooter = `<footer class="site-footer taram-footer"><span>${taramName}</span><span>${bureau}</span></footer>`;

function layout(page, title, body, dialogs = '') {
  const isTaram = page === 'services/';
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${isTaram ? '#44291C' : '#671F29'}">
<title>${title ? title + ' — ' : ''}${name}</title>
<link rel="icon" href="{{base}}assets/monogram-burgundy.png">
<link rel="stylesheet" href="{{base}}site/styles.css?v={{stylesVersion}}">
<script type="module" src="{{base}}site/main.mjs?v={{mainVersion}}"></script>
</head>
<body class="${isTaram ? 'is-taram' : page === '' ? 'is-home' : ''}">
${isTaram ? '' : header(page)}
${body}
${isTaram ? taramFooter : footer}
${dialogs}
</body>
</html>`;
}

const close = '<button class="close" type="button" aria-label="Закрыть" data-close><span data-optical aria-hidden="true">×</span></button>';
const learning = `<dialog class="modal learning" aria-labelledby="learning-title">
  ${close}
  <section data-step="choose">
    <h2 id="learning-title" tabindex="-1" autofocus>Начать обучение</h2>
    <form id="learning-form">
      <fieldset><legend>Выберите направление</legend>
        ${subjects.map((subject, index) => `<label class="option"><input type="radio" name="subject" value="${index}" required><span><strong>${subject[0]}</strong><small>${subject[1]}</small></span>${price(subject)}</label>`).join('')}
      </fieldset>
      <button class="button" type="submit"><span data-optical>Продолжить</span></button>
    </form>
  </section>
  <section data-step="review" hidden>
    <h2 tabindex="-1">Ваш выбор</h2>
    <p class="learning-choice"></p>
    <button class="button" type="button" data-confirm><span data-optical>Подтвердить намерение</span></button>
  </section>
  <section class="confirmation" data-step="done" hidden>
    ${picture('seal-ivory.png', '', 'confirmation-seal', true)}
    <h2 tabindex="-1">Намерение одобрено</h2>
    <p>Ваше стремление к знаниям получило официальное одобрение.</p>
    <p class="confirmation-joke"><span>Вопрос о начале занятий будет рассмотрен после</span> <span>возникновения соответствующего желания у преподавателя.</span></p>
    <p class="confirmation-signature">С уважением, Марат Биккинин</p>
    <button class="button exit-button" type="button" data-close><span data-optical>Покинуть с чувством выполненного долга</span></button>
  </section>
</dialog>`;

const taramDialog = `<dialog class="modal taram-modal" aria-labelledby="taram-dialog-title">
  ${close}
  ${picture('taram-lark-seal-web.png', '', 'taram-seal', true)}
  <section data-taram-step="choose">
    <h2 id="taram-dialog-title" tabindex="-1" autofocus>Дипломатическое поручение</h2>
    <form id="taram-form">
      <div class="taram-service-picker">
        <label for="taram-service">Выберите необходимую услугу</label>
        <div class="taram-select-field">
          <span class="taram-selected" aria-hidden="true">Выбрать услугу</span>
          <select id="taram-service" name="service" required>
            <option value="" disabled selected>Выбрать услугу</option>
            ${diplomacy.map(([title], index) => `<option value="${index}">${title}</option>`).join('')}
          </select>
        </div>
      </div>
      <p class="taram-fixed-service" hidden></p>
      <p class="taram-cost"><span>Стоимость поручения</span><output for="taram-service">—</output></p>
      <button class="button" type="submit" disabled><span data-optical>Подтвердить поручение</span></button>
    </form>
  </section>
  <section class="confirmation" data-taram-step="done" hidden>
    <h2 tabindex="-1">Поручение рассмотрено</h2>
    <p>Ваше стремление к мирному урегулированию заслуживает уважения.</p>
    <p class="confirmation-joke">Рекомендуем для начала урегулировать ситуацию самостоятельно.</p>
    <p class="confirmation-signature">С дипломатическим уважением,<br>${taramName}</p>
    <button class="button exit-button" type="button" data-close><span data-optical>Удалиться с достоинством</span></button>
  </section>
</dialog>`;

function taramList(start, end) {
  return `<ul class="taram-list">${diplomacy.slice(start, end).map(([title, cost], index) =>
    `<li><button type="button" data-taram="${start + index}">
      <span class="taram-service-name" data-optical>${title}</span>
      <span class="price" data-optical>${cost}</span>${arrow}
    </button></li>`).join('')}</ul>`;
}

const certificateDialog = `<dialog class="modal certificate-modal" aria-labelledby="certificate-title">
  ${close}
  <h2 id="certificate-title">Получение сертификата</h2>
  <form id="certificate-form">
    <label for="recipient">Введите ваше имя и фамилию</label>
    <input id="recipient" name="recipient" placeholder="Иван Иванов" maxlength="100" autocomplete="off" required>
    <button class="button" type="submit"><span data-optical>Получить сертификат</span></button>
  </form>
  <p class="certificate-status" role="status"></p>
  <section class="certificate-result" hidden>
    <h3 tabindex="-1">Ваш сертификат готов</h3>
    <canvas width="1000" height="707" role="img"></canvas>
    <div class="export-buttons">
      <button class="button button-outline" type="button" data-export="png"><span data-optical>Сохранить как фото</span></button>
      <button class="button button-outline" type="button" data-export="pdf"><span data-optical>Сохранить в PDF</span></button>
    </div>
  </section>
</dialog>`;

export const pages = {
  'index.html': layout('', '', `
<main>
  <section class="hero">
    <p class="eyebrow">${practice}</p>
    <div class="hero-heading">
      <h1 data-optical data-ink-inset="before">${name}</h1>
      <span class="hero-divider" aria-hidden="true"></span>
      <p class="motto" data-optical data-ink-inset="after">Искусство понимать сложное.</p>
    </div>
    <p class="hero-subjects">${subjects.map(([subject]) => subject).join(' · ')}</p>
    ${start('button-light')}
  </section>
  <section class="shell catalog" aria-labelledby="catalog-title">
    <h2 id="catalog-title">Направления обучения</h2>
    <ol>${subjects.map((subject, index) => `<li><span class="subject-number" data-optical aria-hidden="true">0${index + 1}</span><div class="subject-info"><h3 data-optical>${subject[0]}</h3><span class="subject-format" data-optical>${subject[1]}</span></div>${price(subject, index === 3)}</li>`).join('')}</ol>
  </section>
  <section class="shell promise">
    <h2 class="eyebrow">Личная гарантия</h2>
    <blockquote>Высокий балл будет.<br><em>Твёрдо и чётко.</em></blockquote>
    <p>${name}</p>
  </section>
  <section class="shell benefits">
    <h2 data-optical>Гарантии и преимущества</h2>
    <div class="benefits-grid">
      ${benefits.map(([heading, copy]) => `<article><h3>${heading}</h3><p>${copy}</p></article>`).join('')}
    </div>
  </section>
  <section class="shell certificate-section">
    <h2>Сертификат абсолютной уверенности</h2>
    <button type="button" class="button" data-certificate><span data-optical>Получить мой сертификат</span></button>
  </section>
  <section class="shell daily">
    <p class="eyebrow daily-label">Интеллектуальная рубрика</p>
    <h2 data-optical>Марат дня</h2>
    <div class="daily-divider" aria-hidden="true"></div>
    <div class="daily-stage" role="status" aria-atomic="true">
      <div class="daily-issue">
        <p class="eyebrow daily-number">Выпуск № 001</p>
        <h3 class="daily-title">${jokes[0][0]}</h3>
        <blockquote class="daily-joke">${jokes[0][1]}</blockquote>
      </div>
      ${jokes.map(([title, text], index) => `<div class="daily-reserve" aria-hidden="true"><p class="eyebrow daily-number">Выпуск № ${String(index + 1).padStart(3, '0')}</p><h3 class="daily-title">${title}</h3><p class="daily-joke">${text}</p></div>`).join('')}
    </div>
    <button class="button button-outline" type="button" data-next-issue hidden><span data-optical>Следующий выпуск</span>${arrow}</button>
  </section>
  <section class="shell faq">
    <h2 data-optical>Часто задаваемые вопросы</h2>
    ${faq.map(([question, answer]) => `<details><summary><span data-optical>${question}</span><span aria-hidden="true" class="faq-icon"><span data-optical>+</span><span data-optical>−</span></span></summary><p>${answer}</p></details>`).join('')}
  </section>
  <section class="shell taram-invitation" aria-labelledby="taram-invitation-title">
    ${picture('taram-lark-sunset-web.png', '', 'taram-invitation-mark')}
    <h2 id="taram-invitation-title" data-optical>${taramName}</h2>
    <a class="button button-outline" href="{{base}}services/"><span data-optical>Другие услуги</span></a>
  </section>
  <section class="shell about-invitation" aria-labelledby="about-invitation-title">
    <img class="about-invitation-mark" src="{{base}}assets/marat_about_book_approved.webp" alt="" width="82" height="78" loading="lazy">
    <h2 id="about-invitation-title" data-optical>Сведения о собственной персоне</h2>
    <a class="button button-outline" href="{{base}}about/"><span data-optical>Подробнее обо мне</span></a>
  </section>
</main>`, learning + certificateDialog),

  'about/index.html': layout('about/', 'Обо мне', `
<main class="shell about">
  <p class="eyebrow about-label">Обо мне</p>
  <div class="bio">
    <div class="bio-heading"><h1>${name}</h1><p class="motto">Человек наук. Человек принципов.</p></div>
    <div class="portrait">${picture('academic-portrait.jpg', 'Марат Биккинин у раскрытой книги в библиотеке', 'portrait-image')}</div>
    <div class="bio-text">
      <p>Химия, математика, физика и философия – четыре направления единой интеллектуальной деятельности.</p>
      <dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${start()}
    </div>
  </div>
  <section class="chronology">
    <h2>Краткая хронология</h2>
    <ol>${timeline.map(([year, event]) => `<li><time datetime="${year}">${year}</time><span>${event}</span></li>`).join('')}</ol>
  </section>
</main>`, learning),

  'services/index.html': layout('services/', taramName, `
<main>
  <section class="taram-hero">
    <div class="shell"><a class="taram-return" href="{{base}}"><span class="arrow" data-optical aria-hidden="true">←</span><span data-optical>Основной вид деятельности</span></a></div>
    <div class="taram-sign">
      ${picture('taram-lark-sunset-web.png', '', 'taram-mark')}
      <p class="eyebrow">Независимое<br>дипломатическое бюро</p>
      <h1>Тарам<br>«Жаворонок»</h1>
      <p class="taram-motto motto" data-optical>На связи преимущественно после захода солнца.</p>
      <button class="button button-light" type="button" data-taram><span data-optical>Запросить дипломатическое вмешательство</span></button>
    </div>
  </section>
  <section class="shell taram-prices" aria-labelledby="taram-prices-title">
    <h2 id="taram-prices-title">Дипломатические услуги</h2>
    ${taramList(0, 10)}
    <h3>Особые дипломатические поручения</h3>
    ${taramList(10, diplomacy.length)}
  </section>
</main>`, taramDialog),

  '404.html': layout(null, '404', `
<main class="shell error-page"><div>
  <div class="error-message">
    <h1 class="error-code" data-optical data-ink-inset="before">404</h1>
    <h2 data-optical>Существовала ли<br class="error-mobile-break"> эта страница?</h2>
    <p data-optical data-ink-inset="after">Вопрос остаётся открытым.<br>В рамках доступной нам реальности она не обнаружена.</p>
  </div>
  <a class="button" href="{{base}}"><span data-optical>Вернуться к познаваемому</span></a>
</div></main>`),
};

