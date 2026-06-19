(function () {
  const root = document.getElementById("plan");
  const todayIndex = new Date().getDay(); // 0 = Sunday

  const card = (entry, index) => {
    const isToday = index === todayIndex;
    const el = document.createElement("section");
    el.className = `card ${entry.tag}${isToday ? " is-today" : ""}`;

    el.innerHTML = `
      <button class="card-head" aria-expanded="${isToday}">
        <div class="card-head-text">
          <span class="day-name">${entry.day}${isToday ? '<span class="today-badge">Today</span>' : ""}</span>
          <span class="day-type">${entry.type} &middot; ${entry.focus}</span>
        </div>
        <span class="chevron">&rsaquo;</span>
      </button>
      <ul class="exercise-list">
        ${entry.exercises
          .map((ex) => `<li><span class="ex-name">${ex.name}</span><span class="ex-sets">${ex.sets}</span></li>`)
          .join("")}
      </ul>
    `;

    const head = el.querySelector(".card-head");
    const list = el.querySelector(".exercise-list");
    const setOpen = (open) => {
      head.setAttribute("aria-expanded", String(open));
      list.style.maxHeight = open ? list.scrollHeight + "px" : "0px";
    };
    head.addEventListener("click", () => setOpen(head.getAttribute("aria-expanded") !== "true"));

    requestAnimationFrame(() => setOpen(isToday));

    return el;
  };

  GYM_PLAN.forEach((entry, index) => root.appendChild(card(entry, index)));
})();
