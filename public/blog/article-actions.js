// Share buttons and "share this sentence" for article pages. No tracking, nothing is stored.
(function () {
  var article = document.querySelector("main article");
  if (!article) return;
  var canonical = document.querySelector('link[rel="canonical"]');
  var url = canonical ? canonical.href : location.href.split("#")[0];
  var h1 = article.querySelector("h1");
  var title = h1 ? h1.textContent.trim() : document.title;

  function copy(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
      return;
    }
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(area);
  }

  function flash(button, text) {
    var old = button.textContent;
    button.textContent = text;
    setTimeout(function () { button.textContent = old; }, 1600);
  }

  function link(label, href) {
    var a = document.createElement("a");
    a.className = "share-btn";
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = label;
    return a;
  }

  function buildBar() {
    var bar = document.createElement("div");
    bar.className = "share-bar";
    var label = document.createElement("span");
    label.className = "share-label";
    label.textContent = "Хуваалцах:";
    bar.appendChild(label);
    if (navigator.share) {
      var native = document.createElement("button");
      native.type = "button";
      native.className = "share-btn";
      native.textContent = "Илгээх";
      native.addEventListener("click", function () {
        navigator.share({ title: title, url: url }).catch(function () {});
      });
      bar.appendChild(native);
    }
    bar.appendChild(link("Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url)));
    bar.appendChild(link("LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)));
    var copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "share-btn";
    copyBtn.textContent = "Холбоос хуулах";
    copyBtn.addEventListener("click", function () {
      copy(url, function () { flash(copyBtn, "Хуулсан"); });
    });
    bar.appendChild(copyBtn);
    return bar;
  }

  var meta = article.querySelector(".meta");
  if (meta) meta.insertAdjacentElement("afterend", buildBar());
  var bottom = buildBar();
  bottom.classList.add("share-bar-end");
  var hint = document.createElement("p");
  hint.className = "share-hint";
  hint.textContent = "Таалагдсан өгүүлбэрээ сонгоод (тэмдэглээд) ишлэл болгон хуваалцаж болно.";
  article.appendChild(hint);
  article.appendChild(bottom);

  // Share a selected sentence as a quote.
  var pop = document.createElement("button");
  pop.type = "button";
  pop.className = "quote-pop";
  pop.textContent = "Энэ өгүүлбэрийг хуваалцах";
  pop.hidden = true;
  document.body.appendChild(pop);
  var quote = "";

  function selectedQuote() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return "";
    var range = sel.getRangeAt(0);
    if (!article.contains(range.commonAncestorContainer)) return "";
    var text = sel.toString().replace(/\s+/g, " ").trim();
    if (text.length < 12) return "";
    return text.length > 280 ? text.slice(0, 277) + "..." : text;
  }

  function update() {
    var text = selectedQuote();
    if (!text) { pop.hidden = true; return; }
    quote = text;
    var rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    pop.hidden = false;
    var top = rect.bottom + window.scrollY + 10;
    var left = rect.left + window.scrollX + rect.width / 2 - pop.offsetWidth / 2;
    left = Math.max(8 + window.scrollX, Math.min(left, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8));
    pop.style.top = top + "px";
    pop.style.left = left + "px";
  }

  document.addEventListener("selectionchange", function () {
    clearTimeout(update.timer);
    update.timer = setTimeout(update, 250);
  });

  pop.addEventListener("mousedown", function (event) { event.preventDefault(); });
  pop.addEventListener("click", function () {
    var text = "«" + quote + "»";
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () {});
    } else {
      copy(text + " — " + title + " " + url, function () { flash(pop, "Ишлэл, холбоосыг хууллаа"); });
    }
  });
})();
