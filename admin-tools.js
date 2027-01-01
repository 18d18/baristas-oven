// Site editor: Sign-ups and Settings tabs (contact button, password, backup & restore).
(() => {
  const A = window.A;
  const { esc, state, toast } = A;
  let signups = [];

  // ---------- Sign-ups tab ----------
  async function loadSignups() {
    const list = document.getElementById("signups-list");
    list.innerHTML = `<p class="text-sm text-espresso-soft text-center py-6">Loading sign-ups...</p>`;
    const { data, error } = await state.db
      .from("waitlist_signups")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      list.innerHTML = `<p class="text-sm text-red-700 text-center py-6">Could not load sign-ups: ${esc(error.message)}</p>`;
      return;
    }
    signups = data || [];
    document.getElementById("signups-count").textContent = signups.length + (signups.length === 1 ? " sign-up" : " sign-ups");
    if (!signups.length) {
      list.innerHTML = `<p class="text-sm text-espresso-soft text-center py-6">No sign-ups yet. When someone fills in the form on the site, their details show here.</p>`;
      return;
    }
    list.innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead>
            <tr class="text-[11px] uppercase tracking-[0.12em] text-espresso-mid border-b border-espresso/10">
              <th class="py-2 pr-3">Name</th>
              <th class="py-2 pr-3">Email or WhatsApp</th>
              <th class="py-2 pr-3">Interested in</th>
              <th class="py-2 pr-3">When</th>
              <th class="py-2"></th>
            </tr>
          </thead>
          <tbody>
            ${signups
              .map((row) => {
                const when = new Date(row.created_at).toLocaleString();
                return `<tr class="border-b border-espresso/5 align-top">
                  <td class="py-3 pr-3 font-medium text-espresso">${esc(row.name)}</td>
                  <td class="py-3 pr-3 break-all">${esc(row.contact)}</td>
                  <td class="py-3 pr-3">${esc(row.interest)}</td>
                  <td class="py-3 pr-3 text-xs text-espresso-soft whitespace-nowrap">${esc(when)}</td>
                  <td class="py-3 text-right"><button type="button" class="signup-delete px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-medium hover:bg-red-100" data-id="${esc(row.id)}">Remove</button></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;

    list.querySelectorAll(".signup-delete").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const row = signups.find((s) => String(s.id) === btn.dataset.id);
        if (!row) return;
        if (!confirm(`Remove the sign-up from "${row.name}"?`)) return;
        btn.disabled = true;
        const { error } = await state.db.from("waitlist_signups").delete().eq("id", row.id);
        if (error) {
          btn.disabled = false;
          toast("Could not remove: " + error.message, "error");
          return;
        }
        toast("Sign-up removed.");
        loadSignups();
      });
    });
  }

  function downloadSignupsCsv() {
    if (!signups.length) {
      toast("There are no sign-ups to download yet.", "error");
      return;
    }
    const cell = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const lines = [["Name", "Contact", "Interest", "Date"].map(cell).join(",")];
    signups.forEach((row) => {
      lines.push([row.name, row.contact, row.interest, new Date(row.created_at).toISOString()].map(cell).join(","));
    });
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    triggerDownload(blob, "baristas-oven-signups-" + new Date().toISOString().slice(0, 10) + ".csv");
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ---------- Settings tab ----------
  async function saveWhatsapp(e) {
    e.preventDefault();
    const input = document.getElementById("whatsapp-input");
    const btn = document.getElementById("whatsapp-save");
    const raw = input.value.trim();
    const digits = raw.replace(/[^0-9]/g, "");
    if (raw && digits.length < 9) {
      toast("Enter a full WhatsApp number, for example +254 712 345 678.", "error");
      return;
    }
    A.setBusy(btn, true);
    const error = raw ? await A.saveContent("contact.whatsapp", raw) : await A.deleteContent("contact.whatsapp");
    A.setBusy(btn, false);
    if (error) {
      toast("Save failed: " + error.message, "error");
      return;
    }
    toast(raw ? "WhatsApp number saved. The button shows on the site." : "WhatsApp button removed from the site.");
  }

  async function changePassword(e) {
    e.preventDefault();
    const pw = document.getElementById("new-password");
    const confirmPw = document.getElementById("confirm-password");
    const msg = document.getElementById("password-msg");
    msg.classList.add("hidden");
    const value = pw.value;
    if (value.length < 8) {
      msg.textContent = "Use at least 8 characters.";
      msg.className = "text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3";
      return;
    }
    if (value !== confirmPw.value) {
      msg.textContent = "The two passwords do not match.";
      msg.className = "text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3";
      return;
    }
    const btn = document.getElementById("password-btn");
    A.setBusy(btn, true);
    const { error } = await state.db.auth.updateUser({ password: value });
    A.setBusy(btn, false);
    if (error) {
      msg.textContent = "Could not change the password: " + error.message;
      msg.className = "text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3";
      return;
    }
    pw.value = "";
    confirmPw.value = "";
    msg.textContent = "Password changed. Use the new password the next time you sign in.";
    msg.className = "text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3";
    toast("Password changed.");
  }

  async function downloadBackup() {
    const btn = document.getElementById("backup-btn");
    A.setBusy(btn, true, "Preparing...");
    try {
      const [contentRes, itemsRes] = await Promise.all([
        state.db.from("site_content").select("key,value"),
        state.db.from("portfolio_items").select("*").order("sort_order", { ascending: true }),
      ]);
      if (contentRes.error) throw contentRes.error;
      if (itemsRes.error) throw itemsRes.error;
      const data = {
        exported_at: new Date().toISOString(),
        site: "The Barista's Oven",
        site_content: contentRes.data || [],
        portfolio_items: itemsRes.data || [],
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      triggerDownload(blob, "baristas-oven-backup-" + new Date().toISOString().slice(0, 10) + ".json");
      toast("Backup downloaded.");
    } catch (err) {
      toast("Backup failed: " + (err.message || err), "error");
    }
    A.setBusy(btn, false);
  }

  async function restoreBackup(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const contentRows = Array.isArray(data.site_content) ? data.site_content : [];
      const itemRows = Array.isArray(data.portfolio_items) ? data.portfolio_items : [];
      if (!contentRows.length && !itemRows.length) throw new Error("This file has no saved content.");
      if (
        !confirm(
          `Restore this backup?\n\nIt will replace ${contentRows.length} text/photo value(s) and ${itemRows.length} gallery item(s) that have the same key.`
        )
      ) {
        e.target.value = "";
        return;
      }
      const btn = document.getElementById("restore-btn");
      A.setBusy(btn, true, "Restoring...");
      const now = new Date().toISOString();
      if (contentRows.length) {
        const { error } = await state.db
          .from("site_content")
          .upsert(contentRows.map((r) => ({ key: r.key, value: r.value, updated_at: now })), { onConflict: "key" });
        if (error) throw error;
      }
      if (itemRows.length) {
        const allowed = ["id", "sort_order", "title", "category", "short_desc", "full_desc", "image_url", "dark_card", "icon_type"];
        const cleanItems = itemRows.map((r) => {
          const out = {};
          allowed.forEach((k) => { if (r[k] !== undefined) out[k] = r[k]; });
          return out;
        });
        const { error } = await state.db.from("portfolio_items").upsert(cleanItems, { onConflict: "id" });
        if (error) throw error;
      }
      A.setBusy(btn, false);
      toast("Backup restored. Reloading...");
      setTimeout(() => location.reload(), 1200);
    } catch (err) {
      toast("Restore failed: " + (err.message || err), "error");
      e.target.value = "";
    }
  }

  let toolsReady = false;
  function initTools() {
    if (toolsReady) return;
    toolsReady = true;
    document.getElementById("whatsapp-input").value = state.content["contact.whatsapp"] || "";
    document.getElementById("whatsapp-form").addEventListener("submit", saveWhatsapp);
    document.getElementById("password-form").addEventListener("submit", changePassword);
    document.getElementById("backup-btn").addEventListener("click", downloadBackup);
    document.getElementById("restore-btn").addEventListener("click", () => document.getElementById("restore-file").click());
    document.getElementById("restore-file").addEventListener("change", restoreBackup);
    document.getElementById("signups-refresh").addEventListener("click", loadSignups);
    document.getElementById("signups-csv").addEventListener("click", downloadSignupsCsv);
  }

  A.loadSignups = loadSignups;
  A.initTools = initTools;
  A.init();
})();
