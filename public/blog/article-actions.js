// Share buttons, "share this sentence" and private feedback for article pages. No tracking.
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

  // Private feedback: a rating and an optional comment go to the author only, never shown on the site.
  var FEEDBACK_ENDPOINT = "https://hooks.zapier.com/hooks/catch/28727664/huE0D5mtTKWnNV4W/";
  var ratedKey = "aigeek-rated:" + location.pathname;

  function sendFeedback(fields) {
    var data = new URLSearchParams();
    data.set("article", title);
    data.set("page", location.pathname);
    Object.keys(fields).forEach(function (key) { data.set(key, fields[key]); });
    // Form-encoded "simple" request: the endpoint sends no CORS headers, so the reply is opaque.
    return fetch(FEEDBACK_ENDPOINT, { method: "POST", mode: "no-cors", body: data });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  var box = el("section", "feedback");
  box.setAttribute("aria-label", "Нийтлэлийн үнэлгээ");
  box.appendChild(el("h2", "feedback-title", "Энэ нийтлэл танд хэрэгтэй байсан уу?"));
  var rateRow = el("div", "feedback-rate");
  var rating = "";
  var status = el("p", "feedback-status");
  status.setAttribute("role", "status");

  var form = el("form", "feedback-form");
  form.hidden = true;
  form.noValidate = true;
  form.innerHTML =
    '<label for="fb-comment">Сэтгэгдэл, асуулт (заавал биш)</label>' +
    '<textarea id="fb-comment" name="comment" maxlength="2000" rows="3"></textarea>' +
    '<div class="feedback-two">' +
    '<div><label for="fb-name">Нэр (заавал биш)</label><input id="fb-name" name="name" type="text" maxlength="120" autocomplete="name"></div>' +
    '<div><label for="fb-contact">Утас эсвэл имэйл (хариу авах бол)</label><input id="fb-contact" name="contact" type="text" maxlength="200"></div>' +
    "</div>" +
    '<div class="feedback-hp" aria-hidden="true"><label for="fb-fax">Fax</label><input id="fb-fax" name="company_fax" type="text" tabindex="-1" autocomplete="off"></div>' +
    '<button type="submit" class="share-btn feedback-send">Сэтгэгдэл илгээх</button>';

  function rateButton(value, label) {
    var button = el("button", "share-btn feedback-btn", label);
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", function () {
      if (rating === value) return;
      rating = value;
      Array.prototype.forEach.call(rateRow.children, function (other) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      form.hidden = false;
      status.textContent = value === "up"
        ? "Баярлалаа. Юу нь хэрэг болсныг бичвэл дараагийн нийтлэлд тусална."
        : "Баярлалаа. Юу дутсаныг бичвэл засаж сайжруулна.";
      var already = "";
      try { already = sessionStorage.getItem(ratedKey) || ""; } catch (e) {}
      if (already === value) return;
      try { sessionStorage.setItem(ratedKey, value); } catch (e) {}
      sendFeedback({ rating: value }).catch(function () {});
    });
    return button;
  }
  rateRow.appendChild(rateButton("up", "👍 Тийм"));
  rateRow.appendChild(rateButton("down", "👎 Үгүй"));

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var comment = form.elements.comment.value.trim();
    if (!comment) {
      status.textContent = "Сэтгэгдлээ бичээд илгээнэ үү.";
      form.elements.comment.focus();
      return;
    }
    var send = form.querySelector(".feedback-send");
    send.disabled = true;
    status.textContent = "Илгээж байна...";
    sendFeedback({
      rating: rating,
      comment: comment,
      name: form.elements.name.value,
      contact: form.elements.contact.value,
      company_fax: form.elements.company_fax.value
    }).then(function () {
      form.hidden = true;
      status.textContent = "Сэтгэгдэл илгээгдлээ. Баярлалаа.";
    }).catch(function () {
      send.disabled = false;
      status.textContent = "Илгээж чадсангүй. Дахин оролдоно уу.";
    });
  });

  box.appendChild(rateRow);
  box.appendChild(status);
  box.appendChild(form);
  box.appendChild(el("p", "feedback-note", "Таны хариу зөвхөн зохиогчид очно, сайтад нийтлэгдэхгүй."));
  article.appendChild(box);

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
