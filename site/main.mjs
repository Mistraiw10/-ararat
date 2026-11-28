import { dailyIssue, diplomacy, subjects } from './content.mjs';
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
  const close = dialog.querySelector('.close');
  function show(step) {
    for (const panel of panels) panel.hidden = panel.dataset.step !== step;
    const active = panels.find(panel => !panel.hidden);
    const heading = active.querySelector('h2');
    heading.id = 'learning-title';
    for (const panel of panels.filter(panel => panel.hidden)) panel.querySelector('h2').removeAttribute('id');
    if (dialog.open) (step === 'choose' ? form.querySelector(':checked') || close : heading).focus();
  }

  document.querySelector('[data-learning]').addEventListener('click', () => {
    form.reset();
    show('choose');
    dialog.showModal();
    close.focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const [subject, lesson, amount, unit] = subjects[Number(new FormData(form).get('subject'))];
    dialog.querySelector('.learning-choice').textContent = [subject, lesson, amount + ' ' + unit].join('\n');
    show('review');
  });
  dialog.querySelector('[data-back]').addEventListener('click', () => show('choose'));
  dialog.querySelector('[data-confirm]').addEventListener('click', () => show('done'));
}

function initTaram(dialog) {
  const form = dialog.querySelector('form');
  const select = form.querySelector('select');
  const selected = form.querySelector('.taram-selected');
  const output = form.querySelector('output');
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
  }
  document.querySelectorAll('[data-taram]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      select.value = trigger.dataset.taram;
      updateCost();
      show(false);
      dialog.showModal();
      select.focus();
    });
  });
  select.addEventListener('change', updateCost);
  form.addEventListener('submit', event => {
    event.preventDefault();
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
  const issueNumber = document.querySelector('.daily-number');
  const comic = document.querySelector('.daily-joke');
  function update() {
    const issue = dailyIssue();
    issueNumber.textContent = 'Выпуск № ' + issue.number;
    comic.textContent = issue.joke;
  }
  function schedule() {
    update();
    const moscowOffset = 3 * 60 * 60 * 1000;
    setTimeout(schedule, 86400000 - (Date.now() + moscowOffset) % 86400000);
  }
  schedule();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) update();
  });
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
  const preview = document.querySelector('.certificate-preview');
  const observer = new IntersectionObserver(async entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    try {
      const { drawCertificate } = await getCertificateTools();
      await drawCertificate(preview, 'Имя получателя');
    } catch {
      preview.hidden = true;
    }
  }, { rootMargin: '300px' });
  observer.observe(preview);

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

