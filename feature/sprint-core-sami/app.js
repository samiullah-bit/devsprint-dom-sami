document.addEventListener("DOMContentLoaded", () => {
  
  const STORAGE_KEY = "devsprint_tasks";
  const THEME_KEY = "devsprint_theme";
  const PALETA_TEMES = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b"];

  let tasques = [];
  let textCerca = "";
  let estatFiltre = "all";

  const subtitleEl = document.getElementById("app-subtitle");
  const toastEl = document.getElementById("toast");
  const taskList = document.getElementById("task-list");
  const emptyState = document.getElementById("empty-state");
  const addForm = document.getElementById("add-form");
  const btnSubmit = document.getElementById("btn-submit");
  const searchInput = document.getElementById("search-input");
  const filterStatus = document.getElementById("filter-status");
  const btnShare = document.getElementById("btn-share");
  const btnTheme = document.getElementById("btn-theme");

  
  function carregarTasques() {
    const dadesGuardades = localStorage.getItem(STORAGE_KEY);
    if (dadesGuardades) {
      return JSON.parse(dadesGuardades);
    }

    return [
      {
        id: crypto.randomUUID(),
        titol: "Implementar login OAuth amb GitHub",
        modul: "Backend",
        punts: 5,
        completada: false
      },
      {
        id: crypto.randomUUID(),
        titol: "Reparar overflow horitzontal a Safari mòbil",
        modul: "Frontend",
        punts: 2,
        completada: true
      }
    ];
  }

  function desarTasques(llista) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(llista));
  }

  function crearNotificador() {
    let toastTimerId = null;

    return function mostrarToast(missatge, durada = 2500, accioDesfer = null) {
      if (!toastEl) return;

      clearTimeout(toastTimerId);
      toastEl.replaceChildren();

      const spanMsg = document.createElement("span");
      spanMsg.textContent = missatge;
      toastEl.appendChild(spanMsg);

      if (typeof accioDesfer === "function") {
        const btnUndo = document.createElement("button");
        btnUndo.type = "button";
        btnUndo.textContent = "Desfer";
        btnUndo.addEventListener("click", () => {
          clearTimeout(toastTimerId);
          toastEl.classList.add("hidden");
          accioDesfer();
        });
        toastEl.appendChild(btnUndo);
      }

      toastEl.classList.remove("hidden");

      toastTimerId = setTimeout(() => {
        toastEl.classList.add("hidden");
      }, durada);
    };
  }

  const mostrarToast = crearNotificador();

  function inicialitzarRadarNavegador() {
    const params = new URLSearchParams(window.location.search);

    const dev = params.get("dev") || params.get("equip");
    if (dev && subtitleEl) {
      subtitleEl.textContent = `Sprint de ${dev} · Gestiona tasques, bugs i desplegaments`;
    }

    const accentUrl = params.get("accent");
    const accentSaved = localStorage.getItem(THEME_KEY);

    if (accentUrl) {
      const colorsPredefinits = {
        cian: "06b6d4",
        violeta: "8b5cf6",
        esmeralda: "10b981",
        ambar: "f59e0b"
      };
      const colorHex = colorsPredefinits[accentUrl.toLowerCase()] || accentUrl.replace("#", "");
      document.documentElement.style.setProperty("--accent", `#${colorHex}`);
    } else if (accentSaved) {
      document.documentElement.style.setProperty("--accent", accentSaved);
    }

    if (!accentSaved && window.matchMedia("(prefers-color-scheme: light)").matches) {
      document.documentElement.style.setProperty("--bg", "#f8fafc");
      document.documentElement.style.setProperty("--surface", "#ffffff");
      document.documentElement.style.setProperty("--surface-2", "#e2e8f0");
      document.documentElement.style.setProperty("--border", "#cbd5e1");
      document.documentElement.style.setProperty("--text", "#0f172a");
    }

    // Desafío D: Restaurar filtros desde URL si existen
    if (params.has("cerca") && searchInput) {
      textCerca = params.get("cerca");
      searchInput.value = textCerca;
    }
    if (params.has("estat") && filterStatus) {
      estatFiltre = params.get("estat");
      filterStatus.value = estatFiltre;
    }
  }

 
  function crearElementTasca(titol, modul, punts) {
    const puntsNumerics = Number(punts);

    if (
      typeof titol !== "string" ||
      titol.trim() === "" ||
      puntsNumerics <= 0 ||
      Number.isNaN(puntsNumerics)
    ) {
      return null;
    }

    return {
      id: crypto.randomUUID(),
      titol: titol.trim(),
      modul: modul ? modul.trim() : "General",
      punts: puntsNumerics,
      completada: false
    };
  }

  function filtrarTasques(llista, text = "", estat = "all") {
    const textNormalitzat = text.trim().toLowerCase();

    return llista.filter((item) => {
      if (estat === "pending" && item.completada) return false;
      if (estat === "completed" && !item.completada) return false;

      if (textNormalitzat !== "") {
        const coincideixTitol = item.titol.toLowerCase().includes(textNormalitzat);
        const coincideixModul = item.modul.toLowerCase().includes(textNormalitzat);
        return coincideixTitol || coincideixModul;
      }

      return true;
    });
  }

  function calcularEstadistiques(llista) {
    const total = llista.length;
    const completades = llista.filter((item) => item.completada).length;
    const pendents = total - completades;
    const percentatge = total === 0 ? 0 : Math.round((completades / total) * 100);

    // Desafío C: Suma de puntos pendientes con .reduce()
    const carregaPendent = llista
      .filter((item) => !item.completada)
      .reduce((acumulat, item) => acumulat + item.punts, 0);

    return { total, pendents, completades, percentatge, carregaPendent };
  }

  function debounce(fn, esperaMs = 300) {
    let timerId = null;

    return function (...args) {
      clearTimeout(timerId);
      timerId = setTimeout(() => {
        fn.apply(this, args);
      }, esperaMs);
    };
  }

 
  function renderitzar(tasquesFiltrades, tasquesTotals) {
    if (!taskList) return;

    if (emptyState) {
      emptyState.classList.toggle("hidden", tasquesFiltrades.length > 0);
    }

    const fragment = document.createDocumentFragment();
    const hiHaFiltreActiu = textCerca.trim() !== "" || estatFiltre !== "all";

    tasquesFiltrades.forEach((item) => {
      const li = document.createElement("li");
      li.className = "task-item";
      li.dataset.id = item.id;
      li.dataset.status = item.completada ? "completed" : "pending";
      li.classList.toggle("is-completed", item.completada);

      const divMeta = document.createElement("div");
      divMeta.className = "item-meta";

      const spanTitle = document.createElement("span");
      spanTitle.className = "item-title";
      spanTitle.textContent = item.titol;

      const spanTags = document.createElement("span");
      spanTags.className = "item-tags";
      spanTags.textContent = `${item.modul} · ${item.punts} pts`;

      divMeta.append(spanTitle, spanTags);

      const divActions = document.createElement("div");
      divActions.className = "item-actions";

      const botonsConfig = [
        { action: "toggle", label: item.completada ? "↩ Reobrir" : "✓ Feta" },
        { action: "up", label: "▲", disabled: hiHaFiltreActiu },
        { action: "down", label: "▼", disabled: hiHaFiltreActiu },
        { action: "clone", label: "❐ Duplicar" },
        { action: "delete", label: "🗑️" }
      ];

      botonsConfig.forEach(({ action, label, disabled }) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.action = action;
        btn.textContent = label;
        if (disabled) btn.disabled = true;
        divActions.appendChild(btn);
      });

      li.append(divMeta, divActions);
      fragment.appendChild(li);
    });

    taskList.replaceChildren(fragment);

    
    const { total, pendents, completades, percentatge, carregaPendent } =
      calcularEstadistiques(tasquesTotals);

    const statTotal = document.getElementById("stat-total");
    const statPending = document.getElementById("stat-pending");
    const statCompleted = document.getElementById("stat-completed");
    const statProgress = document.getElementById("stat-progress");

    if (statTotal) statTotal.textContent = total;
    if (statPending) statPending.textContent = `${pendents} (${carregaPendent} pts)`;
    if (statCompleted) statCompleted.textContent = completades;
    if (statProgress) statProgress.textContent = `${percentatge}%`;

    document.title =
      pendents > 0
        ? `(${pendents}) DevSprint · Tasques pendents`
        : "DevSprint · Tot completat! 🚀";

    document.documentElement.style.setProperty("--progress-pct", `${percentatge}%`);
  }


