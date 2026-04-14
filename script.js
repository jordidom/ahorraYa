const STORAGE_KEY = "saguardat_goals";

const goalForm = document.getElementById("goalForm");
const goalsContainer = document.getElementById("goalsContainer");
const alertsContainer = document.getElementById("alertsContainer");

const totalGoalsEl = document.getElementById("totalGoals");
const totalTargetEl = document.getElementById("totalTarget");
const totalSavedEl = document.getElementById("totalSaved");
const averageProgressEl = document.getElementById("averageProgress");

const calendarTitle = document.getElementById("calendarTitle");
const calendarDays = document.getElementById("calendarDays");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");

let currentCalendarDate = new Date();
let goals = loadGoals();

goalForm.addEventListener("submit", handleCreateGoal);
prevMonthBtn.addEventListener("click", () => {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
  renderCalendar();
});
nextMonthBtn.addEventListener("click", () => {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
  renderCalendar();
});

renderAll();

function loadGoals() {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function saveGoals() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

function handleCreateGoal(e) {
  e.preventDefault();

  const name = document.getElementById("goalName").value.trim();
  const amount = parseFloat(document.getElementById("goalAmount").value);
  const saved = parseFloat(document.getElementById("savedAmount").value);
  const date = document.getElementById("goalDate").value;

  if (!name || !date || amount <= 0 || saved < 0) {
    alert("Revisa los datos del objetivo.");
    return;
  }

  const goal = {
    id: Date.now().toString(),
    name,
    amount,
    saved,
    date,
    createdAt: new Date().toISOString()
  };

  goals.unshift(goal);
  saveGoals();
  goalForm.reset();
  renderAll();
}

function renderAll() {
  renderSummary();
  renderAlerts();
  renderGoals();
  renderCalendar();
}

function renderSummary() {
  const totalGoals = goals.length;
  const totalTarget = goals.reduce((sum, goal) => sum + goal.amount, 0);
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0);

  let averageProgress = 0;
  if (goals.length > 0) {
    averageProgress =
      goals.reduce((sum, goal) => sum + getProgress(goal), 0) / goals.length;
  }

  totalGoalsEl.textContent = totalGoals;
  totalTargetEl.textContent = `${formatMoney(totalTarget)} €`;
  totalSavedEl.textContent = `${formatMoney(totalSaved)} €`;
  averageProgressEl.textContent = `${averageProgress.toFixed(1)}%`;
}

function renderAlerts() {
  if (goals.length === 0) {
    alertsContainer.innerHTML = `<p class="empty-state">Aún no hay avisos.</p>`;
    return;
  }

  const alerts = [];

  goals.forEach(goal => {
    const progress = getProgress(goal);
    const daysLeft = getDaysLeft(goal.date);
    const remaining = Math.max(goal.amount - goal.saved, 0);

    if (progress >= 100) {
      alerts.push({
        type: "success",
        text: `Has completado el objetivo <strong>${escapeHtml(goal.name)}</strong>. Ya has llegado a los ${formatMoney(goal.amount)} €.`
      });
    } else if (daysLeft < 0 && progress < 100) {
      alerts.push({
        type: "danger",
        text: `La fecha del objetivo <strong>${escapeHtml(goal.name)}</strong> ya ha pasado y aún te faltan ${formatMoney(remaining)} €.`
      });
    } else if (daysLeft === 0 && progress < 100) {
      alerts.push({
        type: "danger",
        text: `Hoy vence el objetivo <strong>${escapeHtml(goal.name)}</strong> y todavía te faltan ${formatMoney(remaining)} €.`
      });
    } else if (daysLeft <= 7 && progress < 100) {
      alerts.push({
        type: "warning",
        text: `El objetivo <strong>${escapeHtml(goal.name)}</strong> vence en ${daysLeft} día(s). Te faltan ${formatMoney(remaining)} €.`
      });
    } else if (progress >= 75) {
      alerts.push({
        type: "success",
        text: `Vas muy bien con <strong>${escapeHtml(goal.name)}</strong>: llevas un ${progress.toFixed(1)}% completado.`
      });
    } else if (progress < 25) {
      alerts.push({
        type: "warning",
        text: `Tu objetivo <strong>${escapeHtml(goal.name)}</strong> aún está empezando. Llevas un ${progress.toFixed(1)}% completado.`
      });
    }
  });

  if (alerts.length === 0) {
    alertsContainer.innerHTML = `<p class="empty-state">No hay avisos importantes ahora mismo.</p>`;
    return;
  }

  alertsContainer.innerHTML = alerts
    .slice(0, 6)
    .map(
      alert => `
        <div class="alert-item alert-${alert.type}">
          ${alert.text}
        </div>
      `
    )
    .join("");
}

function renderGoals() {
  if (goals.length === 0) {
    goalsContainer.innerHTML = `
      <div class="card empty-card">
        <p>No tienes objetivos guardados todavía.</p>
      </div>
    `;
    return;
  }

  goalsContainer.innerHTML = goals
    .map(goal => {
      const progress = getProgress(goal);
      const remaining = Math.max(goal.amount - goal.saved, 0);
      const daysLeft = getDaysLeft(goal.date);
      const daily = calculateDailySaving(goal);
      const monthly = daily * 30;

      return `
        <article class="goal-card">
          <div class="goal-top">
            <div>
              <h3>${escapeHtml(goal.name)}</h3>
              <p class="goal-date">Fecha objetivo: ${formatDate(goal.date)}</p>
            </div>

            <div class="goal-actions">
              <button class="icon-btn edit-btn" onclick="quickAdd('${goal.id}')">+</button>
              <button class="icon-btn delete-btn" onclick="deleteGoal('${goal.id}')">🗑</button>
            </div>
          </div>

          <div class="goal-stats">
            <div class="stat-box">
              <span>Objetivo</span>
              <strong>${formatMoney(goal.amount)} €</strong>
            </div>
            <div class="stat-box">
              <span>Ahorrado</span>
              <strong>${formatMoney(goal.saved)} €</strong>
            </div>
          </div>

          <div class="progress-wrapper">
            <div class="progress-header">
              <span>Progreso</span>
              <span>${progress.toFixed(1)}%</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
            </div>
          </div>

          <div class="goal-extra">
            <div class="mini-box">
              <span>Te falta</span>
              <strong>${formatMoney(remaining)} €</strong>
            </div>
            <div class="mini-box">
              <span>Días restantes</span>
              <strong>${daysLeft >= 0 ? daysLeft : "Fecha pasada"}</strong>
            </div>
            <div class="mini-box">
              <span>Al día</span>
              <strong>${daysLeft > 0 ? formatMoney(daily) + " €" : "0 €"}</strong>
            </div>
            <div class="mini-box">
              <span>Al mes</span>
              <strong>${daysLeft > 0 ? formatMoney(monthly) + " €" : "0 €"}</strong>
            </div>
          </div>

          <div class="update-box">
            <input type="number" id="input-${goal.id}" min="0.01" step="0.01" placeholder="Añadir ahorro" />
            <button class="secondary-btn" onclick="updateSavedAmount('${goal.id}')">Sumar</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCalendar() {
  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();

  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  calendarTitle.textContent = `${monthNames[month]} ${year}`;

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  let startDay = firstDay.getDay();
  startDay = startDay === 0 ? 6 : startDay - 1;

  const totalDays = lastDay.getDate();
  const today = stripTime(new Date());

  let html = "";

  for (let i = 0; i < startDay; i++) {
    html += `<div class="calendar-day empty"></div>`;
  }

  for (let day = 1; day <= totalDays; day++) {
    const currentDate = new Date(year, month, day);
    const dateStr = formatDateForStorage(currentDate);

    const dayGoals = goals.filter(goal => goal.date === dateStr);
    const isToday = currentDate.getTime() === today.getTime();

    let extraClass = "";
    if (dayGoals.length > 0) extraClass += " has-goal";

    const minDaysLeft = dayGoals.length
      ? Math.min(...dayGoals.map(goal => getDaysLeft(goal.date)))
      : null;

    if (dayGoals.length > 0 && minDaysLeft === 0) {
      extraClass += " deadline";
    } else if (dayGoals.length > 0 && minDaysLeft <= 7 && minDaysLeft >= 1) {
      extraClass += " soon";
    }

    if (isToday) extraClass += " today";

    html += `
      <div class="calendar-day ${extraClass}">
        <span class="calendar-day-number">${day}</span>
        ${dayGoals.slice(0, 3).map(() => `<span class="calendar-goal-dot"></span>`).join("")}
      </div>
    `;
  }

  calendarDays.innerHTML = html;
}

function getProgress(goal) {
  return Math.min((goal.saved / goal.amount) * 100, 100);
}

function getDaysLeft(goalDate) {
  const today = stripTime(new Date());
  const target = stripTime(new Date(goalDate));
  const diff = target - today;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function calculateDailySaving(goal) {
  const remaining = Math.max(goal.amount - goal.saved, 0);
  const daysLeft = getDaysLeft(goal.date);

  if (remaining <= 0 || daysLeft <= 0) return 0;
  return remaining / daysLeft;
}

function updateSavedAmount(goalId) {
  const input = document.getElementById(`input-${goalId}`);
  const amountToAdd = parseFloat(input.value);

  if (!amountToAdd || amountToAdd <= 0) {
    alert("Introduce una cantidad válida.");
    return;
  }

  goals = goals.map(goal => {
    if (goal.id === goalId) {
      return {
        ...goal,
        saved: parseFloat((goal.saved + amountToAdd).toFixed(2))
      };
    }
    return goal;
  });

  saveGoals();
  renderAll();
}

function quickAdd(goalId) {
  const amounts = [10, 20, 50, 100];
  const choice = prompt(`¿Cuánto quieres añadir? Ejemplo: ${amounts.join(", ")} €`);

  if (choice === null) return;

  const amountToAdd = parseFloat(choice);

  if (!amountToAdd || amountToAdd <= 0) {
    alert("Cantidad no válida.");
    return;
  }

  goals = goals.map(goal => {
    if (goal.id === goalId) {
      return {
        ...goal,
        saved: parseFloat((goal.saved + amountToAdd).toFixed(2))
      };
    }
    return goal;
  });

  saveGoals();
  renderAll();
}

function deleteGoal(goalId) {
  const confirmDelete = confirm("¿Seguro que quieres borrar este objetivo?");
  if (!confirmDelete) return;

  goals = goals.filter(goal => goal.id !== goalId);
  saveGoals();
  renderAll();
}

function formatMoney(value) {
  return Number(value).toLocaleString("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function formatDateForStorage(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function stripTime(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}