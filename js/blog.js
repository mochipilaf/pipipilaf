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

  window.Blog = { markdownToHtml: markdownToHtml, renderPost: renderPost };
})();
