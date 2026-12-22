const authDialog = document.querySelector("#auth-dialog");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const authMessage = document.querySelector("#auth-message");
const musicGrid = document.querySelector("#music-grid");
const albumGrid = document.querySelector("#album-grid");
const albumDetail = document.querySelector("#album-detail");
const studioSection = document.querySelector("#studio");
const toast = document.querySelector("#toast");
const audioPlayer = document.querySelector("#audio-player");

let currentUser = readStoredUser();
let musicItems = [];
let albums = [];
let toastTimeout;

function readStoredUser() {
  try {
    const stored = JSON.parse(localStorage.getItem("sonora:user"));
    return stored && stored.id && stored.role ? stored : null;
  } catch {
    localStorage.removeItem("sonora:user");
    return null;
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function safeMediaUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

async function api(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const request = { ...options, headers, credentials: "same-origin" };

  if (options.body && !(options.body instanceof FormData) && typeof options.body !== "string") {
    headers.set("Content-Type", "application/json");
    request.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, request);
  const text = await response.text();
  let data = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Keep plain-text API errors readable.
  }

  if (!response.ok) {
    const message = typeof data === "string" ? data : data?.message;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return data;
}

function showToast(message, isError = false) {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.toggle("toast-error", isError);
  toast.classList.add("is-visible");
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 4000);
}

function openAuth(mode = "login") {
  setAuthMode(mode);
  authMessage.textContent = "";
  authMessage.classList.remove("success");
  if (!authDialog.open) authDialog.showModal();
}

function setAuthMode(mode) {
  const registering = mode === "register";
  loginForm.hidden = registering;
  registerForm.hidden = !registering;
  document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
    const active = tab.dataset.authTab === mode;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  document.querySelector("#auth-title").textContent = registering ? "Make yourself at home." : "Good to have you back.";
  document.querySelector("#auth-subtitle").textContent = registering
    ? "Create an account and find your place in the room."
    : "Sign in and pick up where the music left you.";
  authMessage.textContent = "";
  authMessage.classList.remove("success");
}

function setSession(user) {
  currentUser = user;
  localStorage.setItem("sonora:user", JSON.stringify(user));
  authDialog.close();
  renderAccount();
  if (user.role === "user") {
    loadLibrary();
  } else {
    loadArtistTracks();
  }
  showToast(`Welcome in, ${user.username || "music lover"}.`);
}

function renderAccount() {
  const signedIn = Boolean(currentUser);
  document.querySelector("#auth-open").hidden = signedIn;
  document.querySelector("#logout-button").hidden = !signedIn;
  document.querySelector("#account-label").textContent = signedIn
    ? `${currentUser.username || currentUser.email || "Account"} · ${currentUser.role === "artist" ? "Artist" : "Listener"}`
    : "Your sound, your space";
  document.querySelector("#studio-nav").hidden = !signedIn || currentUser.role !== "artist";
  studioSection.hidden = !signedIn || currentUser.role !== "artist";
  document.querySelector("#hero-signup").hidden = signedIn;
  document.querySelector("#welcome-action").textContent = signedIn
    ? currentUser.role === "artist" ? "Open your studio →" : "Browse the catalog →"
    : "Get started →";

  if (signedIn && currentUser.role === "artist") {
    document.querySelector("#welcome-title").textContent = `Welcome to the studio, ${currentUser.username || "artist"}.`;
    document.querySelector("#welcome-copy").textContent = "Upload tracks and put together an album from your recent uploads.";
  } else if (signedIn) {
    document.querySelector("#welcome-title").textContent = `Good to have you here, ${currentUser.username || "music lover"}.`;
    document.querySelector("#welcome-copy").textContent = "Your listening room is ready. Find something that feels like you.";
  } else {
    document.querySelector("#welcome-title").textContent = "Your next great listen is out there.";
    document.querySelector("#welcome-copy").textContent = "Sign in to browse the catalog, or join as an artist to share your music.";
  }
}

function emptyMessage(title, message, showSignIn = false) {
  return `<div class="empty-state">
    <div class="empty-icon">♫</div>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(message)}</p>
    ${showSignIn ? '<button class="button button-outline js-open-auth" type="button">Sign in to explore</button>' : ""}
  </div>`;
}

function renderMusic(items) {
  if (!items.length) {
    musicGrid.innerHTML = emptyMessage(
      "No tracks found just yet.",
      "Try a different search, or check back when artists add new music.",
    );
    return;
  }

  musicGrid.innerHTML = items.map((item, index) => {
    const title = item.title || "Untitled track";
    const artist = typeof item.artist === "object" ? item.artist?.username : "";
    const coverTone = `cover-tone-${(index % 4) + 1}`;
    return `<article class="music-card">
      <div class="cover-art ${coverTone}">
        <span class="cover-glyph" aria-hidden="true">${["◉", "✳", "♫", "◌"][index % 4]}</span>
        <button class="cover-play" type="button" data-play-track="${escapeHtml(item._id)}" aria-label="Play ${escapeHtml(title)}">▶</button>
      </div>
      <div class="track-meta">
        <h3 title="${escapeHtml(title)}">${escapeHtml(title)}</h3>
        <p>${escapeHtml(artist || "Independent artist")}</p>
      </div>
    </article>`;
  }).join("");
}

function renderAlbums(items) {
  if (!items.length) {
    albumGrid.innerHTML = `<div class="empty-state empty-state-wide">
      <div class="empty-icon">▤</div>
      <h3>No albums to show yet.</h3>
      <p>When artists create albums, you'll find them here.</p>
    </div>`;
    return;
  }

  albumGrid.innerHTML = items.map((album, index) => {
    const artist = typeof album.artist === "object" ? album.artist?.username : "";
    return `<article class="album-card" tabindex="0" role="button" data-open-album="${escapeHtml(album._id)}" aria-label="Open album ${escapeHtml(album.title)}">
      <div class="album-topline"><span>SONORA · ${String(index + 1).padStart(2, "0")}</span><span class="album-symbol">♫</span></div>
      <div><h3>${escapeHtml(album.title || "Untitled album")}</h3><p>${escapeHtml(artist || "Independent artist")}</p></div>
    </article>`;
  }).join("");
}

async function loadLibrary() {
  if (!currentUser || currentUser.role !== "user") return;
  musicGrid.innerHTML = emptyMessage("Loading your listening room…", "A moment while we find the tracks.");
  albumGrid.innerHTML = emptyMessage("Finding albums…", "Loading the collection.");

  const results = await Promise.allSettled([
    api("/api/music/"),
    api("/api/music/album"),
  ]);
  const musicResult = results[0];
  const albumResult = results[1];

  if (musicResult.status === "fulfilled") {
    musicItems = Array.isArray(musicResult.value?.musics) ? musicResult.value.musics : [];
    filterMusic();
  } else {
    musicItems = [];
    musicGrid.innerHTML = emptyMessage("Couldn't load music.", musicResult.reason.message);
  }

  if (albumResult.status === "fulfilled") {
    albums = Array.isArray(albumResult.value?.album) ? albumResult.value.album : [];
    renderAlbums(albums);
  } else {
    albums = [];
    albumGrid.innerHTML = emptyMessage("Couldn't load albums.", albumResult.reason.message);
  }
}

function filterMusic() {
  const query = document.querySelector("#music-search").value.trim().toLowerCase();
  renderMusic(musicItems.filter((item) => {
    const artist = typeof item.artist === "object" ? item.artist?.username : "";
    return `${item.title || ""} ${artist || ""}`.toLowerCase().includes(query);
  }));
}

async function openAlbum(id) {
  albumDetail.hidden = false;
  albumDetail.innerHTML = "<p>Loading album…</p>";
  albumDetail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  try {
    const response = await api(`/api/music/album/${encodeURIComponent(id)}`);
    const album = response?.album;
    if (!album) throw new Error("Album not found.");
    const artist = typeof album.artist === "object" ? album.artist?.username : "Independent artist";
    const tracks = Array.isArray(album.musics) ? album.musics : [];
    const knownTracks = new Map(musicItems.map((track) => [track._id, track]));
    tracks.forEach((track) => {
      if (track?._id) knownTracks.set(track._id, track);
    });
    musicItems = [...knownTracks.values()];
    albumDetail.innerHTML = `<div class="album-detail-head">
      <div><p class="eyebrow">ALBUM DETAILS</p><h3>${escapeHtml(album.title || "Untitled album")}</h3><p>By ${escapeHtml(artist || "Independent artist")} · ${tracks.length} ${tracks.length === 1 ? "track" : "tracks"}</p></div>
      <button class="icon-button" type="button" data-close-album aria-label="Close album details">×</button>
    </div>
    ${tracks.length ? tracks.map((track) => `<div class="album-track">
      <span class="album-track-title">${escapeHtml(track.title || "Untitled track")}</span>
      <button class="button button-outline" type="button" data-play-track="${escapeHtml(track._id)}">Play track</button>
    </div>`).join("") : '<p class="track-list-empty">This album has no tracks available.</p>'}`;
  } catch (error) {
    albumDetail.innerHTML = `<div class="album-detail-head"><p>${escapeHtml(error.message)}</p><button class="icon-button" type="button" data-close-album aria-label="Close album details">×</button></div>`;
  }
}

function playTrack(id) {
  const track = musicItems.find((item) => item._id === id)
    || albums.flatMap((album) => album.musics || []).find((item) => item?._id === id);
  if (!track) {
    showToast("Track details aren't available. Try refreshing the catalog.", true);
    return;
  }
  const mediaUrl = safeMediaUrl(track.uri || track.url);
  if (!mediaUrl) {
    showToast("This track doesn't have a playable audio URL.", true);
    return;
  }

  document.querySelector("#now-playing-title").textContent = track.title || "Untitled track";
  const artist = typeof track.artist === "object" ? track.artist?.username : "";
  document.querySelector("#now-playing-artist").textContent = artist || "Independent artist";
  document.querySelector("#now-playing").hidden = false;
  if (audioPlayer.src !== mediaUrl) audioPlayer.src = mediaUrl;
  audioPlayer.play().catch(() => showToast("Press play in the player to start listening.", true));
}

function getUploadedTracks() {
  if (!currentUser) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(`sonora:tracks:${currentUser.id}`) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUploadedTrack(track) {
  const tracks = getUploadedTracks().filter((saved) => saved.id !== track.id);
  tracks.unshift(track);
  localStorage.setItem(`sonora:tracks:${currentUser.id}`, JSON.stringify(tracks.slice(0, 30)));
  renderUploadedTracks();
}

function renderUploadedTracks() {
  const list = document.querySelector("#uploaded-track-list");
  const tracks = getUploadedTracks();
  if (!tracks.length) {
    list.innerHTML = '<p class="track-list-empty">Upload a track first and it will appear here.</p>';
    document.querySelector("#track-count").textContent = "0 selected";
    return;
  }

  list.innerHTML = tracks.map((track) => `<label class="uploaded-track-option">
    <input type="checkbox" name="album-track" value="${escapeHtml(track.id)}" />
    <span>${escapeHtml(track.title)}</span>
  </label>`).join("");
}

function loadArtistTracks() {
  renderUploadedTracks();
}

document.querySelector("#auth-open").addEventListener("click", () => openAuth("login"));
document.querySelector("#hero-signup").addEventListener("click", () => openAuth("register"));
document.querySelector("#welcome-action").addEventListener("click", () => {
  if (!currentUser) return openAuth("register");
  document.querySelector(currentUser.role === "artist" ? "#studio" : "#discover").scrollIntoView({ behavior: "smooth" });
});
document.querySelectorAll(".js-open-auth").forEach((button) => button.addEventListener("click", () => openAuth("login")));
document.querySelector("#auth-close").addEventListener("click", () => authDialog.close());
document.querySelector("#auth-dialog").addEventListener("click", (event) => {
  if (event.target === authDialog) authDialog.close();
});
document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.authTab));
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  authMessage.textContent = "";
  const formData = new FormData(loginForm);
  const identifier = formData.get("identifier").trim();
  const payload = {
    [identifier.includes("@") ? "email" : "username"]: identifier,
    password: formData.get("password"),
  };
  try {
    const response = await api("/api/auth/login", { method: "POST", body: payload });
    const user = response?.userDetails;
    if (!user?.id || !user.role) throw new Error("Login response was missing account details.");
    setSession(user);
    loginForm.reset();
  } catch (error) {
    authMessage.textContent = error.message;
    authMessage.classList.remove("success");
  } finally {
    submitButton.disabled = false;
  }
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = registerForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  authMessage.textContent = "";
  const formData = new FormData(registerForm);
  const payload = Object.fromEntries(formData.entries());
  try {
    const response = await api("/api/auth/register", { method: "POST", body: payload });
    const user = response?.userData;
    if (!user?.id || !user.role) throw new Error("Registration response was missing account details.");
    setSession({ ...user, username: payload.username, email: payload.email });
    registerForm.reset();
  } catch (error) {
    authMessage.textContent = error.message;
    authMessage.classList.remove("success");
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await api("/api/auth/logOut", { method: "POST" });
  } catch (error) {
    showToast(`Sign-out request failed: ${error.message}`, true);
    return;
  }
  localStorage.removeItem("sonora:user");
  currentUser = null;
  musicItems = [];
  albums = [];
  renderAccount();
  musicGrid.innerHTML = emptyMessage("The room is waiting for you.", "Sign in with a listener account to browse available tracks.", true);
  albumGrid.innerHTML = `<div class="empty-state empty-state-wide"><div class="empty-icon">▤</div><h3>Albums will show up here.</h3><p>Sign in as a listener to explore the collection.</p></div>`;
  albumDetail.hidden = true;
  showToast("You’ve signed out. See you next time.");
});

document.querySelector("#music-search").addEventListener("input", filterMusic);
document.querySelector("#track-file").addEventListener("change", (event) => {
  const file = event.target.files[0];
  document.querySelector("#file-name").innerHTML = file
    ? `<strong>${escapeHtml(file.name)}</strong><small>${(file.size / (1024 * 1024)).toFixed(1)} MB</small>`
    : "<strong>Choose an audio file</strong><small>MP3, WAV, or another audio format</small>";
});

document.querySelector("#upload-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const response = await api("/api/music/upload", { method: "POST", body: new FormData(form) });
    const track = response?.music;
    if (!track?.id) throw new Error("Upload succeeded but the response did not include a track ID.");
    saveUploadedTrack({ id: track.id, title: track.title || form.elements.title.value, uri: track.url });
    form.reset();
    document.querySelector("#file-name").innerHTML = "<strong>Choose an audio file</strong><small>MP3, WAV, or another audio format</small>";
    showToast("Track uploaded. It's ready to add to an album.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#uploaded-track-list").addEventListener("change", () => {
  const selected = document.querySelectorAll('input[name="album-track"]:checked').length;
  document.querySelector("#track-count").textContent = `${selected} selected`;
});

document.querySelector("#album-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const tracks = [...document.querySelectorAll('input[name="album-track"]:checked')].map((input) => input.value);
  if (!tracks.length) {
    showToast("Select at least one uploaded track for the album.", true);
    return;
  }
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const response = await api("/api/music/album", {
      method: "POST",
      body: { title: form.elements.title.value.trim(), musics: tracks },
    });
    if (!response?.id) throw new Error("Album was created but the response did not include its ID.");
    form.reset();
    renderUploadedTracks();
    showToast(`“${response.title || "Your album"}” is ready.`);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.addEventListener("click", (event) => {
  if (event.target.closest(".js-open-auth")) {
    openAuth("login");
    return;
  }
  const playButton = event.target.closest("[data-play-track]");
  if (playButton) {
    playTrack(playButton.dataset.playTrack);
    return;
  }
  const albumCard = event.target.closest("[data-open-album]");
  if (albumCard) {
    openAlbum(albumCard.dataset.openAlbum);
    return;
  }
  if (event.target.closest("[data-close-album]")) albumDetail.hidden = true;
});

document.addEventListener("keydown", (event) => {
  const albumCard = event.target.closest?.("[data-open-album]");
  if (albumCard && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openAlbum(albumCard.dataset.openAlbum);
  }
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    document.querySelector("#music-search").focus();
  }
});

document.querySelector("#player-close").addEventListener("click", () => {
  audioPlayer.pause();
  audioPlayer.removeAttribute("src");
  document.querySelector("#now-playing").hidden = true;
});

renderAccount();
if (currentUser?.role === "user") loadLibrary();
if (currentUser?.role === "artist") loadArtistTracks();
