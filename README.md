# MaratBikkinin.ru

Дружеский пародийный сайт Марата Биккинина с самостоятельной страницей Тарам «Жаворонок». HTML собирается заранее. Шуточные поручения и запись завершаются в браузере. Сертификат формируется локально. Имя существует в открытом диалоге до его закрытия и попадает в скачанный файл.

## Локальный запуск

Откройте терминал в папке с этим README. Требуется Node.js 24 или новее.

```powershell
npm.cmd ci
$env:PORT = '4183'
npm.cmd start
```

Откройте [локальный сайт](http://127.0.0.1:4183/). Ctrl+C останавливает сервер. В macOS и Linux выполните `npm ci`, затем `PORT=4183 npm start`. Команда `npm run build` собирает готовые файлы в `dist/`. Прямые адреса страниц — `/`, `/about/` и `/services/`. Неизвестный адрес возвращает `404.html` со статусом HTTP 404.

Тексты, предметы, услуги Тарама, FAQ и анекдоты хранятся в `site/content.mjs`. «Марат дня» начинается с «Рабочего графика». Обновление главной и кнопка «Следующий выпуск» продвигают одну случайную последовательность из 18 анекдотов. Прогресс сохраняется в браузере. При замене коллекции увеличьте `jokeCollectionVersion`.

Утверждённые QR-файлы находятся в `assets/site-qr.png` и `assets/site-qr.svg`. Для повторного прогона проверок оставьте локальный сервер запущенным и выполните в другом терминале следующие команды. Скриншоты и файлы примера сохраняются в `screenshots/`.

```powershell
$env:CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:QA_URL = 'http://127.0.0.1:4183/'
npm.cmd run check
```

## Публикация после согласования

1. Подтвердите разрешение Марата на публикацию портрета и биографии и согласие затронутых людей на шутку о семейном положении.
2. Создайте отдельный репозиторий GitHub `maratbikkinin` с веткой `main`. Перед первым публичным push проверьте список файлов и историю Git. Загружайте код только после отдельного разрешения на публикацию. В репозиторий входят код, веб-ресурсы, QR и инструкции. `.gitignore` исключает рабочие макеты, ТЗ, черновик, исходный PNG портрета, скриншоты, сборку, зависимости и типовые файлы с секретами.
3. В **Settings → Pages → Build and deployment** выберите **GitHub Actions**. Workflow `.github/workflows/pages.yml` собирает `dist/` и выкладывает его при push в `main`. Для первого прогона после настройки доступна вкладка **Actions → GitHub Pages → Run workflow**. [Документация GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Подтвердите владение доменом в настройках GitHub, добавив предложенную TXT-запись в DNS. Затем в настройках Pages добавьте **Custom domain** `maratbikkinin.ru`. Файл `dist/CNAME` содержит целевой домен. При публикации через Actions GitHub берёт домен из настроек Pages. [Подтверждение владения доменом](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-your-github-pages) [Подключение домена на GitHub](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
5. В Рег.ру откройте DNS-зону домена, если она обслуживается на DNS-серверах Рег.ру. Если зона у другого провайдера, внесите записи у него. Добавьте четыре A-записи для `@` с адресами `185.199.108.153`, `185.199.109.153`, `185.199.110.153` и `185.199.111.153`. Замените конфликтующие веб-записи для корня. Для `www` добавьте CNAME на `<владелец-репозитория>.github.io.` и уберите конфликтующие A/AAAA у `www`. Сохраните записи почты и проверки владения. [Инструкция Рег.ру](https://help.reg.ru/support/dns-servery-i-nastroyka-zony/nastroyka-resursnykh-zapisey-dns/nastroyka-resursnykh-zapisey-v-lichnom-kabinete)
6. Дождитесь подтверждения DNS в GitHub Pages, включите **Enforce HTTPS** и перезапустите workflow при необходимости, чтобы сборка использовала актуальный путь. Проверьте главную, прямой вход на `/about/` и `/services/`, HTTP 404 на вложенном несуществующем адресе и открытие домена с обоих QR-файлов. [Проверка DNS и HTTPS](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

Визитка остаётся в утверждённых референсах. Полиграфические оригиналы с проверенным QR готовятся после проверки сайта на домене.
