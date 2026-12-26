const root = document.querySelector(".friday");
const form = root?.querySelector(".fr-filters");
if (form) {
  const panel = root.querySelector(".fr-status");
  const weeks = [...root.querySelectorAll(".fr-week")].map(section => ({
    section,
    link: root.querySelector(`.fr-dates a[href="#${section.id}"]`),
    items: [...section.querySelectorAll("li")].map(row => ({
      row,
      haystack: row.textContent.toLowerCase().replace(/\s+/g, " "),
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
    panel.querySelector("span").textContent = total
      ? total + (total === 1 ? " matching reading" : " matching readings")
      : "No readings match. Try another word or topic.";
  }

  form.addEventListener("input", filter);
  form.addEventListener("submit", event => event.preventDefault());
  panel.querySelector("button").addEventListener("click", () => {
    form.reset();
    filter();
    form.elements.q.focus();
  });
  form.hidden = false;
  window.addEventListener("pageshow", filter);
  filter();
}
