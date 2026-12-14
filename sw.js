/* 这周备菜 · service worker
   只缓存外壳（index.html / manifest / 图标）。
   菜谱数据（recs.json、seed-recipes.json）不缓存到 SW 里——
   那是一天一变的东西，交给 localStorage 缓存 + 页面里的 no-store 请求处理，
   免得 SW 把旧菜单当新的发出来。 */
var CACHE = 'week-v21';
var SHELL = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ if(k !== CACHE) return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var url = e.request.url;
  /* 菜谱数据一律走网络，失败了让页面自己用 localStorage 里的兜底 */
  if(url.indexOf('recs.json') >= 0 || url.indexOf('seed-recipes.json') >= 0) return;
  if(e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(function(res){
      if(res && res.status === 200 && res.type === 'basic'){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      }
      return res;
    }).catch(function(){
      /* 断网了才用缓存兜底 */
      return caches.match(e.request).then(function(hit){ return hit || caches.match('./index.html'); });
    })
  );
});
