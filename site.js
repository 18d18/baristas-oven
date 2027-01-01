(async () => {
  // Load the lower page sections (waitlist, footer, popup) into the page
  try {
    const sectionsRes = await fetch("sections.html", { cache: "no-store" });
    if (sectionsRes.ok) {
      const tpl = document.createElement("template");
      tpl.innerHTML = await sectionsRes.text();
      const mainEl = document.querySelector("main");
      const after = [];
      [...tpl.content.children].forEach((node) => {
        if (node.tagName === "SECTION" && mainEl) mainEl.appendChild(node);
        else after.push(node);
      });
      const anchor = document.querySelector('script[src="site.js"]');
      after.forEach((node) => {
        if (anchor) anchor.parentNode.insertBefore(node, anchor);
        else document.body.appendChild(node);
      });
    }
  } catch (err) {
    console.warn("Could not load sections.html", err);
  }

  // One shared Supabase client for content, gallery and the waitlist form.
  let db = null;
  function getDb() {
    if (db) return db;
    const cfg = window.SUPABASE_CONFIG || {};
    if (!cfg.url || !cfg.anonKey || !window.supabase) return null;
    db = window.supabase.createClient(cfg.url, cfg.anonKey);
    return db;
  }

  // Portfolio Gallery Data (defaults; saved gallery items in Supabase replace these)
  let PORTFOLIO_ITEMS = [
    // Coffee & Drinks
    {
      id: "mocha",
      title: "Mocha",
      category: "Coffee & Drinks",
      shortDesc: "Rich espresso blended with chocolate and topped with silky latte art.",
      fullDesc: "Balanced 18g–20g espresso shot swirled with smooth dark chocolate and steamed milk microfoam for a velvety finish.",
      image: "images/latte-images/mocha.jpeg",
      bgClass: "from-[#492D20] via-[#351F15] to-[#24130D]",
      darkCard: true,
      iconType: "coffee",
    },
    {
      id: "oreo-milkshake",
      title: "Oreo Milkshake",
      category: "Coffee & Drinks",
      shortDesc: "Creamy blended milkshake loaded with crushed Oreo cookies.",
      fullDesc: "Cold, thick, and indulgent — a café favorite blended smooth with cookies and finished with extra crumble on top.",
      image: "images/latte-images/oreo-milkshake.jpeg",
      bgClass: "from-[#5A392B] via-[#3D2318] to-[#2E1A12]",
      darkCard: true,
      iconType: "coffee",
    },
    {
      id: "strawberry-ice-tea",
      title: "Strawberry Iced Tea",
      category: "Coffee & Drinks",
      shortDesc: "Refreshing chilled iced tea infused with sweet strawberry notes.",
      fullDesc: "Bright, crisp, and lightly sweetened — brewed fresh and poured over ice with a mint garnish for warm Nairobi afternoons.",
      image: "images/latte-images/strawberry-ice-tea.jpeg",
      bgClass: "from-[#6E3B2B] via-[#4A2C1A] to-[#3B2314]",
      darkCard: true,
      iconType: "coffee",
    },
    // Pastries & Cakes
    {
      id: "cinnamon-rolls",
      title: "Warm Cinnamon Rolls",
      category: "Pastries & Cakes",
      shortDesc: "Pillow-soft enriched dough swirled with spiced brown sugar and glaze.",
      fullDesc: "Hand-rolled from enriched brioche-style dough, generously layered with cinnamon-brown sugar butter, and baked until lightly golden.",
      image: "images/pastry-and-baking-images/cinnamon-rolls.jpeg",
      bgClass: "from-[#EDE3D5] via-[#E4D5C1] to-[#D8C2A6]",
      iconType: "pastry",
    },
    {
      id: "classic-iced-cake",
      title: "Classic Iced Cake",
      category: "Pastries & Cakes",
      shortDesc: "Moist celebration sponge finished with smooth piped icing.",
      fullDesc: "Decorated with balanced sweetness, clean borders, and thoughtful lettering tailored for birthdays and special milestones.",
      image: "images/pastry-and-baking-images/classic-iced-cake.jpeg",
      bgClass: "from-[#F2EAE0] via-[#E8DAC8] to-[#DBC6AB]",
      iconType: "cake",
    },
    {
      id: "marble-cake",
      title: "Marble Cake",
      category: "Pastries & Cakes",
      shortDesc: "Soft swirled loaf combining rich flavor layers in every slice.",
      fullDesc: "Tender crumb baked to an even rise with beautiful marbled swirls — ideal alongside a hot cup of espresso or cappuccino.",
      image: "images/pastry-and-baking-images/marble-cake.jpeg",
      bgClass: "from-[#EDE3D5] via-[#E4D5C1] to-[#D8C2A6]",
      iconType: "cake",
    },
    {
      id: "cake-pieces",
      title: "Cake Pieces",
      category: "Pastries & Cakes",
      shortDesc: "Freshly sliced tray of colorful marbled cake squares.",
      fullDesc: "Portioned cleanly for tea time, events, and tasting boxes so every bite delivers soft, balanced sponge.",
      image: "images/pastry-and-baking-images/cake-pieces.jpeg",
      bgClass: "from-[#F2EAE0] via-[#E8DAC8] to-[#DBC6AB]",
      iconType: "cake",
    },
    {
      id: "cookies",
      title: "Freshly Baked Cookies",
      category: "Pastries & Cakes",
      shortDesc: "Golden-baked cookies with crisp edges and soft centers.",
      fullDesc: "Small-batch tray baked evenly for a comforting crunch and warm aroma straight from the oven.",
      image: "images/pastry-and-baking-images/cookies.jpeg",
      bgClass: "from-[#EDE3D5] via-[#E4D5C1] to-[#D8C2A6]",
      iconType: "pastry",
    },
    // Ann at Work
    {
      id: "ann-baking",
      title: "Baking",
      category: "Ann at Work",
      shortDesc: "Fresh tray of golden soft buns straight out of the oven.",
      fullDesc: "Capturing the joy of baking — presenting a full batch of evenly baked, fluffy buns during pastry training.",
      image: "images/Ann-images/brushing.jpeg",
      bgClass: "from-[#F2EAE0] via-[#E8DAC8] to-[#DBC6AB]",
      iconType: "pastry",
    },
    {
      id: "ann-brushing-buns",
      title: "Brushing Buns",
      category: "Ann at Work",
      shortDesc: "Finishing warm buns with a glossy glaze by hand.",
      fullDesc: "Attention to detail at every step — brushing freshly baked buns so they come out soft, fragrant, and golden.",
      image: "images/Ann-images/Ann-brushing-buns.jpeg",
      bgClass: "from-[#EDE3D5] via-[#E4D5C1] to-[#D8C2A6]",
      iconType: "pastry",
    },
    {
      id: "ann-coffee-making",
      title: "Making Coffee",
      category: "Ann at Work",
      shortDesc: "Free-pouring silky microfoam into a freshly pulled espresso.",
      fullDesc: "Focused precision behind the espresso bar, controlling pitcher angle and flow rate for clean latte art.",
      image: "images/Ann-images/Ann-coffee-making.jpeg",
      bgClass: "from-[#492D20] via-[#351F15] to-[#24130D]",
      darkCard: true,
      iconType: "coffee",
    },
    {
      id: "ann-in-baking-gown",
      title: "In Baking Gown",
      category: "Ann at Work",
      shortDesc: "Ready in chef whites during pastry & baking training.",
      fullDesc: "Formal pastry fundamentals trained at Beacon Institute — combining kitchen discipline with creative flair.",
      image: "images/Ann-images/Ann-in-baking-gown.jpeg",
      bgClass: "from-[#F2EAE0] via-[#E8DAC8] to-[#DBC6AB]",
      iconType: "cake",
    },
    {
      id: "ann-barista-bar",
      title: "At the Barista Bar",
      category: "Ann at Work",
      shortDesc: "All smiles behind the coffee bar preparing daily pours.",
      fullDesc: "Hospitality meets craft — welcoming every guest with warmth, energy, and a well-crafted cup.",
      image: "images/Ann-images/Ann-smiling-while-at-barista-bar-section.jpeg",
      bgClass: "from-[#5A392B] via-[#3D2318] to-[#2E1A12]",
      darkCard: true,
      iconType: "coffee",
    },
  ];

  function getIconSvg(type, isDark) {
    const strokeColor = isDark ? "text-caramel-light" : "text-caramel";
    if (type === "coffee") {
      return `<svg class="w-8 h-8 ${strokeColor}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>`;
    }
    if (type === "cake") {
      return `<svg class="w-8 h-8 ${strokeColor}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/></svg>`;
    }
    return `<svg class="w-8 h-8 ${strokeColor}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 13.11l5.79-3.21c1.89-1.05 4.79 1.78 3.71 3.71l-3.22 5.81C8.8 23.16.79 15.23 4.6 13.11Z"/><path d="M10.5 9.5 14 4.2a2.5 2.5 0 0 1 3.9-.1c1.3 1.3 1.2 3.3-.2 4.5L13 13"/><path d="M14.5 13.5 19.8 17a2.5 2.5 0 0 1-.1 3.9c-1.3 1.3-3.3 1.2-4.5-.2L11 16"/></svg>`;
  }

  const galleryGrid = document.getElementById("gallery-grid");
  const filterButtons = document.querySelectorAll(".filter-btn");
  let currentFilter = "All";

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function renderGallery(activeFilter) {
    const filtered =
      activeFilter === "All"
        ? PORTFOLIO_ITEMS
        : PORTFOLIO_ITEMS.filter((item) => item.category === activeFilter);

    if (!filtered.length) {
      galleryGrid.innerHTML = `<p class="sm:col-span-2 lg:col-span-3 text-center text-sm text-espresso-soft">No gallery items in this category yet.</p>`;
    } else {
      galleryGrid.innerHTML = filtered
        .map(
          (item) => `
      <article class="bg-white rounded-3xl overflow-hidden border border-espresso/10 shadow-sm hover:shadow-md transition-shadow flex flex-col">
        <div class="relative h-56 w-full bg-gradient-to-br ${item.bgClass} placeholder-pattern flex flex-col items-center justify-center p-4 text-center overflow-hidden">
          <img
            src="${esc(item.image)}"
            alt="${esc(item.alt || item.title)}"
            loading="lazy"
            decoding="async"
            class="absolute inset-0 w-full h-full object-cover"
            onerror="this.style.display='none'"
          />
          ${item.category !== "Ann at Work" ? `<span class="relative z-10 absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-cream/95 text-espresso text-[11px] font-medium shadow-xs">${esc(item.category)}</span>` : ""}
          <div class="w-14 h-14 rounded-2xl ${item.darkCard ? "bg-cream/10 border-cream/20" : "bg-cream/85 border-caramel/30"} border flex items-center justify-center shadow-sm">
            ${getIconSvg(item.iconType, item.darkCard)}
          </div>
        </div>
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="font-serif font-bold text-xl text-caramel-dark leading-snug">${esc(item.title)}</h3>
              <p class="mt-1.5 text-sm text-espresso-soft leading-relaxed">${esc(item.shortDesc)}</p>
            </div>
            <button
              type="button"
              data-id="${esc(item.id)}"
              aria-label="View details for ${esc(item.title)}"
              class="detail-btn shrink-0 w-9 h-9 rounded-full bg-espresso text-cream flex items-center justify-center text-lg font-light hover:bg-caramel hover:text-espresso transition-colors shadow-sm"
            >
              +
            </button>
          </div>
        </div>
      </article>
    `
        )
        .join("");
    }

    // Attach detail modal triggers
    document.querySelectorAll(".detail-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = PORTFOLIO_ITEMS.find((i) => i.id === btn.dataset.id);
        if (item) openModal(item);
      });
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => {
        b.classList.remove("bg-espresso", "text-cream", "shadow-sm");
        b.classList.add("bg-cream", "text-espresso", "border", "border-espresso/15");
      });
      btn.classList.remove("bg-cream", "text-espresso", "border", "border-espresso/15");
      btn.classList.add("bg-espresso", "text-cream", "shadow-sm");
      currentFilter = btn.dataset.filter;
      renderGallery(currentFilter);
    });
  });

  // Modal Logic
  const modal = document.getElementById("detail-modal");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalImageArea = document.getElementById("modal-image-area");
  const modalCategory = document.getElementById("modal-category");
  const modalTitle = document.getElementById("modal-title");
  const modalDesc = document.getElementById("modal-description");
  const modalPreorderLink = document.getElementById("modal-preorder-link");

  function openModal(item) {
    modalImageArea.className = `relative h-64 w-full bg-gradient-to-br ${item.bgClass} placeholder-pattern flex flex-col items-center justify-center p-6 text-center overflow-hidden`;
    modalImageArea.innerHTML = `
      <img
        src="${esc(item.image)}"
        alt="${esc(item.alt || item.title)}"
        class="absolute inset-0 w-full h-full object-cover"
        onerror="this.style.display='none'"
      />
      <div class="w-16 h-16 rounded-2xl ${item.darkCard ? "bg-cream/10 border-cream/20" : "bg-cream/90 border-caramel/30"} border flex items-center justify-center shadow-sm">
        ${getIconSvg(item.iconType, item.darkCard)}
      </div>
    `;
    modalCategory.textContent = item.category;
    modalTitle.textContent = item.title;
    modalDesc.textContent = item.fullDesc;
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.classList.remove("flex");
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  modalCloseBtn.addEventListener("click", closeModal);
  modalPreorderLink.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Waitlist Form Handling: saves each sign-up to Supabase.
  const waitlistForm = document.getElementById("waitlist-form");
  const waitlistSuccess = document.getElementById("waitlist-success");
  const waitlistSuccessText = document.getElementById("waitlist-success-text");
  const waitlistError = document.getElementById("waitlist-error");
  const waitlistSubmit = document.getElementById("waitlist-submit");

  function showWaitlistSuccess(name, interest) {
    waitlistSuccessText.textContent = `Thanks, ${name}! We've noted your interest in ${interest} and will reach out as soon as orders open in Nairobi.`;
    waitlistForm.classList.add("hidden");
    waitlistSuccess.classList.remove("hidden");
  }

  waitlistForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("wl-name").value.trim();
    const contact = document.getElementById("wl-contact").value.trim();
    const interest = document.getElementById("wl-interest").value;
    const trap = document.getElementById("wl-website").value;
    waitlistError.classList.add("hidden");

    // Hidden field filled in: treat as a bot and stop quietly.
    if (trap) return;

    if (!name || !contact) {
      waitlistError.textContent = "Please add your name and your email or WhatsApp number.";
      waitlistError.classList.remove("hidden");
      return;
    }

    const client = getDb();
    if (!client) {
      showWaitlistSuccess(name, interest);
      return;
    }

    waitlistSubmit.disabled = true;
    try {
      const { error } = await client.from("waitlist_signups").insert({ name, contact, interest });
      if (error) throw error;
      showWaitlistSuccess(name, interest);
    } catch (err) {
      console.warn("Could not save waitlist sign-up:", err);
      waitlistError.textContent = "Could not send your details. Please try again in a moment.";
      waitlistError.classList.remove("hidden");
    }
    waitlistSubmit.disabled = false;
  });

  // Floating WhatsApp button, shown only when Ann sets a number in the editor.
  function addWhatsappButton(number) {
    const digits = String(number || "").replace(/[^0-9]/g, "");
    if (digits.length < 9 || document.getElementById("whatsapp-float")) return;
    const a = document.createElement("a");
    a.id = "whatsapp-float";
    a.href = "https://wa.me/" + digits + "?text=" + encodeURIComponent("Hello Ann, I would like to ask about The Barista's Oven.");
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", "Chat on WhatsApp");
    a.className = "fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-white px-4 py-3 text-sm font-semibold shadow-lg hover:brightness-95 transition";
    a.innerHTML = `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.83 14.09c-.25.7-1.45 1.34-2 1.4-.55.06-1.07.26-3.61-.75-3.07-1.21-5.03-4.35-5.18-4.55-.15-.2-1.24-1.65-1.24-3.15s.79-2.24 1.07-2.54c.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.68.52.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.18-.31.4-.44.53-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.75-.18 1.45z"/></svg><span>WhatsApp Ann</span>`;
    document.body.appendChild(a);
  }

  // ---- Editable content saved in Supabase ----
  function itemFromRow(row) {
    const darkCard = row.dark_card === true;
    return {
      id: row.id,
      title: row.title,
      category: row.category,
      shortDesc: row.short_desc || "",
      fullDesc: row.full_desc || "",
      image: row.image_url || "",
      darkCard,
      iconType: row.icon_type || "pastry",
      bgClass: darkCard
        ? "from-[#492D20] via-[#351F15] to-[#24130D]"
        : "from-[#EDE3D5] via-[#E4D5C1] to-[#D8C2A6]",
    };
  }

  async function loadEditableContent() {
    const client = getDb();
    if (!client) return;
    try {
      const { data: rows, error } = await client.from("site_content").select("key,value");
      if (error) throw error;
      const content = {};
      (rows || []).forEach((row) => {
        content[row.key] = row.value;
      });

      document.querySelectorAll("[data-edit]").forEach((el) => {
        const value = content[el.dataset.edit];
        if (typeof value === "string") el.textContent = value;
      });

      document.querySelectorAll("[data-image]").forEach((img) => {
        const value = content["image:" + img.dataset.image];
        if (typeof value === "string" && value) {
          img.src = value;
          img.style.display = "";
        }
        const alt = content["alt:" + img.dataset.image];
        if (typeof alt === "string" && alt) img.alt = alt;
      });

      document.querySelectorAll("[data-video]").forEach((video) => {
        const value = content["video:" + video.dataset.video];
        if (typeof value === "string" && value) {
          if (video.getAttribute("src") !== value) {
            video.src = value;
            video.load();
          }
        }
      });

      addWhatsappButton(content["contact.whatsapp"]);

      const { data: items, error: itemsError } = await client
        .from("portfolio_items")
        .select("*")
        .order("sort_order", { ascending: true });
      if (itemsError) throw itemsError;
      PORTFOLIO_ITEMS = (items || []).map(itemFromRow);
    } catch (err) {
      console.warn("Could not load editable content from Supabase:", err);
    }
  }

  await loadEditableContent();

  // Initial Gallery Render
  renderGallery(currentFilter);
})();
