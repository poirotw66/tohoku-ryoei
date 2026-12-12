function restoreArchive(showStatus, hotelAddresses) {
  const KEY = "tohoku-prep-checks";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }

  document.querySelectorAll(".check-list input[type=checkbox]:not([disabled])").forEach((box) => {
    if (saved[box.id]) {
      box.checked = true;
      box.closest("li")?.classList.add("is-done");
    }
    box.addEventListener("change", () => {
      saved[box.id] = box.checked;
      box.closest("li")?.classList.toggle("is-done", box.checked);
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ }
    });
  });

  const NOTE_KEY = "tohoku-travel-notes-v1";
  let travelNotes = {};
  try { travelNotes = JSON.parse(localStorage.getItem(NOTE_KEY) || "{}"); } catch (e) { travelNotes = {}; }
  document.querySelectorAll("[data-travel-note]").forEach((input) => {
    const key = input.dataset.travelNote;
    input.value = travelNotes[key] || "";
    input.addEventListener("change", () => {
      travelNotes[key] = input.value.trim();
      try { localStorage.setItem(NOTE_KEY, JSON.stringify(travelNotes)); } catch (e) { /* ignore */ }
    });
  });

  document.querySelectorAll("#plans img").forEach((img) => {
    img.decoding = "async";
  });

  document.querySelectorAll(".booking-table tbody tr").forEach((row) => {
    const label = row.cells?.[0]?.textContent.trim();
    const value = hotelAddresses[label];
    if (!value || !row.cells?.[1]) return;
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy-btn";
    copy.textContent = "複製日文地址";
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(value); showStatus("已複製日文地址，可貼給車站或計程車人員。"); }
      catch (e) { showStatus("無法自動複製，請長按地址文字複製。"); }
    });
    row.cells[1].append(document.createElement("br"), copy);
  });

}
