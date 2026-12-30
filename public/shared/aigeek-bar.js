/* AI Geek shared strip and footer links.
   One source for every aigeek.mn address: edit SITES below, nowhere else.
   Load on any page with:
     <script src="https://bolor.aigeek.mn/shared/aigeek-bar.js" defer></script>
   An entry with live:false is not shown, so a page never links to an address
   that does not open yet. Add ?aigeek-preview=1 to a URL to see all entries. */
(function () {
  'use strict';

  var SITES = [
    { id: 'home', host: 'aigeek.mn',       url: 'https://aigeek.mn/',       mn: 'AI Geek', en: 'AI Geek', live: false },
    { id: 'club', host: 'club.aigeek.mn',  url: 'https://bolor.aigeek.mn/club/', mn: 'Клуб', en: 'Club',    live: true  }, // change url to https://club.aigeek.mn/ once that address is connected
    { id: 'news', host: 'news.aigeek.mn',  url: 'https://news.aigeek.mn/',  mn: 'Мэдээ',   en: 'News',    live: true  },
    { id: 'bolor', host: 'bolor.aigeek.mn', url: 'https://bolor.aigeek.mn/', mn: 'Болор',  en: 'Bolor',   live: true  }
  ];

  if (document.getElementById('aigeek-bar')) return;

  var preview = /[?&]aigeek-preview=1(&|$)/.test(location.search);
  var script = document.currentScript;
  var current = (script && script.getAttribute('data-site')) || '';
  if (!current) {
    for (var i = 0; i < SITES.length; i++) {
      if (location.hostname === SITES[i].host) current = SITES[i].id;
    }
  }
  var shown = SITES.filter(function (s) { return s.live || preview || s.id === current; });
  if (shown.length < 2) return;

  var css =
    '#aigeek-bar,#aigeek-foot{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;letter-spacing:.06em;line-height:1;box-sizing:border-box}' +
    '#aigeek-bar *,#aigeek-foot *{box-sizing:border-box}' +
    '#aigeek-bar{position:relative;z-index:50;background:#0B0C0E;border-bottom:1px solid #2A2D33;color:#A9AFBA}' +
    '#aigeek-bar .agb-in{max-width:1000px;margin:0 auto;padding:0 24px;min-height:36px;display:flex;align-items:center;justify-content:space-between;gap:16px}' +
    '#aigeek-bar .agb-mark{color:#F5F7FB;text-decoration:none;font-weight:700;white-space:nowrap}' +
    '#aigeek-bar .agb-mark i{font-style:normal;color:#C6F432;margin-right:6px}' +
    '#aigeek-bar nav,#aigeek-foot nav{display:flex;gap:4px;flex-wrap:wrap}' +
    '#aigeek-bar a.agb-l,#aigeek-foot a.agb-l{color:#A9AFBA;text-decoration:none;padding:11px 9px;border-radius:4px;white-space:nowrap}' +
    '#aigeek-bar a.agb-l:hover,#aigeek-foot a.agb-l:hover{color:#F5F7FB}' +
    '#aigeek-bar a.agb-l:focus-visible,#aigeek-foot a.agb-l:focus-visible,#aigeek-bar .agb-mark:focus-visible{outline:2px solid #C6F432;outline-offset:-2px}' +
    '#aigeek-bar a.agb-l[aria-current],#aigeek-foot a.agb-l[aria-current]{color:#C6F432}' +
    '#aigeek-foot{background:#0B0C0E;border-top:1px solid #2A2D33;color:#A9AFBA}' +
    '#aigeek-foot .agb-in{max-width:1000px;margin:0 auto;padding:14px 24px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}' +
    '#aigeek-foot .agb-note{white-space:nowrap}' +
    '@media (max-width:520px){#aigeek-bar .agb-in,#aigeek-foot .agb-in{padding-left:16px;padding-right:16px}#aigeek-bar a.agb-l{padding:11px 6px}}' +
    '@media print{#aigeek-bar,#aigeek-foot{display:none}}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'mn'; }

  function links(parent) {
    var nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'AI Geek');
    shown.forEach(function (s) {
      if (parent === 'bar' && s.id === 'home') return;
      var a = document.createElement('a');
      a.className = 'agb-l';
      a.href = s.url;
      a.setAttribute('data-mn', s.mn);
      a.setAttribute('data-en', s.en);
      if (s.id === current) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    return nav;
  }

  var home = SITES[0];
  var homeShown = shown.indexOf(home) !== -1;

  var bar = document.createElement('div');
  bar.id = 'aigeek-bar';
  var barIn = document.createElement('div');
  barIn.className = 'agb-in';
  var mark = document.createElement(homeShown ? 'a' : 'span');
  mark.className = 'agb-mark';
  if (homeShown) mark.href = home.url;
  mark.innerHTML = '<i>&gt;_</i>AI GEEK';
  barIn.appendChild(mark);
  barIn.appendChild(links('bar'));
  bar.appendChild(barIn);

  var foot = document.createElement('div');
  foot.id = 'aigeek-foot';
  var footIn = document.createElement('div');
  footIn.className = 'agb-in';
  var note = document.createElement('span');
  note.className = 'agb-note';
  note.setAttribute('data-mn', 'AI Geek-ийн хаягууд');
  note.setAttribute('data-en', 'AI Geek sites');
  footIn.appendChild(note);
  footIn.appendChild(links('foot'));
  foot.appendChild(footIn);

  function label() {
    var l = lang();
    [bar, foot].forEach(function (root) {
      root.querySelectorAll('[data-mn]').forEach(function (el) {
        el.textContent = el.getAttribute('data-' + l);
      });
    });
  }

  function mount() {
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.appendChild(foot);
    label();
    new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
