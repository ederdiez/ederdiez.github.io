const GITHUB_USER = "ederdiez";
const CONTACT_EMAIL = "ederdiezgomez@gmail.com";
// Descripción para los repos que no la tienen en GitHub
const REPO_DESC = {
  GEVS: "Simulación de sociedades artificiales con Python y pygame: cada agente tiene su propia red neuronal, aprende en vida y evoluciona con las generaciones.",
};

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ----- Aparición suave al hacer scroll (los hermanos entran escalonados) -----
document.querySelectorAll(".tab, .statement").forEach((el) => el.classList.add("reveal"));
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
  el.style.setProperty("--d", sibs.indexOf(el));
  // al terminar, suelta la clase para que el hover use sus propias transiciones
  el.addEventListener("transitionend", function done(e) {
    if (e.target !== el || e.propertyName !== "opacity") return;
    el.classList.remove("reveal", "in"); el.removeEventListener("transitionend", done);
  });
  io.observe(el);
});

// ----- Menú: resalta la sección en pantalla -----
const navLinks = [...document.querySelectorAll('.top nav a[href^="#"]')];
const spy = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle("on", a.hash === "#" + (e.target.dataset.nav || e.target.id)));
}), { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main > section[id]").forEach((s) => spy.observe(s));

// ----- Historia Mesías → Resurrection: el paso visible enciende su franja del embudo -----
const story = document.querySelector(".story");
if (story) {
  const steps = [...story.querySelectorAll(".st-step")];
  const bands = [...story.querySelectorAll(".st-band")];
  const num = story.querySelector(".st-num"), lt = story.querySelector(".st-lt"), cap = story.querySelector(".st-cap");
  let cur = 0, shown = +num.textContent, raf;
  const count = (to) => { // el peso baja contando
    cancelAnimationFrame(raf);
    if (reduce) { num.textContent = shown = to; return; }
    const from = shown, t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 700);
      num.textContent = shown = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const set = (n) => {
    if (n === cur) return;
    cur = n; story.dataset.step = n;
    bands.forEach((b, i) => { b.classList.toggle("done", i < n - 1); b.classList.toggle("on", i === n - 1); });
    steps.forEach((s, i) => s.classList.toggle("on", i === n - 1));
    const d = steps[n - 1].dataset;
    cap.textContent = d.cap; lt.hidden = !("lt" in d); count(+d.w);
  };
  const sio = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && set(steps.indexOf(e.target) + 1)),
    { rootMargin: "-60% 0px -35% 0px" }); // franja de activación: entre el 60 % y el 65 % de la pantalla
  steps.forEach((s) => sio.observe(s));
  set(1);
}

// ----- Cartel: el dron y el nombre siguen al ratón -----
const poster = document.querySelector(".poster");
if (poster && !reduce && matchMedia("(pointer: fine)").matches) {
  poster.addEventListener("pointermove", (e) => {
    const r = poster.getBoundingClientRect();
    poster.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    poster.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  poster.addEventListener("pointerleave", () => { poster.style.setProperty("--mx", 0); poster.style.setProperty("--my", 0); });
}

// ----- Año en el pie -----
document.querySelectorAll(".year-now").forEach((el) => (el.textContent = new Date().getFullYear()));

// ----- Enlaces a GitHub -----
if (GITHUB_USER) {
  document.querySelectorAll("[data-github]").forEach((a) => {
    a.href = "https://github.com/" + GITHUB_USER;
    a.textContent = "github.com/" + GITHUB_USER;
  });
}

// ----- Repos destacados (los 6 con más estrellas, sin forks) -----
const repoBox = document.getElementById("repos");
if (repoBox && GITHUB_USER) {
  fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`)
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((repos) => {
      const top = repos.filter((r) => !r.fork && r.name !== `${GITHUB_USER}.github.io`)
        .sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 6);
      if (!top.length) return;
      repoBox.replaceChildren(...top.map((r) => {
        const card = document.createElement("article");
        card.className = "card";
        card.innerHTML = `<h3><a></a></h3><p></p><ul class="tags"></ul><span class="src"></span>`;
        const a = card.querySelector("a");
        a.href = r.html_url; a.textContent = r.name;
        card.querySelector(".src").textContent = `github.com/${r.full_name} ↗`;
        card.querySelector("p").textContent = r.description || REPO_DESC[r.name] || "";
        card.querySelector(".tags").innerHTML =
          (r.language ? `<li class="tag"></li>` : "") + `<li class="tag">★ ${r.stargazers_count}</li>`;
        if (r.language) card.querySelector(".tag").textContent = r.language;
        return card;
      }));
    })
    .catch(() => {}); // si falla la API se queda la tarjeta de GEVS
}

// ----- Formulario de contacto: lo envía FormSubmit al correo (sin servidor propio) -----
const form = document.getElementById("contact-form");
if (form) {
  const msg = form.querySelector(".form-msg"), btn = form.querySelector("button");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    btn.disabled = true; msg.textContent = "Enviando…";
    const d = Object.fromEntries(new FormData(form));
    d._subject = "Contacto desde el portfolio — " + d.nombre;
    d._template = "table";
    try {
      const r = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d),
      });
      if (!r.ok || String((await r.json()).success) !== "true") throw 0;
      form.reset(); msg.textContent = "Enviado. Te responderé pronto.";
    } catch { msg.textContent = "No se pudo enviar. Escríbeme a " + CONTACT_EMAIL; }
    btn.disabled = false;
  });
}
