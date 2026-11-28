import { diplomacy, jokeCollectionVersion, jokes, subjects } from './content.mjs';
import { initOpticalAlignment } from './optical.mjs';

function initMenu() {
  const toggle = document.querySelector('.menu-toggle');
  if (!toggle) return;
  const nav = document.querySelector('.navigation');
  const background = document.querySelectorAll('main, .site-footer');
  function setOpen(open, focusLink = false) {
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    background.forEach(element => { element.inert = open; });
    if (open && focusLink) nav.querySelector('[aria-current], a').focus();
  }
  toggle.addEventListener('click', event => {
    const focusLink = event.detail === 0 && !event.pointerType;
    setOpen(toggle.getAttribute('aria-expanded') !== 'true', focusLink);
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(max-width: 740px)').addEventListener('change', () => setOpen(false));
}

function initLearning(dialog) {
  const form = dialog.querySelector('#learning-form');
  const panels = Array.from(dialog.querySelectorAll('[data-step]'));
  function show(step) {
    for (const panel of panels) panel.hidden = panel.dataset.step !== step;
    const active = panels.find(panel => !panel.hidden);
    const heading = active.querySelector('h2');
    heading.id = 'learning-title';
    for (const panel of panels.filter(panel => panel.hidden)) panel.querySelector('h2').removeAttribute('id');
    if (dialog.open) heading.focus();
  }

  document.querySelector('[data-learning]').addEventListener('click', () => {
    form.reset();
    show('choose');
    dialog.showModal();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const [subject, lesson, amount, unit] = subjects[Number(new FormData(form).get('subject'))];
    dialog.querySelector('.learning-choice').textContent = [subject, lesson, amount + ' ' + unit].join('\n');
    show('review');
  });
  dialog.querySelector('[data-confirm]').addEventListener('click', () => show('done'));
}

function initTaram(dialog) {
  const form = dialog.querySelector('form');
  const select = form.querySelector('select');
  const picker = form.querySelector('.taram-service-picker');
  const fixedService = form.querySelector('.taram-fixed-service');
  const selected = form.querySelector('.taram-selected');
  const output = form.querySelector('output');
  const approve = form.querySelector('button[type="submit"]');
  const choose = dialog.querySelector('[data-taram-step="choose"]');
  const done = dialog.querySelector('[data-taram-step="done"]');
  const chooseTitle = choose.querySelector('h2');
  const doneTitle = done.querySelector('h2');
  function show(confirmed) {
    choose.hidden = confirmed;
    done.hidden = !confirmed;
    (confirmed ? chooseTitle : doneTitle).removeAttribute('id');
    (confirmed ? doneTitle : chooseTitle).id = 'taram-dialog-title';
  }
  function updateCost() {
    selected.textContent = select.selectedOptions[0].textContent;
    output.value = select.value === '' ? '—' : diplomacy[Number(select.value)][1];
    approve.disabled = select.value === '';
  }
  document.querySelectorAll('[data-taram]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      select.value = trigger.dataset.taram;
      const fixed = select.value !== '';
      picker.hidden = fixed;
      select.disabled = fixed;
      fixedService.hidden = !fixed;
      fixedService.textContent = fixed ? diplomacy[Number(select.value)][0] : '';
      updateCost();
      show(false);
      dialog.showModal();
    });
  });
  select.addEventListener('change', updateCost);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (approve.disabled) return;
    show(true);
    dialog.scrollTop = 0;
    doneTitle.focus();
  });
}

function initFaq() {
  document.querySelectorAll('.faq details').forEach(details => {
    const summary = details.querySelector('summary');
    const update = () => summary.setAttribute('aria-expanded', String(details.open));
    details.addEventListener('toggle', update);
    update();
  });
}

function initDaily() {
  const key = 'marat-daily-issue';
  const shown = document.querySelector('.daily-issue');
  const issueNumber = document.querySelector('.daily-number');
  const issueTitle = document.querySelector('.daily-title');
  const comic = document.querySelector('.daily-joke');
  const nextButton = document.querySelector('[data-next-issue]');
  const indices = jokes.map((_, index) => index);
  let state;
  let animation;
  let storageAvailable = true;

  function readProgress() {
    try {
      const progress = JSON.parse(localStorage.getItem(key));
      if (progress?.version === jokeCollectionVersion &&
        Array.isArray(progress.order) && progress.order.length === jokes.length &&
        new Set(progress.order).size === jokes.length &&
        progress.order.every(index => Number.isInteger(index) && index >= 0 && index < jokes.length) &&
        Number.isInteger(progress.position) && progress.position >= 0 && progress.position < jokes.length) {
        return progress;
      }
    } catch {
      // Keep the in-page sequence if browser storage is blocked or unreadable.
    }
  }

  function shuffle(order) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  function advance(animate = false) {
    if (storageAvailable) state = readProgress() ?? state;
    if (!state) {
      state = { version: jokeCollectionVersion, order: [0, ...shuffle(indices.slice(1))], position: 0 };
    } else if (state.position + 1 < jokes.length) {
      state.position++;
    } else {
      const last = state.order[state.position];
      const order = shuffle([...indices]);
      if (order[0] === last) {
        const swap = 1 + Math.floor(Math.random() * (order.length - 1));
        [order[0], order[swap]] = [order[swap], order[0]];
      }
      state = { version: jokeCollectionVersion, order, position: 0 };
    }
    if (storageAvailable) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        storageAvailable = false;
      }
    }
    const index = state.order[state.position];
    const [title, text] = jokes[index];
    issueNumber.textContent = 'Выпуск № ' + String(index + 1).padStart(3, '0');
    issueTitle.textContent = title;
    comic.textContent = text;
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation?.cancel();
      animation = shown.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 175 });
    }
  }

  advance();
  nextButton.hidden = false;
  nextButton.addEventListener('click', () => advance(true));
}

function initCertificate(dialog) {
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('#recipient');
  const result = dialog.querySelector('.certificate-result');
  const canvas = result.querySelector('canvas');
  const status = dialog.querySelector('.certificate-status');
  let recipient = '';
  let revision = 0;
  let busy = false;
  const getCertificateTools = () => import('./certificate.mjs');
  const errorText = 'Не удалось подготовить сертификат. Попробуйте ещё раз.';

  document.querySelector('[data-certificate]').addEventListener('click', () => {
    dialog.showModal();
    input.focus();
  });
  input.addEventListener('input', () => input.setCustomValidity(''));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const value = input.value.trim().replace(/\s+/gu, ' ');
    if (!value) {
      input.setCustomValidity('Введите ваше имя и фамилию');
      input.reportValidity();
      return;
    }
    const attempt = ++revision;
    status.textContent = '';
    try {
      const { drawCertificate } = await getCertificateTools();
      const next = document.createElement('canvas');
      next.width = canvas.width;
      next.height = canvas.height;
      await drawCertificate(next, value);
      if (attempt !== revision || !dialog.open) return;
      canvas.getContext('2d').drawImage(next, 0, 0);
      canvas.setAttribute('aria-label', 'Сертификат абсолютной уверенности. ' + value);
      recipient = value;
      result.hidden = false;
      result.querySelector('h3').focus();
    } catch {
      if (attempt === revision && dialog.open) status.textContent = errorText;
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    revision++;
    form.reset();
    input.setCustomValidity('');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    canvas.removeAttribute('aria-label');
    recipient = '';
    result.hidden = true;
    status.textContent = '';
  });
  result.addEventListener('click', async event => {
    const button = event.target.closest('[data-export]');
    if (!button || !recipient || busy) return;
    busy = true;
    const value = recipient;
    const attempt = revision;
    status.textContent = '';
    try {
      const { exportCertificate } = await getCertificateTools();
      await exportCertificate(value, button.dataset.export, () => attempt === revision && dialog.open);
    } catch {
      if (attempt === revision && dialog.open) status.textContent = 'Не удалось сохранить файл. Попробуйте ещё раз.';
    } finally {
      busy = false;
    }
  });
}

initMenu();
initOpticalAlignment();
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => dialog.close());
  });
});
const learning = document.querySelector('.learning');
if (learning) initLearning(learning);
const taram = document.querySelector('.taram-modal');
if (taram) initTaram(taram);
const certificate = document.querySelector('.certificate-modal');
if (certificate) {
  initDaily();
  initFaq();
  initCertificate(certificate);
}

