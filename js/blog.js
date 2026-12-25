// ブログ記事（Markdown）を HTML にして表示する共通の処理。
// note2026.html と editor.html の両方で使う。
// 必要なもの: marked（Markdown → HTML）、KaTeX と auto-render（数式）。
(function () {
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Markdown を HTML の文字列にする。
  // 数式 $...$ / $$...$$ は marked に崩されないよう、いったん置き換えてから戻す。
  function markdownToHtml(md) {
    var store = [];
    var keep = function (m) {
      store.push(m);
      return '@@MATH' + (store.length - 1) + '@@';
    };
    md = md.replace(/\$\$[\s\S]*?\$\$/g, keep);
    md = md.replace(/\$[^$\n]+?\$/g, keep);
    var html = marked.parse(md, { gfm: true, breaks: false });
    html = html.replace(/@@MATH(\d+)@@/g, function (_, i) {
      return escapeHtml(store[Number(i)]);
    });
    // 記事タイトルが h2 なので、本文の見出しは1段下げる（## → h3）
    html = html.replace(/<(\/?)h([1-5])(\s|>)/g, function (_, slash, n, rest) {
      return '<' + slash + 'h' + (Number(n) + 1) + rest;
    });
    return html;
  }

  // el の中に記事を描く。imageSrc(path) で画像の読み込み先を差し替えられる（エディタのプレビュー用）。
  function renderPost(md, el, imageSrc) {
    el.innerHTML = markdownToHtml(md);
    el.querySelectorAll('img').forEach(function (img) {
      var path = img.getAttribute('src') || '';
      if (imageSrc) img.src = imageSrc(path);
      img.loading = 'lazy';
      // キャプション: エディタで入れた説明は title に、古い記事は alt に入っている
      // （エディタは alt に画像の縦横比の数字を入れるので、数字だけの alt は使わない）
      var alt = img.getAttribute('title') || img.getAttribute('alt') || '';
      if (/^[0-9.]+$/.test(alt)) alt = '';
      img.removeAttribute('title');
      var fig = document.createElement('figure');
      img.parentNode.insertBefore(fig, img);
      fig.appendChild(img);
      if (alt) {
        var cap = document.createElement('figcaption');
        cap.textContent = alt;
        fig.appendChild(cap);
      }
      // <p> の中だけに図がある場合は、<p> を外す
      var p = fig.parentNode;
      if (p && p.tagName === 'P' && p.childNodes.length === 1) {
        p.parentNode.insertBefore(fig, p);
        p.remove();
      }
    });
    embedXPosts(el);
    if (window.renderMathInElement) {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }

  // X（Twitter）の投稿の URL だけの段落を、埋め込み（動画も再生できる）に変える。
  var X_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status(?:es)?\/(\d+)\S*$/;
  function embedXPosts(el) {
    var found = false;
    el.querySelectorAll('p').forEach(function (p) {
      var text = p.textContent.trim();
      var a = p.querySelector('a');
      var m = text.match(X_URL) || (a && p.children.length === 1 && text === a.textContent.trim() && (a.getAttribute('href') || '').match(X_URL));
      if (!m) return;
      var bq = document.createElement('blockquote');
      bq.className = 'twitter-tweet';
      bq.setAttribute('data-media-max-width', '560');
      bq.setAttribute('data-theme', 'dark');
      bq.setAttribute('data-lang', 'ja');
      var link = document.createElement('a');
      link.href = 'https://twitter.com/' + m[1] + '/status/' + m[2];
      link.textContent = 'X の投稿を見る';
      bq.appendChild(link);
      p.parentNode.replaceChild(bq, p);
      found = true;
    });
    if (!found) return;
    if (window.twttr && window.twttr.widgets) { window.twttr.widgets.load(el); return; }
    if (!document.getElementById('twitter-wjs')) {
      var s = document.createElement('script');
      s.id = 'twitter-wjs'; s.async = true; s.charset = 'utf-8';
      s.src = 'https://platform.twitter.com/widgets.js';
      document.head.appendChild(s);
    }
  }

  // 本文の章見出し（Markdown の ##、表示では h3）に id を付け、目次の要素を返す。
  function buildToc(el, prefix) {
    var hs = el.querySelectorAll('h3');
    if (!hs.length) return null;
    var box = document.createElement('nav');
    box.className = 'toc';
    var title = document.createElement('div');
    title.className = 'toc-title';
    title.textContent = '目次';
    box.appendChild(title);
    var ol = document.createElement('ol');
    hs.forEach(function (h, i) {
      var c = h.cloneNode(true);
      c.querySelectorAll('.katex-mathml').forEach(function (m) { m.remove(); });
      var text = c.textContent.trim();
      if (!text) return;
      h.id = prefix + '-' + (i + 1);
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = text;
      li.appendChild(a);
      ol.appendChild(li);
    });
    box.appendChild(ol);
    return box;
  }

  window.Blog = { markdownToHtml: markdownToHtml, renderPost: renderPost, buildToc: buildToc };
})();
