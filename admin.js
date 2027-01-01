// Site editor: shared core, sign-in, tabs and the Page text tab.
window.A = (() => {
  const cfg = window.SUPABASE_CONFIG || {};
  const BUCKET = "site-images";
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 45 * 1024 * 1024;

  // Where each part of the page is. These short notes tell Ann what she is editing.
  const GROUP_INFO = {
    "Top of the page": { anchor: "#top", where: "The first thing people see at the top of the page." },
    "Hero photos": { anchor: "#top", where: "The two big photos at the top of the page." },
    "Skills & Craft": { anchor: "#skills", where: "The section with the two skill cards: drinks and baking." },
    "Skills photos": { anchor: "#skills", where: "The two photos and their captions under the skill cards." },
    "Meet Ann": { anchor: "#about", where: "The 'Meet the Maker' section with Ann's story and quote." },
    "Meet Ann photos": { anchor: "#about", where: "The row of five small photos in the 'Meet Ann' section." },
    "Gallery": { anchor: "#gallery", where: "The heading above the photo gallery." },
    "Videos": { anchor: "#videos", where: "The two video cards near the bottom of the page." },
    "Coming Soon": { anchor: "#waitlist", where: "The dark section near the bottom with the sign-up form." },
    "Footer": { anchor: "", where: "The dark strip at the very bottom of the page." },
  };
  function groupInfo(name) {
    return GROUP_INFO[name] || { anchor: "", where: "" };
  }
  function slug(text) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const state = {
    db: null,
    session: null,
    loadedEditor: false,
    content: {},
    textFields: [],
    imageSlots: [],
    videoSlots: [],
    galleryItems: [],
    dirty: new Set(),
  };

  let toastTimer = null;
  function toast(message, kind) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.className =
      "fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full text-sm font-medium shadow-lg " +
      (kind === "error" ? "bg-red-700 text-white" : "bg-espresso text-cream");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
  }

  const setupView = document.getElementById("setup-view");
  const loginView = document.getElementById("login-view");
  const editorView = document.getElementById("editor-view");

  function show(view) {
    [setupView, loginView, editorView].forEach((v) => v.classList.add("hidden"));
    view.classList.remove("hidden");
    const signedIn = view === editorView;
    document.getElementById("sign-out-btn").classList.toggle("hidden", !signedIn);
    document.getElementById("user-email").classList.toggle("hidden", !signedIn);
  }

  function setBusy(btn, busy, text) {
    if (!btn) return;
    if (busy) {
      btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.textContent = text || "Saving...";
    } else {
      btn.disabled = false;
      btn.textContent = btn.dataset.label || text || "Save";
    }
  }

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
  }

  // ---------- Storage helpers ----------
  function isOwnStorageUrl(url) {
    return typeof url === "string" && url.includes("/storage/v1/object/public/" + BUCKET + "/");
  }
  function ownStoragePath(url) {
    return decodeURIComponent(url.split("/storage/v1/object/public/" + BUCKET + "/")[1] || "");
  }
  async function removeOwnFile(url) {
    if (!isOwnStorageUrl(url)) return;
    const path = ownStoragePath(url);
    if (!path) return;
    try {
      await state.db.storage.from(BUCKET).remove([path]);
    } catch (err) {
      console.warn("Could not remove old file:", err);
    }
  }
  async function uploadFile(file, prefix, kind) {
    const max = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (!file) throw new Error("No file selected.");
    if (!file.type || !file.type.startsWith(kind + "/")) {
      throw new Error(kind === "video" ? "Please choose a video file." : "Please choose an image file.");
    }
    if (file.size > max) {
      throw new Error(
        kind === "video" ? "That video is over 45 MB. Please choose a smaller one." : "That image is over 8 MB. Please choose a smaller one."
      );
    }
    const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = prefix + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    const { error } = await state.db.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    return state.db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  // ---------- Content rows ----------
  async function saveContent(key, value) {
    const { error } = await state.db
      .from("site_content")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (!error) state.content[key] = value;
    return error;
  }
  async function deleteContent(key) {
    const { error } = await state.db.from("site_content").delete().eq("key", key);
    if (!error) delete state.content[key];
    return error;
  }

  // ---------- Auth ----------
  async function init() {
    if (!cfg.url || !cfg.anonKey || !window.supabase) {
      show(setupView);
      return;
    }
    state.db = window.supabase.createClient(cfg.url, cfg.anonKey);
    const { data } = await state.db.auth.getSession();
    state.session = data.session || null;
    state.db.auth.onAuthStateChange((event, s) => {
      state.session = s || null;
      if (event === "SIGNED_OUT") {
        state.loadedEditor = false;
        state.dirty.clear();
        show(loginView);
      }
      if (event === "SIGNED_IN" && !state.loadedEditor) enterEditor();
    });
    if (state.session) enterEditor();
    else show(loginView);
  }

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    const errorEl = document.getElementById("login-error");
    const btn = document.getElementById("login-btn");
    errorEl.classList.add("hidden");
    if (!email || !password) {
      errorEl.textContent = "Enter your email and password.";
      errorEl.classList.remove("hidden");
      return;
    }
    btn.disabled = true;
    btn.textContent = "Signing in...";
    const { error } = await state.db.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = "Sign in";
    if (error) {
      errorEl.textContent = "Could not sign in. Check the email and password.";
      errorEl.classList.remove("hidden");
      return;
    }
    enterEditor();
  });

  document.getElementById("sign-out-btn").addEventListener("click", async () => {
    if (state.dirty.size && !confirm("You have text changes that are not saved. Sign out anyway?")) return;
    await state.db.auth.signOut();
    state.loadedEditor = false;
    state.dirty.clear();
    show(loginView);
  });

  // Warn before leaving the page with text that is typed but not saved.
  window.addEventListener("beforeunload", (e) => {
    if (state.dirty.size) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // ---------- Tabs ----------
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = {
    text: document.getElementById("tab-text"),
    photos: document.getElementById("tab-photos"),
    gallery: document.getElementById("tab-gallery"),
    signups: document.getElementById("tab-signups"),
    settings: document.getElementById("tab-settings"),
  };
  function switchTab(name) {
    tabButtons.forEach((b) => {
      const active = b.dataset.tab === name;
      b.classList.toggle("bg-espresso", active);
      b.classList.toggle("text-cream", active);
      b.classList.toggle("shadow-sm", active);
      b.classList.toggle("bg-white", !active);
      b.classList.toggle("text-espresso", !active);
      b.classList.toggle("border", !active);
      b.classList.toggle("border-espresso/15", !active);
    });
    Object.entries(tabPanels).forEach(([key, panel]) => panel.classList.toggle("hidden", key !== name));
    if (name === "signups" && A.loadSignups) A.loadSignups();
  }
  tabButtons.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

  // ---------- Load data ----------
  async function enterEditor() {
    if (state.loadedEditor) return;
    state.loadedEditor = true;
    show(editorView);
    document.getElementById("user-email").textContent = state.session?.user?.email || "";
    try {
      const [{ data: rows, error }, res, sectionsRes] = await Promise.all([
        state.db.from("site_content").select("key,value"),
        fetch("index.html", { cache: "no-store" }),
        fetch("sections.html", { cache: "no-store" }),
      ]);
      if (error) throw error;
      state.content = {};
      (rows || []).forEach((row) => { state.content[row.key] = row.value; });

      if (!res.ok) throw new Error("Could not read index.html");
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const sectionsHtml = sectionsRes.ok ? await sectionsRes.text() : "";
      const extraDoc = new DOMParser().parseFromString(sectionsHtml, "text/html");

      state.textFields = [...doc.querySelectorAll("[data-edit]"), ...extraDoc.querySelectorAll("[data-edit]")].map((el) => ({
        key: el.dataset.edit,
        label: el.dataset.editLabel || el.dataset.edit,
        group: el.dataset.editGroup || "Page text",
        fallback: el.textContent.trim(),
      }));
      state.imageSlots = [...doc.querySelectorAll("[data-image]"), ...extraDoc.querySelectorAll("[data-image]")].map((el) => ({
        key: el.dataset.image,
        label: el.dataset.imageLabel || el.dataset.image,
        group: el.dataset.imageGroup || "Page photos",
        fallback: new URL(el.getAttribute("src") || "", location.href).href,
        fallbackAlt: el.getAttribute("alt") || "",
      }));
      state.videoSlots = [...doc.querySelectorAll("[data-video]")].map((el) => ({
        key: el.dataset.video,
        label: el.dataset.videoLabel || el.dataset.video,
        group: el.dataset.videoGroup || "Videos",
        fallback: new URL(el.getAttribute("src") || "", location.href).href,
      }));

      renderTextForm();
      if (A.renderPhotos) A.renderPhotos();
      if (A.renderVideos) A.renderVideos();
      if (A.loadGallery) await A.loadGallery();
      if (A.initTools) A.initTools();
    } catch (err) {
      console.error(err);
      toast("Could not load the editor: " + (err.message || err), "error");
    }
  }

  // ---------- Page text tab ----------
  function renderTextForm() {
    const content = state.content;
    const groups = new Map();
    state.textFields.forEach((field) => {
      if (!groups.has(field.group)) groups.set(field.group, []);
      groups.get(field.group).push(field);
    });

    document.getElementById("section-nav").innerHTML = [...groups.keys()]
      .map((group) => `<button type="button" class="nav-chip px-4 py-2 rounded-full text-xs sm:text-sm font-medium bg-white text-espresso border border-espresso/15 hover:border-caramel transition-colors" data-target="group-${esc(slug(group))}">${esc(group)}</button>`)
      .join("");
    document.querySelectorAll(".nav-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const target = document.getElementById(chip.dataset.target);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const form = document.getElementById("text-form");
    form.innerHTML = [...groups.entries()]
      .map(([group, fields]) => {
        const info = groupInfo(group);
        const href = "index.html" + info.anchor;
        return `
            <div class="group-card bg-white border border-espresso/10 rounded-3xl p-5 sm:p-6 shadow-sm scroll-mt-24" id="group-${esc(slug(group))}">
              <div class="flex flex-wrap items-start justify-between gap-3 mb-1">
                <h2 class="font-serif font-bold text-xl text-espresso">${esc(group)}</h2>
                <a href="${esc(href)}" target="_blank" rel="noopener" class="see-link shrink-0 inline-flex items-center gap-1 text-xs font-medium px-3 py-2 rounded-full bg-sand hover:bg-sand/70 transition-colors">See on site ↗</a>
              </div>
              <p class="text-xs text-espresso-soft mb-5">${esc(info.where)}</p>
              <div class="space-y-5">
                ${fields.map((field) => {
                  const value = typeof content[field.key] === "string" ? content[field.key] : field.fallback;
                  const rows = value.length > 140 ? 4 : value.length > 70 ? 2 : 1;
                  const hasSaved = typeof content[field.key] === "string";
                  return `
                    <div class="field" data-key="${esc(field.key)}" data-fallback="${esc(field.fallback)}">
                      <label for="text-${esc(field.key)}" class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">${esc(field.label)}</label>
                      <textarea id="text-${esc(field.key)}" data-key="${esc(field.key)}" rows="${rows}"
                        class="text-input w-full px-4 py-3 rounded-xl bg-white border border-espresso/15 text-sm text-espresso leading-relaxed focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel">${esc(value)}</textarea>
                      <div class="mt-2 flex flex-wrap items-center gap-2">
                        <button type="button" class="field-save px-4 py-2 rounded-xl bg-espresso text-cream text-xs font-medium hover:bg-espresso-mid transition-colors disabled:opacity-50" disabled>Save</button>
                        <button type="button" class="field-reset px-3 py-2 rounded-xl bg-sand text-espresso text-xs font-medium hover:bg-sand/70 transition-colors ${hasSaved ? "" : "hidden"}">Reset to original</button>
                        <span class="field-status text-xs text-espresso-soft"></span>
                      </div>
                    </div>`;
                }).join("")}
              </div>
            </div>`;
      })
      .join("");

    form.querySelectorAll(".field").forEach((row) => {
      const ta = row.querySelector(".text-input");
      const btn = row.querySelector(".field-save");
      const resetBtn = row.querySelector(".field-reset");
      const status = row.querySelector(".field-status");
      const key = row.dataset.key;
      const fallback = row.dataset.fallback;
      const savedValue = () => (typeof state.content[key] === "string" ? state.content[key] : fallback);

      function resize() {
        ta.style.height = "auto";
        ta.style.height = ta.scrollHeight + "px";
      }
      if (ta.value.length > 70) resize();

      function refreshButtons() {
        const changed = ta.value !== savedValue();
        btn.disabled = !changed;
        btn.textContent = changed ? "Save" : "Saved";
        status.textContent = changed ? "Not saved yet" : "";
        status.className = "field-status text-xs " + (changed ? "text-caramel-dark font-medium" : "text-espresso-soft");
        if (changed) state.dirty.add(key);
        else state.dirty.delete(key);
      }

      ta.addEventListener("input", () => {
        resize();
        refreshButtons();
      });

      btn.addEventListener("click", async () => {
        btn.disabled = true;
        btn.textContent = "Saving...";
        const value = ta.value;
        const error = await saveContent(key, value);
        if (error) {
          refreshButtons();
          toast("Save failed: " + error.message, "error");
          return;
        }
        state.dirty.delete(key);
        resetBtn.classList.remove("hidden");
        btn.textContent = "Saved ✓";
        status.textContent = "Saved. The site shows this now.";
        status.className = "field-status text-xs text-green-700 font-medium";
        toast("Saved.");
      });

      resetBtn.addEventListener("click", async () => {
        if (!confirm("Put back the original text for this box?")) return;
        resetBtn.disabled = true;
        const error = await deleteContent(key);
        resetBtn.disabled = false;
        if (error) {
          toast("Could not reset: " + error.message, "error");
          return;
        }
        ta.value = fallback;
        resize();
        state.dirty.delete(key);
        resetBtn.classList.add("hidden");
        btn.textContent = "Saved";
        btn.disabled = true;
        status.textContent = "Original text restored.";
        status.className = "field-status text-xs text-green-700 font-medium";
        toast("Original text restored.");
      });
    });
  }

  return {
    cfg, BUCKET, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, GROUP_INFO, groupInfo, slug, esc,
    state, toast, show, setBusy, newId, switchTab, tabPanels,
    uploadFile, removeOwnFile, saveContent, deleteContent, init,
  };
})();
