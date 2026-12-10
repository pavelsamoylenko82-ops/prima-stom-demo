(function () {
  "use strict";

  var S = window.SITE;
  if (!S) return;

  function get(path) {
    return path.split(".").reduce(function (obj, key) {
      return obj == null ? undefined : obj[key];
    }, S);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var starSvg = '<svg class="icon-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.3 6.9 19.1l1.1-5.7-4.3-4 5.8-.7z" fill="currentColor"/></svg>';

  function bindContent() {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var value = get(el.getAttribute("data-bind"));
      if (value != null && value !== "") el.textContent = value;
    });
    document.querySelectorAll("[data-href]").forEach(function (el) {
      var value = get(el.getAttribute("data-href"));
      if (value) el.setAttribute("href", value);
    });
    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function renderServices() {
    var host = document.getElementById("servicesList");
    if (!host) return;
    host.innerHTML = S.services.map(function (service) {
      return '<article class="service' + (service.wide ? " service--wide" : "") + '">' +
        "<h3>" + esc(service.title) + "</h3>" +
        "<p>" + esc(service.text) + "</p>" +
        "</article>";
    }).join("");
  }

  function renderReviews() {
    var host = document.getElementById("reviewsList");
    if (!host) return;
    host.innerHTML = S.reviews.map(function (review) {
      return '<article class="review' + (review.lead ? " review--lead" : "") + '">' +
        "<blockquote>«" + esc(review.text) + "»</blockquote>" +
        "<footer><cite>" + esc(review.name) + "</cite>" +
        '<span class="review-score">' + starSvg + "5,0" +
        ' <span class="review-date">' + esc(review.date) + "</span></span></footer>" +
        "</article>";
    }).join("");
  }

  function renderSchedule() {
    var host = document.getElementById("scheduleRows");
    if (!host) return;
    host.innerHTML = S.schedule.map(function (row) {
      var hours = row.hours === "выходной" ? '<span class="is-closed">выходной</span>' : esc(row.hours);
      var lunch = row.lunch ? '<span class="schedule-lunch">' + esc(row.lunch) + "</span>" : "";
      return "<tr><th scope=\"row\">" + esc(row.short) + "</th><td>" + hours + lunch + "</td></tr>";
    }).join("");
  }

  function renderChips() {
    var reasons = document.getElementById("reasonChips");
    var times = document.getElementById("timeChips");
    if (reasons) {
      reasons.innerHTML = S.booking.reasons.map(function (reason, i) {
        var id = "reason-" + i;
        return '<label><input type="radio" name="reason" id="' + id + '" value="' + esc(reason) + '">' +
          "<span>" + esc(reason) + "</span></label>";
      }).join("");
    }
    if (times) {
      times.innerHTML = S.booking.times.map(function (time, i) {
        var id = "time-" + i;
        return '<label><input type="radio" name="time" id="' + id + '" value="' + esc(time) + '">' +
          "<span>" + esc(time) + "</span></label>";
      }).join("");
    }
  }

  function initBooking() {
    var form = document.getElementById("bookingForm");
    var summary = document.getElementById("bookingSummary");
    var status = document.getElementById("bookingStatus");
    var viber = document.getElementById("viberBooking");
    if (!form || !summary || !viber) return;

    var state = { reason: null, time: null };

    function paint() {
      if (state.reason && state.time) {
        summary.textContent = state.reason + " · " + state.time + ". Нажмите «Записаться в Viber».";
      } else if (state.reason) {
        summary.textContent = "Причина: " + state.reason + ". Осталось выбрать время.";
      } else if (state.time) {
        summary.textContent = "Время: " + state.time + ". Осталось выбрать причину.";
      } else {
        summary.textContent = "Выберите причину и время.";
      }
    }

    form.addEventListener("change", function (event) {
      var input = event.target;
      if (!input || input.type !== "radio") return;
      if (input.name === "reason") state.reason = input.value;
      if (input.name === "time") state.time = input.value;
      if (status) status.textContent = "";
      paint();
    });

    form.addEventListener("reset", function () {
      state.reason = null;
      state.time = null;
      if (status) status.textContent = "";
      paint();
    });

    viber.addEventListener("click", function (event) {
      if (!state.reason || !state.time) {
        event.preventDefault();
        if (status) {
          status.textContent = "Сначала выберите причину визита и удобное время.";
        }
        var missing = state.reason ? document.querySelector('input[name="time"]') : document.querySelector('input[name="reason"]');
        if (missing) missing.focus({ preventScroll: false });
        return;
      }
      var message = "Здравствуйте! Хочу записаться в «Прима-Стом». Причина: " +
        state.reason + ". Удобное время: " + state.time + ".";
      if (status) {
        status.textContent = "Открываем Viber. Если чат не открылся, напишите: " + message;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(message).catch(function () {});
      }
    });

    paint();
  }

  function initMap() {
    var frame = document.getElementById("mapFrame");
    if (frame && S.links.mapEmbed) frame.setAttribute("src", S.links.mapEmbed);
  }

  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    items.forEach(function (el) { observer.observe(el); });
    window.setTimeout(function () {
      items.forEach(function (el) { el.classList.add("is-in"); });
    }, 2200);
  }

  function initSchema() {
    if (!document.getElementById("bookingForm")) return;
    var dayMap = {
      "Понедельник": "Monday", "Вторник": "Tuesday", "Среда": "Wednesday",
      "Четверг": "Thursday", "Пятница": "Friday", "Суббота": "Saturday", "Воскресенье": "Sunday"
    };
    var hours = S.schedule.filter(function (row) {
      return row.hours !== "выходной";
    }).map(function (row) {
      var parts = row.hours.split(" - ");
      return {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "https://schema.org/" + dayMap[row.day],
        opens: parts[0],
        closes: parts[1]
      };
    });
    var data = {
      "@context": "https://schema.org",
      "@type": "Dentist",
      name: S.brandFull,
      legalName: S.legalName,
      telephone: S.phones.primary.label,
      address: {
        "@type": "PostalAddress",
        streetAddress: S.address.short,
        addressLocality: S.city,
        postalCode: S.address.postal,
        addressCountry: "BY"
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: S.address.geo.lat,
        longitude: S.address.geo.lng
      },
      openingHoursSpecification: hours,
      sameAs: [S.links.instagram]
    };
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  bindContent();
  renderServices();
  renderReviews();
  renderSchedule();
  renderChips();
  initBooking();
  initMap();
  initReveal();
  initSchema();
})();
