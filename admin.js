(() => {
  const cfg = window.SUPABASE_CONFIG || {};
  const BUCKET = "site-images";
  const CATEGORIES = ["Coffee & Drinks", "Pastries & Cakes", "Ann at Work"];
  const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

  // Where each part of the page is, and a short note that tells Ann what she is editing.
  const GROUP_INFO = {
    "Top of the page": { anchor: "#top", where: "The first thing people see at the top of the page." },
    "Skills & Craft": { anchor: "#skills", where: "The section with the two skill cards: drinks and baking." },
    "Skills photos": { anchor: "#skills", where: "The two photos and their captions under the skill cards." },
    "Meet Ann": { anchor: "#about", where: "The 'Meet the Maker' section with Ann's story and quote." },
    "Meet Ann photos": { anchor: "#about", where: "The row of five small photos in the 'Meet Ann' section." },
    "Hero photos": { anchor: "#top", where: "The two big photos at the top of the page." },
    "Gallery": { anchor: "#gallery", where: "The heading above the photo gallery. To add or change gallery photos, use the Gallery tab." },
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

  const setupView = document.getElementById("setup-view");
  const loginView = document.getElementById("login-view");
  const editorView = document.getElementById("editor-view");

  let db = null;
  let session = null;
  let loadedEditor = false;
  let content = {};
  let textFields = [];
  let imageSlots = [];
  let galleryItems = [];

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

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

  function show(view) {
    [setupView, loginView, editorView].forEach((v) => v.classList.add("hidden"));
    view.classList.remove("hidden");
    const signedIn = view === editorView;
    document.getElementById("sign-out-btn").classList.toggle("hidden", !signedIn);
    document.getElementById("user-email").classList.toggle("hidden", !signedIn);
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
  async function removeOwnImage(url) {
    if (!isOwnStorageUrl(url)) return;
    const path = ownStoragePath(url);
    if (!path) return;
    try {
      await db.storage.from(BUCKET).remove([path]);
    } catch (err) {
      console.warn("Could not remove old image:", err);
    }
  }
  async function uploadImage(file, prefix) {
    if (!file) throw new Error("No file selected.");
    if (!file.type || !file.type.startsWith("image/")) throw new Error("Please choose an image file.");
    if (file.size > MAX_UPLOAD_BYTES) throw new Error("That image is over 8 MB. Please choose a smaller one.");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = prefix + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    const { error } = await db.storage.from(BUCKET).upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  // ---------- Auth ----------
  async function init() {
    if (!cfg.url || !cfg.anonKey || !window.supabase) {
      show(setupView);
      return;
    }
    db = window.supabase.createClient(cfg.url, cfg.anonKey);
    const { data } = await db.auth.getSession();
    session = data.session || null;
    db.auth.onAuthStateChange((event, s) => {
      session = s || null;
      if (event === "SIGNED_OUT") {
        loadedEditor = false;
        show(loginView);
      }
      if (event === "SIGNED_IN" && !loadedEditor) enterEditor();
    });
    if (session) enterEditor();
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
    const { error } = await db.auth.signInWithPassword({ email, password });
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
    await db.auth.signOut();
    loadedEditor = false;
    show(loginView);
  });

  // ---------- Tabs ----------
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanels = { text: document.getElementById("tab-text"), photos: document.getElementById("tab-photos"), gallery: document.getElementById("tab-gallery") };
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => {
        b.classList.remove("bg-espresso", "text-cream", "shadow-sm");
        b.classList.add("bg-white", "text-espresso", "border", "border-espresso/15");
      });
      btn.classList.add("bg-espresso", "text-cream", "shadow-sm");
      btn.classList.remove("bg-white", "text-espresso", "border", "border-espresso/15");
      Object.entries(tabPanels).forEach(([name, panel]) => panel.classList.toggle("hidden", name !== btn.dataset.tab));
    });
  });

  // ---------- Load data ----------
  async function enterEditor() {
    if (loadedEditor) return;
    loadedEditor = true;
    show(editorView);
    document.getElementById("user-email").textContent = session?.user?.email || "";
    try {
      const [{ data: rows, error }, res, sectionsRes] = await Promise.all([
        db.from("site_content").select("key,value"),
        fetch("index.html", { cache: "no-store" }),
        fetch("sections.html", { cache: "no-store" }),
      ]);
      if (error) throw error;
      content = {};
      (rows || []).forEach((row) => { content[row.key] = row.value; });

      if (!res.ok) throw new Error("Could not read index.html");
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const sectionsHtml = sectionsRes.ok ? await sectionsRes.text() : "";
      const extraDoc = new DOMParser().parseFromString(sectionsHtml, "text/html");

      textFields = [...doc.querySelectorAll("[data-edit]"), ...extraDoc.querySelectorAll("[data-edit]")].map((el) => ({
        key: el.dataset.edit,
        label: el.dataset.editLabel || el.dataset.edit,
        group: el.dataset.editGroup || "Page text",
        fallback: el.textContent.trim(),
      }));
      imageSlots = [...doc.querySelectorAll("[data-image]"), ...extraDoc.querySelectorAll("[data-image]")].map((el) => ({
        key: el.dataset.image,
        label: el.dataset.imageLabel || el.dataset.image,
        group: el.dataset.imageGroup || "Page photos",
        fallback: new URL(el.getAttribute("src") || "", location.href).href,
      }));

      renderTextForm();
      renderPhotoForm();
      await loadGallery();
    } catch (err) {
      console.error(err);
      toast("Could not load the editor: " + (err.message || err), "error");
    }
  }

  // ---------- Text tab: one card per page section, one Save button per field ----------
  function fieldValue(field) {
    return typeof content[field.key] === "string" ? content[field.key] : field.fallback;
  }

  function renderTextForm() {
    const groups = new Map();
    textFields.forEach((field) => {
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
        const seeLink = info.anchor
          ? `<a href="index.html${info.anchor}" target="_blank" rel="noopener" class="see-link shrink-0 inline-flex items-center gap-1 text-xs font-medium px-3 py-2 rounded-full bg-sand hover:bg-sand/70 transition-colors">See on site ↗</a>`
          : `<a href="index.html" target="_blank" rel="noopener" class="see-link shrink-0 inline-flex items-center gap-1 text-xs font-medium px-3 py-2 rounded-full bg-sand hover:bg-sand/70 transition-colors">See on site ↗</a>`;
        return `
            <div class="group-card bg-white border border-espresso/10 rounded-3xl p-5 sm:p-6 shadow-sm scroll-mt-24" id="group-${esc(slug(group))}">
              <div class="flex flex-wrap items-start justify-between gap-3 mb-1">
                <h2 class="font-serif font-bold text-xl text-espresso">${esc(group)}</h2>
                ${seeLink}
              </div>
              <p class="text-xs text-espresso-soft mb-5">${esc(info.where)}</p>
              <div class="space-y-5">
                ${fields.map((field) => {
                  const value = fieldValue(field);
                  const rows = value.length > 140 ? 4 : value.length > 70 ? 2 : 1;
                  return `
                    <div class="field" data-key="${esc(field.key)}">
                      <label for="text-${esc(field.key)}" class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">${esc(field.label)}</label>
                      <textarea id="text-${esc(field.key)}" data-key="${esc(field.key)}" rows="${rows}"
                        class="text-input w-full px-4 py-3 rounded-xl bg-white border border-espresso/15 text-sm text-espresso leading-relaxed focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel">${esc(value)}</textarea>
                      <div class="mt-2 flex flex-wrap items-center gap-2">
                        <button type="button" class="field-save px-4 py-2 rounded-xl bg-espresso text-cream text-xs font-medium hover:bg-espresso-mid transition-colors disabled:opacity-50" data-key="${esc(field.key)}" disabled>Save</button>
                        <span class="field-status text-xs text-espresso-soft" data-key="${esc(field.key)}"></span>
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
      const status = row.querySelector(".field-status");
      const key = row.dataset.key;
      const saved = ta.value;

      if (saved.length > 70) {
        ta.style.height = "auto";
        ta.style.height = ta.scrollHeight + "px";
      }

      ta.addEventListener("input", () => {
        ta.style.height = "auto";
        ta.style.height = ta.scrollHeight + "px";
        const changed = ta.value !== saved;
        btn.disabled = !changed;
        btn.textContent = changed ? "Save" : "Saved";
        status.textContent = changed ? "Not saved yet" : "";
        status.className = "field-status text-xs " + (changed ? "text-caramel-dark font-medium" : "text-espresso-soft");
      });

      btn.addEventListener("click", async () => {
        btn.disabled = true;
        btn.textContent = "Saving...";
        const now = new Date().toISOString();
        const value = ta.value;
        const { error } = await db.from("site_content").upsert({ key, value, updated_at: now }, { onConflict: "key" });
        if (error) {
          btn.textContent = "Save";
          btn.disabled = false;
          status.textContent = "";
          toast("Save failed: " + error.message, "error");
          return;
        }
        content[key] = value;
        btn.textContent = "Saved ✓";
        status.textContent = "Saved. The site shows this now.";
        status.className = "field-status text-xs text-green-700 font-medium";
        toast("Saved.");
      });
    });
  }

  // ---------- Page photos tab: each photo saves right away ----------
  function renderPhotoForm() {
    const container = document.getElementById("photo-form");
    container.innerHTML = imageSlots
      .map((slot) => {
        const current = content["image:" + slot.key];
        const preview = current || slot.fallback;
        const info = groupInfo(slot.group);
        return `
              <div class="bg-white border border-espresso/10 rounded-3xl overflow-hidden shadow-sm" data-slot="${esc(slot.key)}">
                <div class="aspect-[4/3] bg-sand overflow-hidden">
                  <img src="${esc(preview)}" alt="${esc(slot.label)}" class="w-full h-full object-cover" />
                </div>
                <div class="p-4">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid">${esc(slot.group)}</p>
                  <p class="font-serif font-bold text-lg text-espresso">${esc(slot.label)}</p>
                  <p class="mt-1 text-xs text-espresso-soft">${esc(info.where)}</p>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <label class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-espresso text-cream text-xs font-medium cursor-pointer hover:bg-espresso-mid transition-colors">
                      Replace photo
                      <input type="file" accept="image/*" class="slot-file hidden" data-slot="${esc(slot.key)}" />
                    </label>
                    <button type="button" class="slot-reset px-4 py-2.5 rounded-xl bg-sand text-espresso text-xs font-medium hover:bg-sand/70 transition-colors ${current ? "" : "hidden"}" data-slot="${esc(slot.key)}">Use original photo</button>
                  </div>
                  <p class="slot-status mt-2 text-xs text-espresso-soft"></p>
                </div>
              </div>`;
      })
      .join("");

    container.querySelectorAll(".slot-file").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const slotKey = input.dataset.slot;
        const card = container.querySelector(`[data-slot="${slotKey}"]`);
        const status = card ? card.querySelector(".slot-status") : null;
        if (status) status.textContent = "Uploading...";
        try {
          const oldUrl = content["image:" + slotKey];
          const url = await uploadImage(file, "slots");
          const { error } = await db.from("site_content").upsert(
            { key: "image:" + slotKey, value: url, updated_at: new Date().toISOString() },
            { onConflict: "key" }
          );
          if (error) throw error;
          content["image:" + slotKey] = url;
          if (oldUrl && oldUrl !== url) await removeOwnImage(oldUrl);
          renderPhotoForm();
          toast("Photo replaced. The site shows it now.");
        } catch (err) {
          if (status) status.textContent = "Failed: " + (err.message || err);
          toast("Upload failed: " + (err.message || err), "error");
        }
        input.value = "";
      });
    });

    container.querySelectorAll(".slot-reset").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const slotKey = btn.dataset.slot;
        btn.disabled = true;
        const oldUrl = content["image:" + slotKey];
        const { error } = await db.from("site_content").delete().eq("key", "image:" + slotKey);
        if (error) {
          btn.disabled = false;
          toast("Could not reset photo: " + error.message, "error");
          return;
        }
        delete content["image:" + slotKey];
        await removeOwnImage(oldUrl);
        renderPhotoForm();
        toast("Original photo restored. The site shows it now.");
      });
    });
  }

  // ---------- Gallery tab: each item saves on its own ----------
  function styleFor(category) {
    if (category === "Coffee & Drinks") return { dark_card: true, icon_type: "coffee" };
    if (category === "Pastries & Cakes") return { dark_card: false, icon_type: "cake" };
    return { dark_card: false, icon_type: "pastry" };
  }

  async function loadGallery() {
    const { data, error } = await db.from("portfolio_items").select("*").order("sort_order", { ascending: true });
    if (error) {
      toast("Could not load gallery: " + error.message, "error");
      galleryItems = [];
    } else {
      galleryItems = data || [];
    }
    renderGalleryList();
  }

  function renderGalleryList() {
    const list = document.getElementById("gallery-list");
    if (!galleryItems.length) {
      list.innerHTML = `<p class="text-sm text-espresso-soft bg-white border border-espresso/10 rounded-3xl p-6 text-center">The gallery is empty. Add an item above.</p>`;
      return;
    }
    list.innerHTML = galleryItems
      .map((item, index) => `
            <div class="gallery-card bg-white border border-espresso/10 rounded-3xl overflow-hidden shadow-sm" data-id="${esc(item.id)}">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-0">
                <div class="bg-sand min-h-44 sm:min-h-full overflow-hidden">
                  ${item.image_url
                    ? `<img src="${esc(item.image_url)}" alt="${esc(item.title)}" class="w-full h-full object-cover" />`
                    : `<div class="w-full h-full min-h-44 flex items-center justify-center text-xs text-espresso-soft">No photo</div>`}
                </div>
                <div class="sm:col-span-2 p-5 space-y-3">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid">Item ${index + 1} of ${galleryItems.length} in the gallery</p>
                    <div class="flex items-center gap-1.5">
                      <button type="button" class="g-up px-3 py-1.5 rounded-lg bg-sand text-xs font-medium hover:bg-sand/70 disabled:opacity-40" data-id="${esc(item.id)}" ${index === 0 ? "disabled" : ""}>Move up</button>
                      <button type="button" class="g-down px-3 py-1.5 rounded-lg bg-sand text-xs font-medium hover:bg-sand/70 disabled:opacity-40" data-id="${esc(item.id)}" ${index === galleryItems.length - 1 ? "disabled" : ""}>Move down</button>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">Title</label>
                      <input type="text" class="g-title w-full px-4 py-2.5 rounded-xl bg-white border border-espresso/15 text-sm focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel" value="${esc(item.title)}" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">Category (which filter tab it shows under)</label>
                      <select class="g-category w-full px-4 py-2.5 rounded-xl bg-white border border-espresso/15 text-sm focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel">
                        ${CATEGORIES.map((c) => `<option value="${esc(c)}" ${item.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">Short text (shows on the gallery card)</label>
                    <textarea class="g-short w-full px-4 py-2.5 rounded-xl bg-white border border-espresso/15 text-sm focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel" rows="2">${esc(item.short_desc)}</textarea>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">Full text (shows when someone taps the "+")</label>
                    <textarea class="g-full w-full px-4 py-2.5 rounded-xl bg-white border border-espresso/15 text-sm focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel" rows="2">${esc(item.full_desc)}</textarea>
                  </div>
                  <div class="flex flex-wrap items-center gap-2 pt-1">
                    <label class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-sand text-espresso text-xs font-medium cursor-pointer hover:bg-sand/70 transition-colors">
                      Change photo
                      <input type="file" accept="image/*" class="g-file hidden" />
                    </label>
                    <button type="button" class="g-save px-4 py-2.5 rounded-xl bg-espresso text-cream text-xs font-medium hover:bg-espresso-mid transition-colors disabled:opacity-60">Save item</button>
                    <button type="button" class="g-delete px-4 py-2.5 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-medium hover:bg-red-100 transition-colors">Remove</button>
                    <span class="g-status text-xs text-espresso-soft"></span>
                  </div>
                </div>
              </div>
            </div>`)
      .join("");

    list.querySelectorAll(".gallery-card").forEach((card) => {
      const id = card.dataset.id;
      const status = card.querySelector(".g-status");

      card.querySelector(".g-file").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        status.textContent = "Uploading photo...";
        try {
          const url = await uploadImage(file, "gallery");
          const item = galleryItems.find((i) => i.id === id);
          if (item) {
            const oldUrl = item.image_url;
            item.image_url = url;
            const { error } = await db.from("portfolio_items").update({ image_url: url }).eq("id", id);
            if (error) {
              item.image_url = oldUrl;
              throw error;
            }
            if (oldUrl && oldUrl !== url) await removeOwnImage(oldUrl);
          }
          const img = card.querySelector("img");
          if (img) img.src = url;
          else renderGalleryList();
          status.textContent = "Photo saved.";
          toast("Photo saved.");
        } catch (err) {
          status.textContent = "";
          toast("Upload failed: " + (err.message || err), "error");
        }
        e.target.value = "";
      });

      card.querySelector(".g-save").addEventListener("click", async () => {
        const item = galleryItems.find((i) => i.id === id);
        if (!item) return;
        const title = card.querySelector(".g-title").value.trim();
        if (!title) {
          toast("A gallery item needs a title.", "error");
          return;
        }
        const category = card.querySelector(".g-category").value;
        const style = styleFor(category);
        const payload = {
          title,
          category,
          short_desc: card.querySelector(".g-short").value.trim(),
          full_desc: card.querySelector(".g-full").value.trim(),
          image_url: item.image_url || "",
          dark_card: style.dark_card,
          icon_type: style.icon_type,
        };
        const btn = card.querySelector(".g-save");
        btn.disabled = true;
        btn.textContent = "Saving...";
        const { error } = await db.from("portfolio_items").update(payload).eq("id", id);
        btn.disabled = false;
        btn.textContent = "Save item";
        if (error) {
          status.textContent = "";
          toast("Save failed: " + error.message, "error");
          return;
        }
        Object.assign(item, payload);
        status.textContent = "Saved.";
        toast("Gallery item saved.");
      });

      card.querySelector(".g-delete").addEventListener("click", async () => {
        const item = galleryItems.find((i) => i.id === id);
        if (!item) return;
        if (!confirm(`Remove "${item.title}" from the gallery?`)) return;
        const { error } = await db.from("portfolio_items").delete().eq("id", id);
        if (error) {
          toast("Remove failed: " + error.message, "error");
          return;
        }
        await removeOwnImage(item.image_url);
        galleryItems = galleryItems.filter((i) => i.id !== id);
        await persistOrder();
        renderGalleryList();
        toast("Item removed.");
      });

      card.querySelector(".g-up").addEventListener("click", () => moveItem(id, -1));
      card.querySelector(".g-down").addEventListener("click", () => moveItem(id, 1));
    });
  }

  async function persistOrder() {
    const updates = galleryItems.map((item, index) =>
      db.from("portfolio_items").update({ sort_order: index }).eq("id", item.id)
    );
    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed) toast("Could not save order: " + failed.error.message, "error");
  }

  async function moveItem(id, direction) {
    const index = galleryItems.findIndex((i) => i.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= galleryItems.length) return;
    const [item] = galleryItems.splice(index, 1);
    galleryItems.splice(target, 0, item);
    renderGalleryList();
    await persistOrder();
  }

  document.getElementById("add-item-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("new-title").value.trim();
    const category = document.getElementById("new-category").value;
    const photo = document.getElementById("new-photo").files[0];
    if (!title) {
      toast("Enter a title for the new item.", "error");
      return;
    }
    const btn = document.getElementById("add-item-btn");
    btn.disabled = true;
    btn.textContent = "Adding...";
    try {
      let imageUrl = "";
      if (photo) imageUrl = await uploadImage(photo, "gallery");
      const style = styleFor(category);
      const maxOrder = galleryItems.reduce((max, i) => Math.max(max, Number(i.sort_order) || 0), -1);
      const row = {
        id: newId(),
        sort_order: maxOrder + 1,
        title,
        category,
        short_desc: document.getElementById("new-short").value.trim(),
        full_desc: document.getElementById("new-full").value.trim(),
        image_url: imageUrl,
        dark_card: style.dark_card,
        icon_type: style.icon_type,
      };
      const { error } = await db.from("portfolio_items").insert(row);
      if (error) throw error;
      galleryItems.push(row);
      e.target.reset();
      renderGalleryList();
      toast("Gallery item added.");
    } catch (err) {
      toast("Could not add item: " + (err.message || err), "error");
    }
    btn.disabled = false;
    btn.textContent = "Add gallery item";
  });

  init();
})();
