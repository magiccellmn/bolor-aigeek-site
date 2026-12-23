// Sends the free-check request form to the lead inbox (Google Sheet + email notification).
(function () {
  var ENDPOINT = "https://hooks.zapier.com/hooks/catch/28727664/Np8ndM6gjCLwkcZT/";
  var form = document.getElementById("lead-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var button = form.querySelector("button[type=submit]");

  var TEXT = {
    mn: {
      org: "Байгууллагын нэрээ бичнэ үү.",
      contact: "Утас эсвэл имэйлийн аль нэгийг бичнэ үү.",
      sending: "Илгээж байна...",
      sent: "Хүсэлтийг хүлээн авлаа. Баярлалаа, би тантай удахгүй холбогдоно.",
      failed: "Илгээж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу, эсвэл bolor@aigeek.mn хаягаар бичнэ үү."
    },
    en: {
      org: "Please enter your organisation's name.",
      contact: "Please enter a phone number or an email.",
      sending: "Sending...",
      sent: "Request received. Thank you, I will be in touch soon.",
      failed: "Could not send. Please check your connection and try again, or write to bolor@aigeek.mn."
    }
  };
  // The home page switches language by setting <html lang>; the articles are Mongolian only.
  function t(key) {
    return (document.documentElement.lang === "en" ? TEXT.en : TEXT.mn)[key];
  }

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
      show(t("org"), true);
      form.elements.org.focus();
      return;
    }
    if (!phone && !email) {
      show(t("contact"), true);
      form.elements.phone.focus();
      return;
    }
    data.set("page", location.pathname);
    button.disabled = true;
    show(t("sending"), false);
    // Form-encoded "simple" request: the endpoint sends no CORS headers, so the reply is opaque.
    fetch(ENDPOINT, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) })
      .then(function () {
        form.reset();
        form.classList.add("is-sent");
        show(t("sent"), false);
      })
      .catch(function () {
        button.disabled = false;
        show(t("failed"), true);
      });
  });
})();
