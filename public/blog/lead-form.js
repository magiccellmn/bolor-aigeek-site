// Sends the free-check request form to the lead inbox (Google Sheet + email notification).
(function () {
  var ENDPOINT = "https://hooks.zapier.com/hooks/catch/28727664/Np8ndM6gjCLwkcZT/";
  var form = document.getElementById("lead-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var button = form.querySelector("button[type=submit]");

  function show(message, isError) {
    status.textContent = message;
    status.classList.toggle("is-error", !!isError);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(form);
    var phone = (data.get("phone") || "").trim();
    var email = (data.get("email") || "").trim();
    if (!(data.get("org") || "").trim()) {
      show("Байгууллагын нэрээ бичнэ үү.", true);
      form.elements.org.focus();
      return;
    }
    if (!phone && !email) {
      show("Утас эсвэл имэйлийн аль нэгийг бичнэ үү.", true);
      form.elements.phone.focus();
      return;
    }
    data.set("page", location.pathname);
    button.disabled = true;
    show("Илгээж байна...", false);
    // Form-encoded "simple" request: the endpoint sends no CORS headers, so the reply is opaque.
    fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) })
      .then(function () {
        form.reset();
        form.classList.add("is-sent");
        show("Хүсэлтийг хүлээн авлаа. Баярлалаа, би тантай удахгүй холбогдоно.", false);
      })
      .catch(function () {
        button.disabled = false;
        show("Илгээж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу, эсвэл bolor@aigeek.mn хаягаар бичнэ үү.", true);
      });
  });
})();
