const $ = (selector) => document.querySelector(selector);
const authScreen = $("#authScreen");
const appShell = $("#appShell");
const pageContent = $("#pageContent");
const toast = $("#toast");

let supabaseClient = null;
let currentUser = null;
let appData = emptyData();
let authMode = "login";
let activePage = "home";
let toastTimer;

function emptyData() {
  return {
    profileName: "",
    ramadan: { owed: 0, completed: 0 },
    journal: [],
    vision: [],
    letters: [],
    goals: [],
    habits: [],
    moods: [],
    prayers: [],
    gratitude: [],
    bucket: []
  };
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function dateString(date = new Date()) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function showAuth(message = "") {
  authScreen.classList.remove("hidden");
  appShell.classList.add("hidden");
  $("#authMessage").textContent = message;
}

function showApp() {
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  $("#profileEmail").textContent = currentUser?.email || "My account";
  $("#avatarInitial").textContent = (currentUser?.email || "♡").charAt(0).toUpperCase();
  $("#dateLabel").textContent = dateString();
  renderPage("home");
}

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll(".auth-tab").forEach(button => {
    button.classList.toggle("active", button.dataset.authMode === mode);
  });
  $("#authSubmit").textContent = mode === "login" ? "Entrer dans mon univers" : "Créer mon espace";
  $("#authPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("#authMessage").textContent = "";
}

async function init() {
  const url = window.MESSY_MIND_SUPABASE_URL;
  const key = window.MESSY_MIND_SUPABASE_ANON_KEY;

  if (url && key && !url.includes("COLLE_ICI") && !key.includes("COLLE_ICI")) {
    supabaseClient = window.supabase.createClient(url, key);
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.user) {
      currentUser = session.user;
      await loadUserData();
      showApp();
    } else {
      showAuth();
    }
    supabaseClient.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        currentUser = session.user;
        await loadUserData();
        showApp();
      } else {
        currentUser = null;
        appData = emptyData();
        showAuth();
      }
    });
  } else {
    showAuth("Connecte Supabase pour activer les comptes et la sauvegarde.");
  }
}

async function loadUserData() {
  const { data, error } = await supabaseClient
    .from("user_data")
    .select("data")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error(error);
    showToast("Impossible de charger tes données.");
    appData = emptyData();
    return;
  }
  appData = { ...emptyData(), ...(data?.data || {}) };
}

async function saveData() {
  if (!supabaseClient || !currentUser) {
    showToast("Connecte ton compte Supabase pour sauvegarder.");
    return false;
  }
  const { error } = await supabaseClient.from("user_data").upsert({
    user_id: currentUser.id,
    data: appData,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id" });

  if (error) {
    console.error(error);
    showToast("La sauvegarde a échoué. Vérifie la configuration Supabase.");
    return false;
  }
  showToast("C'est sauvegardé ♡");
  return true;
}

function pageHeading(kicker, title, description) {
  return `<div class="page-heading"><p class="eyebrow">${kicker}</p><h1>${title}</h1><p class="muted">${description}</p></div>`;
}

function renderPage(page) {
  activePage = page;
  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });
  const renderers = {
    home: renderHome, ramadan: renderRamadan, journal: renderJournal,
    vision: renderVision, letter: renderLetters, goals: renderGoals,
    habits: renderHabits, mood: renderMood, prayers: renderPrayers,
    gratitude: renderGratitude, bucket: renderBucket, quotes: renderQuotes
  };
  pageContent.innerHTML = (renderers[page] || renderHome)();
  bindPageEvents();
}

function renderHome() {
  const quote = dailyQuote();
  const remaining = Math.max(0, Number(appData.ramadan.owed) - Number(appData.ramadan.completed));
  const cards = [
    ["☾", "Ramadan tracker", `${remaining} jour(s) restant(s)`, "ramadan"],
    ["♡", "Secret diary", `${appData.journal.length} entrée(s)`, "journal"],
    ["✧", "Vision board", `${appData.vision.length} idée(s)`, "vision"],
    ["✉", "Future letter", `${appData.letters.length} lettre(s)`, "letter"],
    ["☆", "My goals", `${appData.goals.length} objectif(s)`, "goals"],
    ["☁", "Mood tracker", `${appData.moods.length} humeur(s) notée(s)`, "mood"]
  ];
  return `
    <div class="welcome-row">
      <div>${pageHeading("WELCOME TO YOUR SAFE SPACE", "Hello, lovely soul <span class='pink'>♡</span>", "Un petit pas à la fois. Cet espace est à toi.")}</div>
      <div class="flower-stamp">✿</div>
    </div>
    <div class="quote-banner"><span class="quote-mark">“</span><p>${escapeHTML(quote.text)}</p><small>${escapeHTML(quote.author)}</small></div>
    <div class="section-title"><div><p class="eyebrow">YOUR LITTLE WORLD</p><h2>Explore ton univers</h2></div><span class="tiny-flower">✿</span></div>
    <div class="dashboard-grid">${cards.map(card => `<button class="dashboard-card" data-go="${card[3]}"><span class="card-icon">${card[0]}</span><strong>${card[1]}</strong><small>${card[2]}</small><span class="card-arrow">↗</span></button>`).join("")}</div>
    <div class="soft-note"><span>♡</span><div><strong>Un rappel pour aujourd'hui</strong><p>Tu n'as pas besoin d'avoir tout compris. Continue simplement d'avancer à ton rythme.</p></div></div>`;
}

function moduleForm(title, placeholder, button, field = "text") {
  return `<form class="entry-form" id="entryForm"><label for="entryInput">${title}</label><textarea id="entryInput" rows="4" placeholder="${placeholder}" required></textarea><button class="primary-btn" type="submit">${button} <span>♡</span></button></form>`;
}

function listEntries(items, empty, type) {
  if (!items.length) return `<div class="empty-state"><span>✿</span><p>${empty}</p></div>`;
  return `<div class="entry-list">${items.slice().reverse().map((item, index) => `
    <article class="entry-card"><div class="entry-meta">${escapeHTML(item.date || "")}<button class="delete-btn" data-delete="${type}" data-index="${items.length - 1 - index}" aria-label="Supprimer">×</button></div>
    <p>${escapeHTML(item.text || item.title || "")}</p>${item.extra ? `<small>${escapeHTML(item.extra)}</small>` : ""}</article>`).join("")}</div>`;
}

function renderRamadan() {
  const owed = Number(appData.ramadan.owed) || 0;
  const completed = Number(appData.ramadan.completed) || 0;
  const remaining = Math.max(0, owed - completed);
  const percent = owed ? Math.min(100, Math.round(completed / owed * 100)) : 0;
  return `${pageHeading("YOUR SPIRITUAL JOURNEY", "Ramadan tracker <span class='pink'>☾</span>", "Suis tes jours de jeûne à rattraper, à ton rythme.") }
    <div class="feature-panel"><div class="stats-row"><div><small>Jours à rattraper</small><strong>${owed}</strong></div><div><small>Jours effectués</small><strong>${completed}</strong></div><div><small>Jours restants</small><strong>${remaining}</strong></div></div>
    <div class="progress-track"><span style="width:${percent}%"></span></div><small class="progress-caption">${percent}% accompli</small></div>
    <form class="entry-form compact-form" id="ramadanForm"><label>Combien de jours dois-tu rattraper au total ?</label><div class="inline-fields"><input id="owedInput" type="number" min="0" value="${owed}" required><button class="primary-btn" type="submit">Enregistrer</button></div></form>
    <div class="feature-panel"><h3>Un jour de plus, un pas de plus ♡</h3><p class="muted">Quand tu as rattrapé une journée, ajoute-la ici.</p><button class="primary-btn" id="completeFast" ${completed >= owed ? "disabled" : ""}>+ Ajouter un jour effectué</button><button class="text-btn" id="undoFast">Annuler le dernier jour</button></div>`;
}

function renderJournal() {
  return `${pageHeading("JUST BETWEEN YOU AND YOU", "My secret diary <span class='pink'>♡</span>", "Dépose ici tes pensées, sans jugement.")}${moduleForm("Dear diary...", "Écris ce que tu as sur le cœur...", "Enregistrer mon entrée")}${listEntries(appData.journal, "Ton journal est encore vide. Tu peux commencer quand tu veux.", "journal")}`;
}


function renderVision() {
  return `${pageHeading("DREAM IT, THEN DO IT", "My vision board <span class='pink'>✧</span>", "Rassemble les rêves et les inspirations que tu veux garder près de toi.")}
    <form class="entry-form" id="visionForm">
      <label>Une envie, un rêve ou une image inspirante</label>
      <input id="visionText" placeholder="Ex. Voyager, réussir mes études..." required>
      <input id="visionUrl" type="url" placeholder="Lien direct de l'image (facultatif)">
      <button class="primary-btn" type="submit">Ajouter à mon board ♡</button>
    </form>
    <div class="vision-grid">
      ${appData.vision.length ? appData.vision.map((item, i) => `
        <article class="vision-card">
          ${item.url ? `
            <img src="${escapeHTML(item.url)}"
                 alt="${escapeHTML(item.text)}"
                 onerror="this.outerHTML='<div class=vision-placeholder>Image indisponible</div>'">
          ` : `<div class="vision-placeholder">✧</div>`}
          <p>${escapeHTML(item.text)}</p>
          <button class="delete-btn" data-delete="vision" data-index="${i}">Supprimer ×</button>
        </article>
      `).join("") : `<div class="empty-state"><span>✧</span><p>Ton tableau de rêves commence ici.</p></div>`}
    </div>`;
}


function renderLetters() {
  return `${pageHeading("A LITTLE TIME CAPSULE", "Letter to my future self <span class='pink'>✉</span>", "Écris à la personne que tu seras dans un an.") }
    <form class="entry-form" id="letterForm"><label>Ta lettre pour dans un an</label><textarea id="letterText" rows="7" placeholder="Coucou moi du futur..." required></textarea><label>La date à laquelle tu veux la relire</label><input id="letterDate" type="date" required><button class="primary-btn" type="submit">Sceller ma lettre ♡</button></form>
    ${appData.letters.slice().reverse().map((item, i) => `<article class="entry-card"><div class="entry-meta">À ouvrir le ${escapeHTML(item.openDate)}<span class="letter-seal">♡ Scellée</span></div><p>${new Date(item.openDate) <= new Date() ? escapeHTML(item.text) : "Cette lettre est scellée jusqu'à la date choisie. Reviens la lire le moment venu ♡"}</p></article>`).join("")}`;
}

function renderGoals() { return `${pageHeading("SMALL STEPS, BIG DREAMS", "My goals <span class='pink'>☆</span>", "Tes objectifs, un à la fois.")}${moduleForm("Un objectif à atteindre", "Cette année, j'aimerais...", "Ajouter mon objectif")}${checklist(appData.goals, "goals", "Tu n'as pas encore ajouté d'objectif.")}`; }
function renderHabits() { return `${pageHeading("GROW GENTLY", "Habit tracker <span class='pink'>◷</span>", "Les petites habitudes construisent les grands changements.")}${moduleForm("Une habitude à suivre", "Ex. Lire 10 minutes par jour...", "Ajouter l'habitude")}${checklist(appData.habits, "habits", "Ajoute ta première habitude.")}`; }
function renderMood() {
  const moods = ["Rayonnante", "Heureuse", "Calme", "Fatiguée", "Triste", "Stressée"];
  return `${pageHeading("CHECK IN WITH YOURSELF", "Mood tracker <span class='pink'>☁</span>", "Prends un instant pour écouter ce que tu ressens.")}
    <form class="entry-form" id="moodForm"><label>Comment te sens-tu aujourd'hui ?</label>
      <div class="mood-options">${moods.map(m => `<label class="mood-option"><input type="radio" name="mood" value="${m}" required><span>${m}</span></label>`).join("")}</div>
      <label for="moodNote">Une petite note (facultatif)</label><textarea id="moodNote" rows="3" placeholder="J'ai envie de noter..."></textarea>
      <button class="primary-btn" type="submit">Enregistrer mon humeur ♡</button></form>
    ${listEntries(appData.moods, "Ton suivi d'humeur apparaîtra ici.", "moods")}`;
}

function renderPrayers() { return `${pageHeading("NOURISH YOUR SOUL", "My spiritual journey <span class='pink'>☼</span>", "Note tes intentions et tes petits objectifs spirituels.")}${moduleForm("Mon intention / mon objectif", "Aujourd'hui, je souhaite...", "Enregistrer")}${listEntries(appData.prayers, "Ton espace spirituel t'attend.", "prayers")}`; }
function renderGratitude() { return `${pageHeading("NOTICE THE LITTLE THINGS", "Gratitude corner <span class='pink'>♡</span>", "Qu'est-ce qui a rendu ta journée un peu plus douce ?")}${moduleForm("Aujourd'hui, je suis reconnaissante pour...", "Une personne, un moment, une petite chose...", "Garder ce souvenir")}${listEntries(appData.gratitude, "Tes petits bonheurs apparaîtront ici.", "gratitude")}`; }
function renderBucket() { return `${pageHeading("LIFE IS FULL OF POSSIBILITIES", "My bucket list <span class='pink'>✿</span>", "Toutes ces choses que tu aimerais vivre un jour.")}${moduleForm("Une chose à vivre / à essayer", "Ex. Voir les aurores boréales...", "Ajouter à ma liste")}${checklist(appData.bucket, "bucket", "Ta liste d'aventures est encore vide.")}`; }

function checklist(items, type, empty) {
  if (!items.length) return `<div class="empty-state"><span>♡</span><p>${empty}</p></div>`;
  return `<div class="entry-list">${items.map((item, i) => `<article class="check-item ${item.done ? "done" : ""}"><label><input type="checkbox" data-check="${type}" data-index="${i}" ${item.done ? "checked" : ""}><span>${escapeHTML(item.text)}</span></label><button class="delete-btn" data-delete="${type}" data-index="${i}">×</button></article>`).join("")}</div>`;
}

function dailyQuote() {
  const quotes = [
    ["Bloom at your own pace.", "A gentle reminder"],
    ["Tu as le droit de recommencer autant de fois qu'il le faut.", "Pour toi"],
    ["Become the girl you needed when you were younger.", "A little note"],
    ["Les petits progrès restent des progrès.", "Pour toi"],
    ["You are allowed to grow slowly.", "A gentle reminder"],
    ["Fais de ta vie un endroit où tu aimes être.", "Pour toi"]
  ];
  const day = Math.floor(new Date().setHours(0,0,0,0) / 86400000);
  return { text: quotes[day % quotes.length][0], author: quotes[day % quotes.length][1] };
}
function renderQuotes() { const q = dailyQuote(); return `${pageHeading("A SOFT REMINDER", "Daily inspiration <span class='pink'>❝</span>", "Quelques mots à garder avec toi aujourd'hui.")}<div class="quote-banner quote-large"><span class="quote-mark">“</span><p>${escapeHTML(q.text)}</p><small>${escapeHTML(q.author)}</small></div><p class="muted center-text">Une nouvelle citation apparaît chaque jour. ♡</p>`; }

function bindPageEvents() {
  document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => renderPage(button.dataset.go)));
  const form = $("#entryForm");
  if (form) form.addEventListener("submit", async e => {
    e.preventDefault();
    const text = $("#entryInput").value.trim();
    if (!text) return;
    const type = activePage;
    const item = { text, date: dateString() };
    appData[type].push(item);
    await saveData(); renderPage(type);
  });

  const ramadanForm = $("#ramadanForm");
  if (ramadanForm) ramadanForm.addEventListener("submit", async e => {
    e.preventDefault(); appData.ramadan.owed = Math.max(0, Number($("#owedInput").value));
    appData.ramadan.completed = Math.min(appData.ramadan.completed, appData.ramadan.owed);
    await saveData(); renderPage("ramadan");
  });
  $("#completeFast")?.addEventListener("click", async () => { appData.ramadan.completed = Math.min(appData.ramadan.owed, appData.ramadan.completed + 1); await saveData(); renderPage("ramadan"); });
  $("#undoFast")?.addEventListener("click", async () => { appData.ramadan.completed = Math.max(0, appData.ramadan.completed - 1); await saveData(); renderPage("ramadan"); });

  $("#visionForm")?.addEventListener("submit", async e => {
    e.preventDefault(); appData.vision.push({ text: $("#visionText").value.trim(), url: $("#visionUrl").value.trim() });
    await saveData(); renderPage("vision");
  });
  $("#letterForm")?.addEventListener("submit", async e => {
    e.preventDefault(); appData.letters.push({ text: $("#letterText").value.trim(), openDate: $("#letterDate").value });
    await saveData(); renderPage("letter");
  });

  $("#moodForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const selected = document.querySelector('input[name="mood"]:checked');
    if (!selected) return;
    const note = $("#moodNote").value.trim();
    appData.moods.push({ text: selected.value + (note ? " · " + note : ""), date: dateString() });
    await saveData(); renderPage("mood");
  });
  document.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", async () => {
    const { delete: type, index } = button.dataset;
    appData[type].splice(Number(index), 1); await saveData(); renderPage(activePage);
  }));
  document.querySelectorAll("[data-check]").forEach(input => input.addEventListener("change", async () => {
    appData[input.dataset.check][Number(input.dataset.index)].done = input.checked;
    await saveData(); renderPage(activePage);
  }));
}

document.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
$("#authForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!supabaseClient) {
    $("#authMessage").textContent = "Ajoute d'abord l'URL et la clé Supabase dans supabase.js.";
    return;
  }
  const email = $("#authEmail").value.trim();
  const password = $("#authPassword").value;
  $("#authSubmit").disabled = true;
  $("#authMessage").textContent = "Un instant...";
  const result = authMode === "signup"
    ? await supabaseClient.auth.signUp({ email, password })
    : await supabaseClient.auth.signInWithPassword({ email, password });
  $("#authSubmit").disabled = false;
  if (result.error) {
    $("#authMessage").textContent = result.error.message;
  } else if (authMode === "signup" && !result.data.session) {
    $("#authMessage").textContent = "Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse.";
  } else {
    $("#authMessage").textContent = "Connexion réussie ♡";
  }
});
$("#logoutBtn").addEventListener("click", async () => { await supabaseClient.auth.signOut(); });
$("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  $("#themeToggle").textContent = document.body.classList.contains("dark-mode") ? "☀" : "☾";
});
document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => renderPage(button.dataset.page)));

init();
