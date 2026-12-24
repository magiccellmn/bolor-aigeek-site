// AI Geek Club page: seat ring, zuut grid, self-check, application form.
(function () {
  // Applications go to their own inbox, separate from the free-check lead form.
  var ENDPOINT = "https://hooks.zapier.com/hooks/catch/28727664/CO469AalpPN87myMA/";

  // ---- Seat ring: 10 seats, 2 leaders, 4 early, 4 base ----
  var seats = document.getElementById("seats");
  if (seats) {
    var NS = "http://www.w3.org/2000/svg";
    var kinds = ["lead", "lead", "early", "early", "early", "early", "base", "base", "base", "base"];
    kinds.forEach(function (kind, i) {
      var a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      var x = 160 + 118 * Math.cos(a), y = 160 + 118 * Math.sin(a);
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); c.setAttribute("r", 17);
      c.setAttribute("class", "seat " + kind);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", x.toFixed(1)); t.setAttribute("y", (y + 4).toFixed(1)); t.setAttribute("text-anchor", "middle");
      t.setAttribute("class", "seat-n" + (kind === "base" ? " on-dark" : kind === "lead" ? " on-vio" : ""));
      t.textContent = i + 1;
      seats.appendChild(c); seats.appendChild(t);
    });
  }

  // ---- Zuut: 10 groups of 10, the first one lit ----
  var zuut = document.getElementById("zuut");
  if (zuut) {
    for (var g = 0; g < 10; g++) {
      var grp = document.createElement("div");
      grp.className = "grp" + (g === 0 ? " on" : "");
      for (var d = 0; d < 10; d++) grp.appendChild(document.createElement("i"));
      zuut.appendChild(grp);
    }
  }

  // ---- Self-check ----
  var fit = document.getElementById("fit"), out = document.getElementById("fit-out");
  var answers = {};
  var FIX = {
    days: "1-р сарын 23, 24-нд хоёр өдрөө чөлөөлөх. Workshop-гүйгээр аравтад элсэх боломжгүй.",
    hours: "Долоо хоногт 2 орчим цаг гаргах. Цаг гаргахгүй бол улирал дүүргэж, цол авах боломжгүй.",
    brand: "Ажиллах нэг компани эсвэл брэнд сонгох. Ажил бүр бодит брэнд дээр хийгдэнэ.",
    rights: "Сайт, сувагт засвар хийх эрх авах, эсвэл засвар хийж чадах хүнтэйгээ тохирох.",
    task: "Долоо хоног бүр давтагддаг нэг ажлаа сонгож ирэх. Жишээ нь тайлан, пост, хэрэглэгчийн асуултын хариу."
  };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  function render() {
    var qs = [].slice.call(fit.querySelectorAll(".q"));
    var done = qs.every(function (q) { return q.dataset.k in answers; });
    out.textContent = "";
    if (!done) {
      var left = qs.filter(function (q) { return !(q.dataset.k in answers); }).length;
      out.appendChild(el("p", "fit-wait", "Үлдсэн асуулт: " + left + ". Бүгдэд хариулмагц дүгнэлт энд гарна."));
      return;
    }
    var no = qs.filter(function (q) { return answers[q.dataset.k] === "0"; }).map(function (q) { return q.dataset.k; });
    if (!no.length) {
      out.appendChild(el("p", "fit-head ok", "Таарч байна."));
      out.appendChild(el("p", "", "Та элсэх 5 нөхцөлийг бүгдийг хангаж байна. Дараагийн алхам нь өргөдөл, дараа нь 15 минутын ярилцлага."));
    } else {
      out.appendChild(el("p", "fit-head", "5-аас " + (5 - no.length) + " нь таарч байна."));
      out.appendChild(el("p", "", "Ярилцлагаас өмнө шийдэх зүйл:"));
      var ul = el("ul");
      no.forEach(function (k) { ul.appendChild(el("li", "", FIX[k])); });
      out.appendChild(ul);
    }
    var a = el("a", "btn", "Өргөдөл илгээх"); a.href = "#urgudul"; out.appendChild(a);
  }
  if (fit) {
    fit.addEventListener("click", function (e) {
      var b = e.target.closest(".yn button"); if (!b) return;
      var q = b.closest(".q");
      [].forEach.call(q.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      answers[q.dataset.k] = b.dataset.v;
      render();
    });
  }

  // ---- Application form ----
  var form = document.getElementById("club-form");
  if (!form) return;
  var status = form.querySelector(".form-status"), button = form.querySelector("button[type=submit]");
  function show(msg, isError) { status.textContent = msg; status.classList.toggle("is-error", !!isError); }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(form);
    function val(k) { return (data.get(k) || "").trim(); }
    if (!val("name")) { show("Нэрээ бичнэ үү.", true); form.elements.name.focus(); return; }
    if (!val("org")) { show("Компанийнхаа нэрийг бичнэ үү.", true); form.elements.org.focus(); return; }
    if (!val("phone") && !val("email")) { show("Утас эсвэл имэйлийн аль нэгийг бичнэ үү.", true); form.elements.phone.focus(); return; }
    var FAILED = "Илгээж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу, эсвэл bolor@aigeek.mn хаягаар бичнэ үү.";
    if (!ENDPOINT) { show(FAILED, true); return; }
    var keys = ["days", "hours", "brand", "rights", "task"];
    data.set("fit", keys.map(function (k) { return k + ":" + (k in answers ? (answers[k] === "1" ? "тийм" : "үгүй") : "-"); }).join(", "));
    data.set("page", location.pathname);
    data.set("form", "club");
    button.disabled = true;
    show("Илгээж байна...", false);
    // Form-encoded "simple" request: the endpoint sends no CORS headers, so the reply is opaque.
    fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) })
      .then(function () {
        form.reset();
        form.classList.add("is-sent");
        show("Өргөдлийг хүлээн авлаа. Баярлалаа, 15 минутын ярилцлагын цаг товлохоор тантай холбогдоно.", false);
      })
      .catch(function () { button.disabled = false; show(FAILED, true); });
  });
})();
