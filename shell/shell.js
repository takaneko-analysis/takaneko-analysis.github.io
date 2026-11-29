/*
 * アプリの入れ物（共通）
 * GASのウェブアプリなど、そのままではインストールできない画面を
 * 全画面のアプリとして開くための外枠です。
 *
 * - 開くURLは公開リポジトリに書かず、この端末の localStorage にだけ保存します
 * - 初回は画面でURLを貼り付けるか、 …/#url=<URL> のリンクを開くと保存されます
 * - アイコン長押しの「URLを設定し直す」(…/?reset) でやり直せます
 */
(function () {
  'use strict';
  var cfg = window.APP_SHELL || {};
  var KEY = 'appshell:' + (cfg.id || 'app') + ':url';
  var root = document.getElementById('shell');

  function store(k, v) {
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; }
    catch (e) { return false; }
  }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function isValidUrl(u) {
    try { var p = new URL(u); return p.protocol === 'https:'; } catch (e) { return false; }
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  // ---- URLの受け取り（#url=… / ?reset） ----
  var params = new URLSearchParams(location.search);
  if (params.has('reset')) store(KEY, null);
  var hash = location.hash.replace(/^#/, '');
  if (hash.indexOf('url=') === 0) {
    var fromHash = decodeURIComponent(hash.slice(4));
    if (isValidUrl(fromHash)) store(KEY, fromHash);
  }
  if (params.has('reset') || hash) history.replaceState(null, '', location.pathname);

  // ---- 画面 ----
  function showSetup(message) {
    root.innerHTML = '';
    var input = el('input', { type: 'url', placeholder: 'https://script.google.com/macros/s/…/exec', autocomplete: 'off', inputmode: 'url' });
    var err = el('p', { class: 'err', text: message || '' });
    root.appendChild(el('main', { class: 'setup' }, [
      el('img', { src: 'icons/icon-192.png', alt: '', class: 'logo' }),
      el('h1', { text: cfg.name || 'アプリ' }),
      el('p', { text: '最初の1回だけ、開く画面のURLを貼り付けてください。この端末の中にだけ保存されます。' }),
      input,
      err,
      el('button', {
        text: '保存して開く',
        onclick: function () {
          var u = input.value.trim();
          if (!isValidUrl(u)) { err.textContent = 'https:// で始まるURLを貼り付けてください'; return; }
          if (!store(KEY, u)) { err.textContent = 'この端末に保存できませんでした'; return; }
          showApp(u);
        }
      })
    ]));
  }

  function showApp(url) {
    root.innerHTML = '';
    var loading = el('div', { class: 'loading' }, [el('div', { class: 'spinner' }), el('p', { text: '読み込み中…' })]);
    var help = el('div', { class: 'help hidden' }, [
      el('p', { text: '画面が表示されない場合は、Googleへのログインが切れているか、URLが変わった可能性があります。' }),
      el('button', { text: 'Chromeで開いてログインする', onclick: function () { window.open(url, '_blank', 'noopener'); } }),
      el('button', { class: 'sub', text: '再読み込み', onclick: function () { location.reload(); } }),
      el('button', { class: 'sub', text: 'URLを設定し直す', onclick: function () { store(KEY, null); showSetup(); } })
    ]);
    var frame = el('iframe', {
      src: url,
      title: cfg.name || 'アプリ',
      allow: 'clipboard-read; clipboard-write; fullscreen',
      referrerpolicy: 'no-referrer'
    });
    frame.addEventListener('load', function () {
      clearTimeout(timer);
      loading.classList.add('hidden');
      help.classList.add('hidden');
    });
    var timer = setTimeout(function () {
      loading.classList.add('hidden');
      help.classList.remove('hidden');
    }, 20000);
    if (!navigator.onLine) {
      loading.classList.add('hidden');
      help.classList.remove('hidden');
      help.firstChild.textContent = 'オフラインです。電波のある場所で再読み込みしてください。';
    }
    root.appendChild(frame);
    root.appendChild(loading);
    root.appendChild(help);
  }

  var saved = load(KEY);
  if (saved && isValidUrl(saved)) showApp(saved); else showSetup();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
