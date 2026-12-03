/* HopSpeak: служебный файл для уведомлений. Данных не хранит.
   1) пуш-уведомления, когда приложение закрыто (их шлёт сервер Supabase);
   2) уведомление «Войс» с кнопками «Выкл. микрофон» и «Выйти»; клик передаётся открытому окну приложения. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = {}; }
  if (!d || !d.title) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    // приложение открыто и на виду: оно само покажет сообщение внутри себя
    for (var i = 0; i < list.length; i++) if (list[i].visibilityState === 'visible' && list[i].focused) return;
    return self.registration.showNotification(String(d.title).slice(0, 80), {
      body: String(d.body || '').slice(0, 200), tag: d.tag || 'hs-push', renotify: true,
      data: { open: null, push: d.open || null }
    });
  }));
});

self.addEventListener('notificationclick', function (e) {
  var n = e.notification, data = n.data || {}, act = e.action;
  if (data.voice) {
    // кнопки уведомления «Войс»: передаём команду открытому окну; без окна звонка уже нет
    if (act === 'leave') n.close();
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      list.forEach(function (c) { c.postMessage({ voice: act || 'open' }); });
      if (!act) { for (var i = 0; i < list.length; i++) if ('focus' in list[i]) return list[i].focus(); }
    }));
    return;
  }
  n.close();
  var open = data.open, push = data.push;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i]; if (open) c.postMessage({ open: open }); if (push) c.postMessage({ pushOpen: push });
      if ('focus' in c) return c.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow('./');
  }));
});
