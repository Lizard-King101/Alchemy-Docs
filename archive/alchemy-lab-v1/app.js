(function () {
  "use strict";

  const {
    AlchemySimulation,
    COMPOUNDS,
    INGREDIENTS,
    EFFECT_LABELS,
  } = window.AlchemySim;

  const sim = new AlchemySimulation({ solvent: "water" });
  const samples = [];
  let running = false;
  let speed = 1;
  let selectedCompoundId = null;
  let activeTab = "composition";
  let lastFrameTime = performance.now();
  let lastRenderTime = 0;

  const elements = {
    resetButton: document.getElementById("resetButton"),
    solventSelect: document.getElementById("solventSelect"),
    ingredientList: document.getElementById("ingredientList"),
    runState: document.getElementById("runState"),
    timeReadout: document.getElementById("timeReadout"),
    temperatureReadout: document.getElementById("temperatureReadout"),
    targetReadout: document.getElementById("targetReadout"),
    phReadout: document.getElementById("phReadout"),
    liquid: document.getElementById("liquid"),
    sediment: document.getElementById("sediment"),
    profileReadout: document.getElementById("profileReadout"),
    colorSwatch: document.getElementById("colorSwatch"),
    colorReadout: document.getElementById("colorReadout"),
    clarityReadout: document.getElementById("clarityReadout"),
    activeReactions: document.getElementById("activeReactions"),
    solidContents: document.getElementById("solidContents"),
    temperatureSlider: document.getElementById("temperatureSlider"),
    temperatureOutput: document.getElementById("temperatureOutput"),
    iceBathButton: document.getElementById("iceBathButton"),
    stirButton: document.getElementById("stirButton"),
    filterButton: document.getElementById("filterButton"),
    speedSelect: document.getElementById("speedSelect"),
    runButton: document.getElementById("runButton"),
    effectsGrid: document.getElementById("effectsGrid"),
    compositionTab: document.getElementById("compositionTab"),
    logTab: document.getElementById("logTab"),
    compositionView: document.getElementById("compositionView"),
    logView: document.getElementById("logView"),
    compoundTableBody: document.getElementById("compoundTableBody"),
    compoundDetail: document.getElementById("compoundDetail"),
    reactionLog: document.getElementById("reactionLog"),
    recordSampleButton: document.getElementById("recordSampleButton"),
    sampleTableBody: document.getElementById("sampleTableBody"),
  };

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatAmount(value) {
    if (value < 0.005) return "—";
    if (value < 0.1) return value.toFixed(2);
    return value.toFixed(1);
  }

  function formatTime(seconds) {
    if (seconds < 60) return `${seconds.toFixed(1)} s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${(seconds % 60).toFixed(0)}s`;
  }

  function renderIngredients() {
    elements.ingredientList.innerHTML = Object.entries(INGREDIENTS).map(([id, ingredient]) => {
      const chips = Object.entries(ingredient.compounds).map(([compoundId, amount]) => {
        const compound = COMPOUNDS[compoundId];
        return `
          <span class="compound-chip" title="${escapeHtml(compound.rule)}">
            <span class="mini-swatch" style="background:${compound.color}"></span>
            ${escapeHtml(compound.name)} ${amount}u
          </span>`;
      }).join("");

      return `
        <article class="ingredient-card">
          <div class="ingredient-title-row">
            <span class="ingredient-mark">${escapeHtml(ingredient.mark)}</span>
            <h3>${escapeHtml(ingredient.name)}</h3>
          </div>
          <p>${escapeHtml(ingredient.reputation)}</p>
          <details>
            <summary>Developer contents</summary>
            <div class="compound-chip-list">${chips}</div>
            <p><strong>Process hint:</strong> ${escapeHtml(ingredient.hint)}</p>
          </details>
          <div class="ingredient-actions">
            <button type="button" data-add-ingredient="${id}" data-crushed="false">Add whole</button>
            <button type="button" data-add-ingredient="${id}" data-crushed="true">Add crushed</button>
          </div>
        </article>`;
    }).join("");

    elements.ingredientList.querySelectorAll("[data-add-ingredient]").forEach((button) => {
      button.addEventListener("click", () => {
        sim.addIngredient(button.dataset.addIngredient, button.dataset.crushed === "true");
        renderNow();
      });
    });
  }

  function renderEffects(snapshot) {
    elements.effectsGrid.innerHTML = Object.entries(EFFECT_LABELS).map(([id, label]) => {
      const value = snapshot.effects[id] || 0;
      const width = Math.min(100, (value / 12) * 100);
      const isRisk = ["toxicity", "confusion", "nausea"].includes(id);
      return `
        <div class="effect-row${isRisk ? " risk" : ""}">
          <span>${escapeHtml(label)}</span>
          <span class="effect-track"><span class="effect-fill" style="width:${width.toFixed(1)}%"></span></span>
          <strong class="effect-value">${value.toFixed(1)}</strong>
        </div>`;
    }).join("");
  }

  function renderActiveReactions(snapshot) {
    if (!snapshot.activeReactions.length) {
      elements.activeReactions.innerHTML = '<div class="no-reaction"><span>No measurable reaction right now.</span><span>Change heat, time, or contents.</span></div>';
      return;
    }

    elements.activeReactions.innerHTML = snapshot.activeReactions.slice(0, 4).map((reaction) => `
      <div class="reaction-item" title="${escapeHtml(reaction.name)}">
        <span>${escapeHtml(reaction.equation)}</span>
        <strong>${reaction.rate.toFixed(3)} u/s</strong>
      </div>`).join("");
  }

  function renderSolids(snapshot) {
    if (!snapshot.solids.length) {
      elements.solidContents.textContent = "No unfiltered ingredient solids in the flask.";
      return;
    }

    const parts = snapshot.solids.map((solid) => {
      const preparation = solid.crushed ? "crushed" : "whole";
      return `${solid.ingredientName} (${preparation}, ${solid.remaining.toFixed(1)}u remaining)`;
    });
    elements.solidContents.innerHTML = `<strong>Solids:</strong> ${escapeHtml(parts.join(" · "))}`;
  }

  function renderCompoundTable(snapshot) {
    if (!snapshot.compounds.length) {
      selectedCompoundId = null;
      elements.compoundTableBody.innerHTML = '<tr><td colspan="4" class="empty-cell">Add an ingredient to begin.</td></tr>';
      elements.compoundDetail.innerHTML = "<p>Select an active compound to inspect its behavior.</p>";
      return;
    }

    if (!selectedCompoundId || !snapshot.compounds.some((row) => row.id === selectedCompoundId)) {
      selectedCompoundId = snapshot.compounds[0].id;
    }

    elements.compoundTableBody.innerHTML = snapshot.compounds.map((row) => `
      <tr class="compound-row${row.id === selectedCompoundId ? " selected" : ""}" data-compound-id="${row.id}" title="${escapeHtml(row.rule)}">
        <td>
          <span class="compound-name-cell">
            <span class="mini-swatch" style="background:${row.color}"></span>
            <span>${escapeHtml(row.name)}</span>
          </span>
        </td>
        <td>${formatAmount(row.dissolved)}</td>
        <td>${formatAmount(row.suspended)}</td>
        <td>${formatAmount(row.solid)}</td>
      </tr>`).join("");

    elements.compoundTableBody.querySelectorAll("[data-compound-id]").forEach((row) => {
      row.addEventListener("click", () => {
        selectedCompoundId = row.dataset.compoundId;
        renderCompoundTable(sim.getSnapshot());
      });
    });

    renderCompoundDetail(snapshot);
  }

  function renderCompoundDetail(snapshot) {
    const row = snapshot.compounds.find((compound) => compound.id === selectedCompoundId);
    if (!row) return;

    const effects = Object.entries(row.effects || {})
      .map(([id, strength]) => `${EFFECT_LABELS[id] || id} ×${strength}`)
      .join(", ") || "No direct biological effect";

    elements.compoundDetail.innerHTML = `
      <h3><span class="inline-swatch" style="background:${row.color}"></span>${escapeHtml(row.name)} <code>${escapeHtml(row.formula)}</code></h3>
      <p>${escapeHtml(row.description)}</p>
      <p><strong>Rule:</strong> ${escapeHtml(row.rule)}</p>
      <div class="compound-meta">
        <div><span>Family</span><strong>${escapeHtml(row.family)}</strong></div>
        <div><span>Direct effects</span><strong>${escapeHtml(effects)}</strong></div>
        <div><span>Liquid amount</span><strong>${row.dissolved.toFixed(2)}u</strong></div>
        <div><span>Suspended / solid</span><strong>${row.suspended.toFixed(2)}u / ${row.solid.toFixed(2)}u</strong></div>
      </div>`;
  }

  function renderLog(snapshot) {
    const entries = [...snapshot.logEntries].reverse();
    if (!entries.length) {
      elements.reactionLog.innerHTML = '<li class="empty-cell">No log entries.</li>';
      return;
    }

    elements.reactionLog.innerHTML = entries.map((entry) => `
      <li class="log-entry ${escapeHtml(entry.type)}">
        <span class="log-time">${entry.time.toFixed(1)}s</span>
        <span class="log-type">${escapeHtml(entry.type)}</span>
        <span>${escapeHtml(entry.message)}</span>
      </li>`).join("");
  }

  function strongestEffects(effects) {
    return Object.entries(effects)
      .filter(([, value]) => value >= 0.25)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, value]) => `${EFFECT_LABELS[id]} ${value.toFixed(1)}`)
      .join(", ") || "No strong effect";
  }

  function renderSamples() {
    if (!samples.length) {
      elements.sampleTableBody.innerHTML = '<tr><td colspan="5" class="empty-cell">No samples recorded yet.</td></tr>';
      return;
    }

    elements.sampleTableBody.innerHTML = samples.map((sample) => `
      <tr>
        <td><strong>${escapeHtml(sample.name)}</strong><br><span class="field-help">${escapeHtml(sample.solvent)}, ${sample.temperature.toFixed(0)}°C at capture</span></td>
        <td><span class="sample-swatch" style="background:${sample.color}"></span><code>${sample.color}</code><br><span class="field-help">${sample.clarity}% clarity</span></td>
        <td>${escapeHtml(sample.profile)}</td>
        <td class="sample-effects">${escapeHtml(sample.effects)}</td>
        <td class="${sample.risk >= 3 ? "risk-high" : "risk-low"}">${sample.risk.toFixed(1)}</td>
      </tr>`).join("");
  }

  function renderTabs() {
    const compositionActive = activeTab === "composition";
    elements.compositionTab.classList.toggle("active", compositionActive);
    elements.compositionTab.setAttribute("aria-selected", String(compositionActive));
    elements.logTab.classList.toggle("active", !compositionActive);
    elements.logTab.setAttribute("aria-selected", String(!compositionActive));
    elements.compositionView.classList.toggle("hidden", !compositionActive);
    elements.logView.classList.toggle("hidden", compositionActive);
  }

  function render(snapshot = sim.getSnapshot()) {
    elements.timeReadout.textContent = formatTime(snapshot.time);
    elements.temperatureReadout.textContent = `${snapshot.temperature.toFixed(1)}°C`;
    elements.targetReadout.textContent = `${snapshot.targetTemperature.toFixed(0)}°C`;
    elements.phReadout.textContent = snapshot.pH.toFixed(2);

    elements.liquid.style.backgroundColor = snapshot.visual.hex;
    elements.liquid.style.opacity = String(snapshot.visual.opacity);
    const sedimentHeight = Math.min(22, snapshot.visual.suspendedMass * 2.8 + snapshot.visual.solidMass * 0.16);
    elements.sediment.style.height = `${sedimentHeight}%`;
    elements.sediment.style.opacity = String(Math.min(0.82, (snapshot.visual.suspendedMass + snapshot.visual.solidMass * 0.1) / 8));

    elements.profileReadout.textContent = snapshot.profile.name;
    elements.colorSwatch.style.backgroundColor = snapshot.visual.hex;
    elements.colorReadout.textContent = snapshot.visual.hex;
    elements.clarityReadout.textContent = `Clarity ${snapshot.visual.clarity}% · ${snapshot.visual.family}`;

    elements.temperatureSlider.value = String(Math.round(snapshot.targetTemperature));
    elements.temperatureOutput.value = `${Math.round(snapshot.targetTemperature)}°C`;
    elements.temperatureOutput.textContent = `${Math.round(snapshot.targetTemperature)}°C`;

    elements.runButton.textContent = running ? "Pause" : "Run";
    elements.runButton.classList.toggle("primary-button", !running);
    elements.runState.textContent = running ? `Running ${speed}×` : "Paused";
    elements.runState.classList.toggle("running", running);

    elements.stirButton.textContent = snapshot.stirring ? "Stop stirring" : "Start stirring";
    elements.stirButton.setAttribute("aria-pressed", String(snapshot.stirring));
    elements.solventSelect.value = snapshot.solvent;
    elements.solventSelect.disabled = !sim.isEmpty();

    renderEffects(snapshot);
    renderActiveReactions(snapshot);
    renderSolids(snapshot);
    renderCompoundTable(snapshot);
    renderLog(snapshot);
    renderTabs();
  }

  function renderNow() {
    lastRenderTime = performance.now();
    render(sim.getSnapshot());
  }

  function resetFlask() {
    running = false;
    selectedCompoundId = null;
    sim.reset(elements.solventSelect.value);
    renderNow();
  }

  elements.resetButton.addEventListener("click", resetFlask);

  elements.solventSelect.addEventListener("change", () => {
    try {
      sim.setSolvent(elements.solventSelect.value);
    } catch (error) {
      window.alert(error.message);
      elements.solventSelect.value = sim.solvent;
    }
    renderNow();
  });

  elements.temperatureSlider.addEventListener("input", () => {
    sim.setTargetTemperature(Number(elements.temperatureSlider.value));
    renderNow();
  });

  document.querySelectorAll("[data-temperature]").forEach((button) => {
    button.addEventListener("click", () => {
      sim.setTargetTemperature(Number(button.dataset.temperature));
      renderNow();
    });
  });

  elements.iceBathButton.addEventListener("click", () => {
    sim.applyIceBath();
    renderNow();
  });

  elements.stirButton.addEventListener("click", () => {
    sim.setStirring(!sim.stirring);
    renderNow();
  });

  elements.filterButton.addEventListener("click", () => {
    sim.filter();
    renderNow();
  });

  elements.speedSelect.addEventListener("change", () => {
    speed = Number(elements.speedSelect.value) || 1;
    renderNow();
  });

  elements.runButton.addEventListener("click", () => {
    running = !running;
    lastFrameTime = performance.now();
    renderNow();
  });

  document.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      sim.tick(Number(button.dataset.step));
      renderNow();
    });
  });

  elements.compositionTab.addEventListener("click", () => {
    activeTab = "composition";
    renderTabs();
  });

  elements.logTab.addEventListener("click", () => {
    activeTab = "log";
    renderTabs();
  });

  elements.recordSampleButton.addEventListener("click", () => {
    const snapshot = sim.getSnapshot();
    samples.push({
      name: `Sample ${samples.length + 1}`,
      solvent: snapshot.solvent,
      temperature: snapshot.temperature,
      color: snapshot.visual.hex,
      clarity: snapshot.visual.clarity,
      profile: snapshot.profile.name,
      effects: strongestEffects(snapshot.effects),
      risk: snapshot.profile.risk,
    });
    renderSamples();
  });

  function animationLoop(now) {
    const realDelta = Math.min(0.12, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (running) sim.tick(realDelta * speed);
    if (running && now - lastRenderTime >= 100) {
      lastRenderTime = now;
      render(sim.getSnapshot());
    }

    requestAnimationFrame(animationLoop);
  }

  renderIngredients();
  renderSamples();
  renderNow();
  requestAnimationFrame(animationLoop);
})();
