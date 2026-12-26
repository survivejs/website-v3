const root = document.querySelector(".friday");
const form = root?.querySelector(".fr-filters");
if (form) {
  const panel = root.querySelector(".fr-status");
  const weeks = [...root.querySelectorAll(".fr-week")].map(section => ({
    section,
    link: root.querySelector(`.fr-dates a[href="#${section.id}"]`),
    items: [...section.querySelectorAll("li")].map(row => ({
      row,
      haystack: row.querySelector("details").textContent.toLowerCase().replace(/\s+/g, " "),
    })),
  }));

  function filter() {
    const words = form.elements.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const topic = form.elements.topic.value;
    const must = form.elements.must.checked;
    const active = Boolean(words.length || topic || must);
    let total = 0;
    for (const { section, link, items } of weeks) {
      let count = 0;
      for (const { row, haystack } of items) {
        row.hidden = (must && row.dataset.pick !== "true")
          || (topic && topic !== row.dataset.topic)
          || !words.every(word => haystack.includes(word));
        if (!row.hidden) count++;
      }
      link.hidden = section.hidden = active && !count;
      link.querySelector("span").textContent = count;
      link.querySelector("span").setAttribute("aria-label", count === 1 ? "1 reading" : count + " readings");
      total += count;
    }
    root.querySelector(".fr-dates").hidden = !total && active;
    panel.hidden = !active;
    panel.querySelector(".fr-downloads").hidden = !total;
    panel.querySelector("span").textContent = total
      ? total + (total === 1 ? " matching reading" : " matching readings")
      : "No readings match. Try another word or topic.";
  }

  form.addEventListener("input", filter);
  form.addEventListener("submit", event => event.preventDefault());
  panel.querySelector('button[type="reset"]').addEventListener("click", () => {
    form.reset();
    filter();
    form.elements.q.focus();
  });
  // Fetch only after a reader asks for a download. Keep bibliographic parsing
  // on the server and preserve exactly the order shown by the filter.
  let records;
  for (const button of panel.querySelectorAll(".fr-downloads button")) {
    button.addEventListener("click", async () => {
      const ids = [...root.querySelectorAll(".fr-week li[data-id]:not([hidden])")].map(li => li.dataset.id);
      if (!ids.length) return;
      button.disabled = true;
      const format = button.value;
      try {
        records ??= fetch("/research/shortlist/exports/records.json", { cache: "no-cache" }).then(response => {
          if (!response.ok) throw new Error("Missing citation file");
          return response.json();
        });
        const all = await records;
        const text = ids.map(id => {
          if (!all[id]?.[format]) throw new Error("Missing reading " + id);
          return all[id][format];
        }).join(format === "bib" ? "\n" : "\r\n");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        link.download = "shortlist-" + ids.length + "." + format;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      } catch {
        records = undefined;
        panel.querySelector("[role=status]").textContent = "Could not load citations. Retry or open the bibliography.";
      } finally {
        button.disabled = false;
      }
    });
  }
  form.hidden = false;
  window.addEventListener("pageshow", filter);
  filter();
}
