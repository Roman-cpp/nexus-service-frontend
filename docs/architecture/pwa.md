# Progressive Web App (PWA)

Документ описывает, что такое PWA, из каких частей состоит и как этот подход внедрён (и как внедряется с нуля) во фронтенде на Vite + React.

Реализация в проекте: плагин [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) в [`vite.config.ts`](../../../vite.config.ts).

---

## 1. Что такое PWA

**Progressive Web App** — это обычное веб-приложение, которое за счёт набора браузерных API ведёт себя как нативное: устанавливается на устройство, запускается из своего окна без адресной строки, работает офлайн и может получать push-уведомления.

Это не фреймворк и не библиотека, а **набор требований к сборке и рантайму**. Приложение остаётся тем же SPA — добавляются три обязательных элемента:

| Элемент | Что делает | Где в проекте |
|---|---|---|
| **HTTPS** (или `localhost`) | Обязательное условие: без защищённого контекста Service Worker не регистрируется | инфраструктура/деплой |
| **Web App Manifest** | JSON с именем, иконками, цветами, режимом отображения. Даёт установку на устройство | генерируется из [`vite.config.ts:31-52`](../../../vite.config.ts#L31-L52) |
| **Service Worker** | Фоновый скрипт-прокси между приложением и сетью. Даёт кеширование и офлайн | генерируется Workbox из [`vite.config.ts:53-61`](../../../vite.config.ts#L53-L61) |

### Что даёт

- **Установка** — кнопка «Установить» в браузере, ярлык на десктопе/домашнем экране, запуск в отдельном окне (`display: "standalone"`).
- **Мгновенный старт** — оболочка приложения (JS/CSS/иконки) отдаётся из кеша, а не по сети.
- **Офлайн/плохая сеть** — приложение открывается даже без интернета (данные при этом, разумеется, будут недоступны).
- **Обновление без стора** — новая версия раскатывается обычным деплоем статики, никаких ревью App Store.

### Чего PWA **не** даёт

- Это не замена нативному приложению: нет доступа к системным API уровня ОС, ограничен фоновый режим.
- Кеш — только для статики и HTTP-ответов. **WebSocket не кешируется в принципе**, и это критично для торгового терминала (см. §6).
- iOS/Safari поддерживает PWA урезанно: нет beforeinstallprompt (установка только через «Поделиться → На экран Домой»), ограничен размер кеша, push-уведомления работают только для установленных приложений.

---

## 2. Web App Manifest

Манифест — это метаданные для браузера и ОС. Плагин генерирует `manifest.webmanifest` и сам вставляет `<link rel="manifest">` в `index.html`.

```typescript
manifest: {
  name: "Sleipnir",              // полное имя (экран установки)
  short_name: "Sleipnir",        // имя под ярлыком (обрезается до ~12 символов)
  description: "Sleipnir trading terminal",
  lang: "ru",
  start_url: "/",                // что открывается при запуске с ярлыка
  scope: "/",                    // границы приложения: вне scope откроется браузер
  display: "standalone",         // окно без адресной строки
  orientation: "any",
  background_color: "#000000",   // фон сплеш-скрина при запуске
  theme_color: "#000000",        // цвет системной панели
  icons: [...],
}
```

### Иконки

Минимально необходимый набор лежит в [`public/img/`](../../../public/img):

| Файл | Размер | Назначение |
|---|---|---|
| `pwa-192x192.png` | 192×192 | базовая иконка |
| `pwa-512x512.png` | 512×512 | иконка высокого разрешения, сплеш-скрин |
| `maskable-512x512.png` | 512×512 | `purpose: "maskable"` — Android обрезает её под форму системы, поэтому логотип должен быть внутри «безопасной зоны» (центральные ~80%) |
| `apple-touch-icon.png` | 180×180 | iOS, подключается через `<link rel="apple-touch-icon">` |

`includeAssets` в конфиге ([`vite.config.ts:30`](../../../vite.config.ts#L30)) добавляет файлы из `public/`, на которые нет ссылок в бандле, в прекеш — иначе Workbox их не увидит.

### Метатеги для iOS

Safari не читает манифест полностью, поэтому дублируем в [`index.html`](../../../index.html):

```html
<meta name="theme-color" content="#000000" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Sleipnir" />
<link rel="apple-touch-icon" href="img/apple-touch-icon.png" />
```

---

## 3. Service Worker

Service Worker — скрипт, который браузер запускает в отдельном потоке, вне страницы. Он перехватывает **все** сетевые запросы из своей области видимости (`scope`) и решает: отдать из кеша, сходить в сеть или скомбинировать.

### Жизненный цикл

```
install → (waiting) → activate → fetch/message ... → redundant
```

1. **install** — SW скачивает и складывает в кеш прекеш-манифест (список всех файлов сборки с хешами).
2. **waiting** — если на странице уже работает старый SW, новый ждёт. Это главный источник эффекта «задеплоили, а у пользователя старая версия».
3. **activate** — новый SW становится активным, чистит устаревшие кеши.
4. **fetch** — перехват запросов.

`vite-plugin-pwa` полностью закрывает эту механику: `registerType: "autoUpdate"` подставляет `skipWaiting()` + `clientsClaim()`, чтобы новая версия активировалась без ожидания.

### Стратегии кеширования (Workbox)

| Стратегия | Поведение | Для чего |
|---|---|---|
| `precache` | Файлы кладутся в кеш на этапе `install`, отдаются всегда из кеша | оболочка приложения: JS/CSS/шрифты/иконки |
| `CacheFirst` | Есть в кеше — отдаём, нет — идём в сеть | иммутабельные ассеты с хешем в имени, шрифты |
| `NetworkFirst` | Сначала сеть, при ошибке — кеш | HTML, редко меняющиеся API-ответы |
| `StaleWhileRevalidate` | Мгновенно отдаём кеш и параллельно обновляем его из сети | справочники, аватарки, списки символов |
| `NetworkOnly` | Всегда сеть, кеш не используется | всё, что связано с деньгами и реалтаймом |

**Precaching** оболочки приложения — это архитектурный паттерн **App Shell**: статический каркас (разметка, стили, скрипты) кешируется навсегда, а данные всегда тянутся по сети.

---

## 4. Конфигурация в проекте

```typescript
// vite.config.ts
VitePWA({
  registerType: "autoUpdate",     // SW сам обновляется при выходе новой сборки
  injectRegister: "auto",         // регистрация SW вставляется в бандл — main.tsx править не нужно
  devOptions: { enabled: true },  // SW работает и в vite dev
  includeAssets: ["img/apple-touch-icon.png", "img/logo-light.png"],
  manifest: { /* см. §2 */ },
  workbox: {
    maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
    globIgnores: ["**/packages/**", "**/charting_library/**"],
    navigateFallback: "/index.html",
    navigateFallbackDenylist: [/^\/api/, /^\/ws/],
  },
})
```

Разбор нетривиальных опций:

- **`maximumFileSizeToCacheInBytes: 6 MB`** — по умолчанию Workbox отказывается прекешировать файлы больше 2 МБ. Vendor-чанки проекта (`react-vendor`, `radix-vendor` и др., см. [`vite.config.ts:77-106`](../../../vite.config.ts#L77-L106)) в этот лимит не укладываются.
- **`globIgnores`** — TradingView Charting Library лежит в `packages/` и копируется в сборку через `viteStaticCopy`. Она весит десятки мегабайт, поэтому в прекеш её не тащим — грузится по сети при открытии графика.
- **`navigateFallback: "/index.html"`** — SPA-фолбэк: любой навигационный запрос (`/desk`, `/settings`) отдаёт `index.html`, дальше маршрут разбирает React Router.
- **`navigateFallbackDenylist`** — исключения из фолбэка. Без него SW перехватил бы запросы к backend и вернул HTML вместо данных. Регулярки покрывают проксируемые в dev пути `/api` и `/ws` ([`vite.config.ts:110-161`](../../../vite.config.ts#L110-L161)).

---

## 5. Стратегия обновления: `autoUpdate` vs `prompt`

| Режим | Поведение | Когда выбирать |
|---|---|---|
| `autoUpdate` (сейчас) | SW скачивает новую сборку и активирует её сам; страница перезагружается | контент-приложения, редкие деплои |
| `prompt` | SW ждёт, приложение показывает тост «Доступна новая версия» с кнопкой | приложения, где перезагрузка посреди работы недопустима |

Для торгового терминала `autoUpdate` — это компромисс: пользователь может потерять несохранённое состояние формы ордера в момент, когда SW решит перезагрузить страницу. Если это станет проблемой, переход на `prompt` выглядит так:

**1.** Включить типы виртуального модуля в [`tsconfig.app.json`](../../../tsconfig.app.json):

```jsonc
"types": ["vite/client", "vite-plugin-pwa/client"]
```

**2.** Поменять режим в `vite.config.ts`:

```typescript
VitePWA({ registerType: "prompt", /* ... */ })
```

**3.** Добавить компонент в слой `app` (инициализация приложения — см. [`layers/app-layer.md`](../layers/app-layer.md)):

```tsx
// src/app/pwa/ReloadPrompt.tsx
import { useRegisterSW } from "virtual:pwa-register/react";

export const ReloadPrompt = () => {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 rounded-md border bg-background p-4">
      <p>Доступна новая версия</p>
      <button type="button" onClick={() => updateServiceWorker(true)}>
        Обновить
      </button>
    </div>
  );
};
```

**4.** Подключить `<ReloadPrompt />` в `App.tsx` рядом с провайдерами.

---

## 6. Что нельзя кешировать в торговом терминале

Ключевое ограничение: **устаревшие данные в трейдинге хуже, чем отсутствие данных**. Показанная из кеша цена или позиция — это прямой риск неверного решения пользователя.

Правила для этого проекта:

- **`/ws` (WebSocket)** — Service Worker вообще не перехватывает WS-соединения, но апгрейд-запрос не должен попасть под `navigateFallback`. Уже закрыто через `navigateFallbackDenylist`.
- **`/api` — только `NetworkOnly`.** Балансы, позиции, ордера, котировки не кешируются ни при каких условиях. Сейчас runtime caching для `/api` не настроен вовсе — это правильное состояние по умолчанию, менять его без явной необходимости не нужно.
- **Справочники** (список бирж, символов, статичные конфиги) — единственный кандидат на `StaleWhileRevalidate`, если понадобится ускорить холодный старт. Кешировать через `workbox.runtimeCaching` с явным `urlPattern` на конкретный эндпоинт, а не на весь `/api`.

Пример точечного runtime-кеша, если он потребуется:

```typescript
workbox: {
  runtimeCaching: [
    {
      urlPattern: /^https?:\/\/[^/]+\/api\/v1\/symbols/,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "symbols-cache",
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
      },
    },
  ],
}
```

Отдельно: **офлайн-режим для терминала бессмысленен в части данных**. PWA здесь решает задачи установки на устройство и быстрого старта, а не работы без сети. Если понадобится офлайн-экран — это отдельная страница-заглушка через `navigateFallback` на кастомный `offline.html`.

---

## 7. Внедрение с нуля: чеклист

Шаги для проекта на Vite, где PWA ещё нет.

**1. Установить плагин**

```bash
npm i -D vite-plugin-pwa
```

**2. Подготовить иконки** — положить в `public/img/`: `pwa-192x192.png`, `pwa-512x512.png`, `maskable-512x512.png` (логотип в центральных 80%), `apple-touch-icon.png` (180×180).

**3. Подключить плагин** в `vite.config.ts` — минимальный рабочий конфиг:

```typescript
import { VitePWA } from "vite-plugin-pwa";

plugins: [
  react(),
  VitePWA({
    registerType: "autoUpdate",
    injectRegister: "auto",
    manifest: {
      name: "App",
      short_name: "App",
      start_url: "/",
      display: "standalone",
      background_color: "#000000",
      theme_color: "#000000",
      icons: [
        { src: "img/pwa-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "img/pwa-512x512.png", sizes: "512x512", type: "image/png" },
        { src: "img/maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    workbox: {
      navigateFallback: "/index.html",
      navigateFallbackDenylist: [/^\/api/, /^\/ws/],
    },
  }),
]
```

**4. Добавить метатеги** в `index.html` (см. §2).

**5. Настроить сервер** — раздача по HTTPS; заголовок `Cache-Control: no-cache` для `sw.js`, `index.html` и `manifest.webmanifest`, иначе HTTP-кеш будет отдавать старый SW и обновления не дойдут. Хешированные ассеты из `assets/` — наоборот, `immutable, max-age=31536000`.

**6. Проверить** — `npm run build && npm run preview`, затем DevTools → Lighthouse → категория PWA.

---

## 8. Отладка

| Инструмент | Что смотреть |
|---|---|
| DevTools → Application → Manifest | распарсился ли манифест, все ли иконки найдены, есть ли ошибки установки |
| DevTools → Application → Service Workers | статус (`activated` / `waiting`), кнопки `Update`, `Unregister`, чекбоксы `Update on reload` и `Bypass for network` |
| DevTools → Application → Cache Storage | содержимое прекеша (`workbox-precache-v2-*`) и runtime-кешей |
| DevTools → Network → фильтр по SW | какие ответы пришли `(from ServiceWorker)` |
| Lighthouse | аудит установочных критериев |

### Частые проблемы

- **«Правки не применяются в dev»** — `devOptions: { enabled: true }` ([`vite.config.ts:29`](../../../vite.config.ts#L29)) держит SW активным в режиме разработки, и он отдаёт старый бандл. Лечится включением `Update on reload` в DevTools или разовым `Unregister`. Опция включена ради проверки кнопки «Установить» в dev — это осознанный размен.
- **Кнопка «Установить» не появляется** — проверить: HTTPS, `display: "standalone"`, обе иконки 192 и 512, SW успешно зарегистрирован. Chrome дополнительно требует, чтобы приложение не было уже установлено. В Safari кнопки нет в принципе.
- **API-запрос вернул HTML** — запрос попал под `navigateFallback`; добавить путь в `navigateFallbackDenylist`.
- **Сборка падает с `Failed to precache`** — файл превысил `maximumFileSizeToCacheInBytes`; либо поднять лимит, либо исключить через `globIgnores`.
- **Пользователи сидят на старой версии** — на сервере закешировался `sw.js`; проверить заголовки (см. §7, шаг 5).

---

## Ссылки

- [vite-plugin-pwa — документация](https://vite-pwa-org.netlify.app/)
- [Workbox — стратегии кеширования](https://developer.chrome.com/docs/workbox/caching-strategies-overview)
- [MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
- [web.dev — Web App Manifest](https://web.dev/articles/add-manifest)
