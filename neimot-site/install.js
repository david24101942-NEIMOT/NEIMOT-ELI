/* TIAMO – הוספה למסך הבית. קובץ עצמאי: מוסיף manifest ואייקונים, רושם Service Worker,
   ובטלפון מציג פעם אחת הודעה "הוסיפו למסך הבית" (בכניסה, או כשמתחילים לנגן שיר). */
(function () {
  'use strict';
  var head = document.head;
  function link(rel, href, type) {
    if (head.querySelector('link[rel="' + rel + '"]')) return;
    var l = document.createElement('link'); l.rel = rel; l.href = href; if (type) l.type = type; head.appendChild(l);
  }
  link('manifest', '/manifest.webmanifest?v=2');
  link('apple-touch-icon', '/icons-neimot/neimot-apple-touch-icon.png');
  link('icon', '/icons-neimot/neimot-favicon-48.png', 'image/png');

  var KEY = 'tiamo_neimot_install';
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function set(v) { try { var o = get(); for (var k in v) o[k] = v[k]; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function mobile() { return window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; }
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null, shown = false, box = null;

  var css = document.createElement('style');
  css.textContent = '#tiamo-install{position:fixed;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:99999;display:flex;align-items:center;gap:12px;max-width:520px;margin:0 auto;padding:12px 14px;border-radius:18px;border:1.5px solid #d4af37;background:rgba(14,12,10,.97);box-shadow:0 10px 30px rgba(0,0,0,.55);color:#fff;font-family:system-ui,sans-serif;direction:rtl;animation:tiIn .35s ease-out}' +
    '@keyframes tiIn{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}' +
    '#tiamo-install img{width:48px;height:48px;flex:none}' +
    '#tiamo-install .t{flex:1;min-width:0;display:grid;gap:2px;font-size:.92rem;line-height:1.35}' +
    '#tiamo-install b{color:#f6dc95}' +
    '#tiamo-install .go{flex:none;padding:9px 16px;border-radius:999px;border:0;background:#d4af37;color:#111;font:inherit;font-weight:800;cursor:pointer}' +
    '#tiamo-install .x{flex:none;background:none;border:0;color:#fff;opacity:.7;font-size:1.1rem;cursor:pointer;padding:6px}';
  head.appendChild(css);

  function hide() { if (box) { box.remove(); box = null; } }
  function show() {
    if (shown || standalone() || !mobile()) return;
    var st = get();
    if (st.installed && !deferred) return;
    if (st.dismissed && Date.now() - st.dismissed < 14 * 864e5) return;
    if (!ios && !deferred) return;
    shown = true;
    box = document.createElement('div'); box.id = 'tiamo-install'; box.setAttribute('role', 'dialog');
    box.innerHTML = '<img src="/icons-neimot/neimot-icon-192.png" alt=""><div class="t"><b>הוסיפו את NEIMOT-ELI למסך הבית</b><span></span></div>';
    box.querySelector('span').textContent = ios ? 'לחצו על כפתור השיתוף ⬆️ בתחתית Safari, ואז "הוספה למסך הבית"' : 'כניסה מהירה לנעימות בלחיצה אחת';
    if (!ios) {
      var go = document.createElement('button'); go.className = 'go'; go.type = 'button'; go.textContent = 'הוספה';
      go.onclick = function () {
        if (!deferred) return;
        deferred.prompt();
        deferred.userChoice.then(function (r) { set(r.outcome === 'accepted' ? { installed: true } : { dismissed: Date.now() }); }).catch(function () {});
        deferred = null; hide();
      };
      box.appendChild(go);
    }
    var x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'לא עכשיו');
    x.onclick = function () { set({ dismissed: Date.now() }); hide(); };
    box.appendChild(x);
    document.body.appendChild(box);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; set({ installed: false, dismissed: 0 }); show(); });
  window.addEventListener('appinstalled', function () { set({ installed: true }); hide(); });
  window.addEventListener('load', function () { if (ios) setTimeout(show, 2500); });
  // הפעלה ראשונה של שיר: כל נגן אודיו בעמוד
  document.addEventListener('play', function () { setTimeout(show, 1500); }, true);

  // אייקון קטן "הוסף לדף הבית" ליד "מצב נהיגה" (רק בטלפון, ורק כשהאתר עוד לא נפתח כאפליקציה)
  function setupButton() {
    var b = document.getElementById('homeAddBtn');
    if (b && standalone()) { b.hidden = true; return; } // באפליקציה המותקנת אין צורך
    if (standalone()) return;
    if (!b) { // אם ה-HTML לא כולל את הלחצן - יוצרים אותו כאן, משמאל ל"מצב נהיגה"
      if (!mobile()) return;
      var drive = document.querySelector('.drive-btn');
      if (!drive) return;
      b = document.createElement('button'); b.id = 'homeAddBtn'; b.type = 'button'; b.title = 'הוסף לדף הבית';
      b.innerHTML = '<span style="font-size:18px">📲</span><span>הוסף לדף הבית</span>';
      b.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:2px;background:rgba(14,12,10,.85);color:#f6dc95;border:1.5px solid #d4af37;border-radius:14px;padding:6px 10px;font-size:11px;font-weight:bold;cursor:pointer;line-height:1.1;margin-inline-start:10px;vertical-align:middle';
      drive.insertAdjacentElement('afterend', b);
    }
    b.onclick = function () {
      if (deferred) {
        deferred.prompt();
        deferred.userChoice.then(function (r) { if (r.outcome === 'accepted') { set({ installed: true }); b.hidden = true; } }).catch(function () {});
        deferred = null;
        return;
      }
      shown = false; set({ dismissed: 0 });
      if (ios) { show(); return; }
      alert('בתפריט הדפדפן ⋮ (למעלה) בחרו "הוספה למסך הבית" או "התקנת אפליקציה"');
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupButton); else setupButton();
})();
