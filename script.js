// Укажи здесь дату и время начала свадьбы (локальное время браузера).
// https://script.google.com/macros/s/AKfycbzNNkNrfG1K2Bm1HfnX588BGYaKRccuvAUHyRrzLNKt4LaT22VbXnuJ5xcF-30QYjQ/exec
const weddingDate = new Date("2027-02-06T15:00:00");

const countdownEls = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds")
};


// ---------- Countdown с эффектом «flip» ----------
let prevValues = { days: null, hours: null, minutes: null, seconds: null };

function updateCountdown() {
  const diff = weddingDate.getTime() - Date.now();
  if (diff <= 0) {
    document.getElementById("countdown").innerHTML =
      '<p class="countdown-finished">Сегодня наш особенный день!</p>';
    clearInterval(countdownTimer);
    return;
  }
  const values = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60)
  };
  Object.entries(values).forEach(([key, value]) => {
    const el = countdownEls[key];
    const text = String(value).padStart(2, "0");
    if (prevValues[key] !== null && prevValues[key] !== text) {
      el.classList.remove("flip");
      // force reflow, чтобы анимация повторилась
      void el.offsetWidth;
      el.classList.add("flip");
    }
    el.textContent = text;
    prevValues[key] = text;
  });
}
updateCountdown();
const countdownTimer = setInterval(updateCountdown, 1000);

// // Плавное появление секций при прокрутке.
// const observer = new IntersectionObserver((entries) => {
//   entries.forEach(entry => {
//     if (entry.isIntersecting) {
//       entry.target.classList.add("visible");
//       observer.unobserve(entry.target);
//     }
//   });
// }, { threshold: 0.2, delay: 300 });
// // document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
// document.querySelectorAll(".reveal, [data-stagger]").forEach(el => observer.observe(el));
(function initReveal() {
  const elements = document.querySelectorAll(".reveal, [data-stagger]");

  if (!elements.length) return;

  // Учитываем системную настройку пользователя
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    elements.forEach(el => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const element = entry.target;

      element.classList.add("visible");
      observer.unobserve(element);
    });
  }, {
    root: null,
    // rootMargin: "0px 0px -8% 0px",
    threshold: 0.22
  });

  elements.forEach(element => {
    // Если элемент находится внутри stagger-контейнера,
    // его появлением управляет родитель.
    if (
      element.classList.contains("reveal") &&
      element.closest("[data-stagger]")
    ) {
      return;
    }

    observer.observe(element);
  });
})();

// ---------- Лепестки в hero ----------
(function createPetals() {
  const container = document.querySelector(".petals");
  if (!container) return;
  const COUNT = 14;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < COUNT; i++) {
    const petal = document.createElement("i");
    const size = 6 + Math.random() * 8;
    const duration = 14 + Math.random() * 12;
    const delay = Math.random() * duration;
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.width = `${size}px`;
    petal.style.height = `${size}px`;
    petal.style.animationDuration = `${duration}s`;
    petal.style.animationDelay = `${-delay}s`;
    petal.style.opacity = `${0.25 + Math.random() * 0.4}`;
    frag.appendChild(petal);
  }
  container.appendChild(frag);
})();

// ---------- Легкий parallax для hero-контента при скролле ----------
// (function initParallax() {
//   const hero = document.querySelector(".hero-content");
//   if (!hero) return;
//   let ticking = false;
//   const onScroll = () => {
//     if (ticking) return;
//     ticking = true;
//     requestAnimationFrame(() => {
//       const y = window.scrollY;
//       if (y < window.innerHeight) {
//         hero.style.transform = `translateY(${y * 0.18}px)`;
//         hero.style.opacity = String(Math.max(0, 1 - y / (window.innerHeight * 0.9)));
//       }
//       ticking = false;
//     });
//   };
//   window.addEventListener("scroll", onScroll, { passive: true });
// })();
(function initParallax() {
  const hero = document.querySelector(".hero-content");
  const header = document.querySelector(".hero");

  if (!hero || !header) return;

  let ticking = false;
  let maxScroll = window.innerHeight;

  const updateParallax = () => {
    const y = Math.min(window.scrollY, maxScroll);

    const progress = y / maxScroll;
    const translateY = y * 0.18;
    const opacity = Math.max(0, 1 - progress / 0.9);

    hero.style.setProperty("--parallax-y", `${translateY}px`);
    hero.style.setProperty("--parallax-opacity", opacity);

    ticking = false;
  };

  const onScroll = () => {
    if (ticking) return;

    ticking = true;
    requestAnimationFrame(updateParallax);
  };

  const onResize = () => {
    maxScroll = window.innerHeight;
    onScroll();
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });

  updateParallax();
})();

// Отправка формы через скрытый iframe: не требует CORS и не уводит гостя с сайта.
// После подключения Apps Script iframe получит ответ, и мы покажем сообщение.
const form = document.getElementById("rsvpForm");
const frame = document.getElementById("submit-frame");
const status = document.getElementById("formStatus");
let waitingForResponse = false;

form.addEventListener("submit", (event) => {
  const endpoint = form.getAttribute("action");
  if (!endpoint || endpoint.includes("PASTE_YOUR_")) {
    event.preventDefault();
    status.textContent = "Сначала подключите Google Apps Script по инструкции в README.";
    return;
  }
  waitingForResponse = true;
  status.textContent = "Отправляем ваш ответ…";
   // Блокируем кнопку, чтобы избежать двойной отправки
  const btn = form.querySelector(".submit-button");
  btn.disabled = true;
  btn.style.opacity = "0.6";
  
  // Разблокируем через 10 секунд на случай сбоя
  setTimeout(() => { btn.disabled = false; btn.style.opacity = "1"; }, 10000);
});

// frame.addEventListener("load", () => {
//   if (!waitingForResponse) return;
//   waitingForResponse = false;
//   status.textContent = "Спасибо! Ваш ответ отправлен. Будем рады увидеться!";
//   form.reset();
//   // form.querySelectorAll("[data-stagger]").forEach(el => el.classList.remove("visible"));
// });

frame.addEventListener("load", () => {
  if (!waitingForResponse) return;
  waitingForResponse = false;
  
  const successBlock = document.getElementById("successBlock");
  const rsvpWrap = document.querySelector(".rsvp-wrap");
  
  // Hide the form with fade
  rsvpWrap.classList.add("form-hidden");
  
  // Show success block
  successBlock.classList.add("visible");
  // Small delay to trigger transition
  requestAnimationFrame(() => {
    successBlock.classList.add("show");
  });
  
  // Reset form
  form.reset();
  
  // Re-enable button in case
  const btn = form.querySelector(".submit-button");
  btn.disabled = false;
  btn.style.opacity = "1";
});

// Close button — return to form (optional, allows re-submission)
document.getElementById("successClose")?.addEventListener("click", () => {
  const successBlock = document.getElementById("successBlock");
  const rsvpWrap = document.querySelector(".rsvp-wrap");
  
  successBlock.classList.remove("show");
  setTimeout(() => {
    status.textContent = ''
    successBlock.classList.remove("visible");
    rsvpWrap.classList.remove("form-hidden");
    // Scroll to form smoothly
    rsvpWrap.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 500);
});


// ---------- Плавный скролл с учётом высоты nav ----------
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href");
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 20;
    window.scrollTo({ top, behavior: "smooth" });
  });
});