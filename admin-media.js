// Site editor: Photos, Videos and Gallery tabs.
(() => {
  const A = window.A;
  const { esc, state, toast } = A;
  const CATEGORIES = ["Coffee & Drinks", "Pastries & Cakes", "Ann at Work"];

  // ---------- Photos tab ----------
  function renderPhotos() {
    const container = document.getElementById("photo-form");
    container.innerHTML = state.imageSlots
      .map((slot) => {
        const current = state.content["image:" + slot.key];
        const preview = current || slot.fallback;
        const info = A.groupInfo(slot.group);
        const alt = typeof state.content["alt:" + slot.key] === "string" ? state.content["alt:" + slot.key] : slot.fallbackAlt;
        return `
              <div class="bg-white border border-espresso/10 rounded-3xl overflow-hidden shadow-sm" data-slot="${esc(slot.key)}">
                <div class="aspect-[4/3] bg-sand overflow-hidden">
                  <img src="${esc(preview)}" alt="${esc(alt)}" loading="lazy" class="w-full h-full object-cover" />
                </div>
                <div class="p-4">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid">${esc(slot.group)}</p>
                  <p class="font-serif font-bold text-lg text-espresso">${esc(slot.label)}</p>
                  <p class="mt-1 text-xs text-espresso-soft">${esc(info.where)}</p>
                  <div class="mt-3">
                    <label class="block text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid mb-1.5">Photo description (for Google and screen readers)</label>
                    <div class="flex flex-wrap items-center gap-2">
                      <input type="text" class="photo-alt flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-espresso/15 text-sm focus:outline-none focus:ring-2 focus:ring-caramel/60 focus:border-caramel" value="${esc(alt)}" />
                      <button type="button" class="alt-save px-3 py-2 rounded-xl bg-sand text-espresso text-xs font-medium hover:bg-sand/70 transition-colors disabled:opacity-50" disabled>Save</button>
                    </div>
                    <p class="alt-status mt-1 text-xs text-espresso-soft"></p>
                  </div>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <label class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-espresso text-cream text-xs font-medium cursor-pointer hover:bg-espresso-mid transition-colors">
                      Replace photo
                      <input type="file" accept="image/*" class="slot-file hidden" data-slot="${esc(slot.key)}" />
                    </label>
                    <button type="button" class="slot-reset px-4 py-2.5 rounded-xl bg-sand text-espresso text-xs font-medium hover:bg-sand/70 transition-colors ${current ? "" : "hidden"}">Use original photo</button>
                  </div>
                  <p class="slot-status mt-2 text-xs text-espresso-soft"></p>
                </div>
              </div>`;
      })
      .join("");

    container.querySelectorAll(":scope > [data-slot]").forEach((card) => {
      const slotKey = card.dataset.slot;
      const slot = state.imageSlots.find((s) => s.key === slotKey);
      const status = card.querySelector(".slot-status");

      // Photo description (alt text)
      const altInput = card.querySelector(".photo-alt");
      const altBtn = card.querySelector(".alt-save");
      const altStatus = card.querySelector(".alt-status");
      const altSaved = altInput.value;
      altInput.addEventListener("input", () => {
        const changed = altInput.value !== altSaved;
        altBtn.disabled = !changed;
        altBtn.textContent = changed ? "Save" : "Saved";
        altStatus.textContent = "";
      });
      altBtn.addEventListener("click", async () => {
        const value = altInput.value.trim();
        altBtn.disabled = true;
        altBtn.textContent = "Saving...";
        const error = value ? await A.saveContent("alt:" + slotKey, value) : await A.deleteContent("alt:" + slotKey);
        if (error) {
          altBtn.disabled = false;
          altBtn.textContent = "Save";
          toast("Save failed: " + error.message, "error");
          return;
        }
        altBtn.textContent = "Saved ✓";
        altStatus.textContent = value ? "Saved." : "Original description restored.";
        altStatus.className = "alt-status mt-1 text-xs text-green-700 font-medium";
        const img = card.querySelector("img");
        if (img) img.alt = value || (slot ? slot.fallbackAlt : "");
        renderPhotos();
        toast("Photo description saved.");
      });

      // Replace photo
      card.querySelector(".slot-file").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        status.textContent = "Uploading...";
        try {
          const oldUrl = state.content["image:" + slotKey];
          const url = await A.uploadFile(file, "slots", "image");
          const error = await A.saveContent("image:" + slotKey, url);
          if (error) throw error;
          if (oldUrl && oldUrl !== url) await A.removeOwnFile(oldUrl);
          renderPhotos();
          toast("Photo replaced. The site shows it now.");
        } catch (err) {
          status.textContent = "Failed: " + (err.message || err);
          toast("Upload failed: " + (err.message || err), "error");
          e.target.value = "";
        }
      });

      // Reset to original photo
      card.querySelector(".slot-reset").addEventListener("click", async () => {
        const btn = card.querySelector(".slot-reset");
        btn.disabled = true;
        const oldUrl = state.content["image:" + slotKey];
        const error = await A.deleteContent("image:" + slotKey);
        if (error) {
          btn.disabled = false;
          toast("Could not reset photo: " + error.message, "error");
          return;
        }
        await A.removeOwnFile(oldUrl);
        renderPhotos();
        toast("Original photo restored. The site shows it now.");
      });
    });
  }

  // ---------- Videos tab section (inside Photos & videos) ----------
  function renderVideos() {
    const container = document.getElementById("video-form");
    if (!container) return;
    container.innerHTML = state.videoSlots
      .map((slot) => {
        const current = state.content["video:" + slot.key];
        const src = current || slot.fallback;
        const info = A.groupInfo(slot.group);
        return `
              <div class="bg-white border border-espresso/10 rounded-3xl overflow-hidden shadow-sm" data-video-slot="${esc(slot.key)}">
                <div class="bg-espresso aspect-[16/9]">
                  <video src="${esc(src)}" controls playsinline preload="metadata" class="w-full h-full object-cover"></video>
                </div>
                <div class="p-4">
                  <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid">${esc(slot.group)}</p>
                  <p class="font-serif font-bold text-lg text-espresso">${esc(slot.label)}</p>
                  <p class="mt-1 text-xs text-espresso-soft">${esc(info.where)} Use an MP4 file under 45 MB.</p>
                  <div class="mt-3 flex flex-wrap items-center gap-2">
                    <label class="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-espresso text-cream text-xs font-medium cursor-pointer hover:bg-espresso-mid transition-colors">
                      Replace video
                      <input type="file" accept="video/*" class="video-file hidden" />
                    </label>
                    <button type="button" class="video-reset px-4 py-2.5 rounded-xl bg-sand text-espresso text-xs font-medium hover:bg-sand/70 transition-colors ${current ? "" : "hidden"}">Use original video</button>
                  </div>
                  <p class="video-status mt-2 text-xs text-espresso-soft"></p>
                </div>
              </div>`;
      })
      .join("");

    container.querySelectorAll("[data-video-slot]").forEach((card) => {
      const slotKey = card.dataset.videoSlot;
      const status = card.querySelector(".video-status");

      card.querySelector(".video-file").addEventListener("change", async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        status.textContent = "Uploading video... This can take a minute.";
        try {
          const oldUrl = state.content["video:" + slotKey];
          const url = await A.uploadFile(file, "videos", "video");
          const error = await A.saveContent("video:" + slotKey, url);
          if (error) throw error;
          if (oldUrl && oldUrl !== url) await A.removeOwnFile(oldUrl);
          renderVideos();
          toast("Video replaced. The site shows it now.");
        } catch (err) {
          status.textContent = "Failed: " + (err.message || err);
          toast("Upload failed: " + (err.message || err), "error");
          e.target.value = "";
        }
      });

      card.querySelector(".video-reset").addEventListener("click", async () => {
        const btn = card.querySelector(".video-reset");
        btn.disabled = true;
        const oldUrl = state.content["video:" + slotKey];
        const error = await A.deleteContent("video:" + slotKey);
        if (error) {
          btn.disabled = false;
          toast("Could not reset video: " + error.message, "error");
          return;
        }
        await A.removeOwnFile(oldUrl);
        renderVideos();
        toast("Original video restored. The site shows it now.");
      });
    });
  }

  // ---------- Gallery tab ----------
  function styleFor(category) {
    if (category === "Coffee & Drinks") return { dark_card: true, icon_type: "coffee" };
    if (category === "Pastries & Cakes") return { dark_card: false, icon_type: "cake" };
    return { dark_card: false, icon_type: "pastry" };
  }

  async function loadGallery() {
    const { data, error } = await state.db.from("portfolio_items").select("*").order("sort_order", { ascending: true });
    if (error) {
      toast("Could not load gallery: " + error.message, "error");
      state.galleryItems = [];
    } else {
      state.galleryItems = data || [];
    }
    renderGalleryList();
  }

  function renderGalleryList() {
    const items = state.galleryItems;
    const list = document.getElementById("gallery-list");
    if (!items.length) {
      list.innerHTML = `<p class="text-sm text-espresso-soft bg-white border border-espresso/10 rounded-3xl p-6 text-center">The gallery is empty. Add an item above.</p>`;
      return;
    }
    list.innerHTML = items
      .map((item, index) => `
            <div class="gallery-card bg-white border border-espresso/10 rounded-3xl overflow-hidden shadow-sm" data-id="${esc(item.id)}">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-0">
                <div class="bg-sand min-h-44 sm:min-h-full overflow-hidden">
                  ${item.image_url
                    ? `<img src="${esc(item.image_url)}" alt="${esc(item.title)}" loading="lazy" class="w-full h-full object-cover" />`
                    : `<div class="w-full h-full min-h-44 flex items-center justify-center text-xs text-espresso-soft">No photo</div>`}
                </div>
                <div class="sm:col-span-2 p-5 space-y-3">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <p class="text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-mid">Item ${index + 1} of ${items.length} in the gallery</p>
                    <div class="flex items-center gap-1.5">
                      <button type="button" class="g-up px-3 py-1.5 rounded-lg bg-sand text-xs font-medium hover:bg-sand/70 disabled:opacity-40" data-id="${esc(item.id)}" ${index === 0 ? "disabled" : ""}>Move up</button>
                      <button type="button" class="g-down px-3 py-1.5 rounded-lg bg-sand text-xs font-medium hover:bg-sand/70 disabled:opacity-40" data-id="${esc(item.id)}" ${index === items.length - 1 ? "disabled" : ""}>Move down</button>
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
          const url = await A.uploadFile(file, "gallery", "image");
          const item = items.find((i) => i.id === id);
          if (item) {
            const oldUrl = item.image_url;
            item.image_url = url;
            const { error } = await state.db.from("portfolio_items").update({ image_url: url }).eq("id", id);
            if (error) {
              item.image_url = oldUrl;
              throw error;
            }
            if (oldUrl && oldUrl !== url) await A.removeOwnFile(oldUrl);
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
        const item = items.find((i) => i.id === id);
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
        A.setBusy(btn, true);
        const { error } = await state.db.from("portfolio_items").update(payload).eq("id", id);
        A.setBusy(btn, false, "Save item");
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
        const item = items.find((i) => i.id === id);
        if (!item) return;
        if (!confirm(`Remove "${item.title}" from the gallery?`)) return;
        const { error } = await state.db.from("portfolio_items").delete().eq("id", id);
        if (error) {
          toast("Remove failed: " + error.message, "error");
          return;
        }
        await A.removeOwnFile(item.image_url);
        state.galleryItems = items.filter((i) => i.id !== id);
        await persistOrder();
        renderGalleryList();
        toast("Item removed.");
      });

      card.querySelector(".g-up").addEventListener("click", () => moveItem(id, -1));
      card.querySelector(".g-down").addEventListener("click", () => moveItem(id, 1));
    });
  }

  async function persistOrder() {
    const updates = state.galleryItems.map((item, index) =>
      state.db.from("portfolio_items").update({ sort_order: index }).eq("id", item.id)
    );
    const results = await Promise.all(updates);
    const failed = results.find((r) => r.error);
    if (failed) toast("Could not save order: " + failed.error.message, "error");
  }

  async function moveItem(id, direction) {
    const items = state.galleryItems;
    const index = items.findIndex((i) => i.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= items.length) return;
    const [item] = items.splice(index, 1);
    items.splice(target, 0, item);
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
    A.setBusy(btn, true, "Adding...");
    try {
      let imageUrl = "";
      if (photo) imageUrl = await A.uploadFile(photo, "gallery", "image");
      const style = styleFor(category);
      const maxOrder = state.galleryItems.reduce((max, i) => Math.max(max, Number(i.sort_order) || 0), -1);
      const row = {
        id: A.newId(),
        sort_order: maxOrder + 1,
        title,
        category,
        short_desc: document.getElementById("new-short").value.trim(),
        full_desc: document.getElementById("new-full").value.trim(),
        image_url: imageUrl,
        dark_card: style.dark_card,
        icon_type: style.icon_type,
      };
      const { error } = await state.db.from("portfolio_items").insert(row);
      if (error) throw error;
      state.galleryItems.push(row);
      e.target.reset();
      renderGalleryList();
      toast("Gallery item added.");
    } catch (err) {
      toast("Could not add item: " + (err.message || err), "error");
    }
    A.setBusy(btn, false, "Add gallery item");
  });

  A.renderPhotos = renderPhotos;
  A.renderVideos = renderVideos;
  A.loadGallery = loadGallery;
})();
