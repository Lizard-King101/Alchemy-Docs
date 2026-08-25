(function () {
  "use strict";

  const data = window.AlchemyCodexData;
  const api = window.AlchemyLabV2;
  if (!data || !api) {
    document.body.innerHTML = "<main style='padding:2rem;font:16px system-ui;color:#fff;background:#111;min-height:100vh'><h1>Alchemy Lab failed to load</h1><p>chemistry-data.js or simulation.js is missing.</p></main>";
    return;
  }

  const { AlchemyEngine, clamp, titleCase } = api;
  const engine = new AlchemyEngine(data);
  const compoundsById = Object.fromEntries(data.compounds.map((item) => [item.id, item]));
  const reactionsById = Object.fromEntries(data.reactions.map((item) => [item.id, item]));
  const effectsById = Object.fromEntries((data.effects || []).map((item) => [item.id, item]));
  const presetsById = Object.fromEntries((data.presets || []).map((item) => [item.id, item]));
  const solventProductsById = Object.fromEntries(data.solvents.products.map((item) => [item.id, item]));
  const vesselIds = ["main", "receiver_a", "receiver_b"];

  const $ = (id) => document.getElementById(id);
  const elements = {
    codexBadge: $("codex-badge"),
    topologyBadge: $("topology-badge"),
    auditBadge: $("audit-badge"),
    simTime: $("sim-time"),
    pauseButton: $("pause-button"),
    speedControls: $("speed-controls"),
    stepControls: $("step-controls"),

    protocolSelect: $("protocol-select"),
    protocolName: $("protocol-name"),
    protocolSummary: $("protocol-summary"),
    protocolGoal: $("protocol-goal"),
    resetButton: $("reset-button"),

    solventProduct: $("solvent-product"),
    solventDescription: $("solvent-description"),
    solventVolume: $("solvent-volume"),
    addSolvent: $("add-solvent"),

    compoundSelect: $("compound-select"),
    compoundPreview: $("compound-preview"),
    compoundAmount: $("compound-amount"),
    compoundPhase: $("compound-phase"),
    addCompound: $("add-compound"),
    mixtureList: $("mixture-list"),

    apparatusControls: $("apparatus-controls"),
    distillTarget: $("distill-target"),
    targetTemperature: $("target-temperature"),
    targetTempValue: $("target-temp-value"),
    mixingControls: $("mixing-controls"),
    settleButton: $("settle-button"),
    seedButton: $("seed-button"),
    filterButton: $("filter-button"),

    separationTarget: $("separation-target"),
    separationQuality: $("separation-quality"),
    transferPolar: $("transfer-polar"),
    transferOil: $("transfer-oil"),
    exportButton: $("export-button"),

    vesselTabs: $("vessel-tabs"),
    tabMainVolume: $("tab-main-volume"),
    tabAVolume: $("tab-a-volume"),
    tabBVolume: $("tab-b-volume"),
    selectedVesselName: $("selected-vessel-name"),
    apparatusLabel: $("apparatus-label"),
    apparatusVisual: $("apparatus-visual"),
    polarLayer: $("polar-layer"),
    oilLayer: $("oil-layer"),
    emulsionLayer: $("emulsion-layer"),
    cloudLayer: $("cloud-layer"),
    crystalField: $("crystal-field"),
    settledSolids: $("settled-solids"),
    bubbleField: $("bubble-field"),
    heatRing: $("heat-ring"),
    temperaturePill: $("temperature-pill"),
    polarSwatch: $("polar-swatch"),
    oilSwatch: $("oil-swatch"),
    polarVolume: $("polar-volume"),
    oilVolume: $("oil-volume"),
    solidAmount: $("solid-amount"),
    polarRatio: $("polar-ratio"),
    livePh: $("live-ph"),
    liveContact: $("live-contact"),
    liveEmulsion: $("live-emulsion"),
    activeCount: $("active-count"),
    currentReactions: $("current-reactions"),
    eventCount: $("event-count"),
    eventList: $("event-list"),

    statusDot: $("status-dot"),
    inspectorTabs: $("inspector-tabs"),
    inspectorContent: $("inspector-content"),

    timelineMode: $("timeline-mode"),
    timelineCompound: $("timeline-compound"),
    timelineCanvas: $("timeline-canvas"),
    timelineLegend: $("timeline-legend"),
    toastRegion: $("toast-region"),
  };

  let currentProtocolId = "gentle_activation";
  let activeInspectorTab = "overview";
  let selectedCompoundId = "veiloside";
  let reactionFilter = "relevant";
  let lastFrame = performance.now();
  let lastRender = 0;
  let lastTimelineRender = 0;

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function format(value, digits = 2) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(digits) : "0";
  }

  function formatTime(seconds) {
    const total = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(total / 60);
    const secs = Math.floor(total % 60);
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function activeAmount(state, includeFilterCake = false) {
    if (!state) return 0;
    return state.polar + state.oil + state.solidSuspended + state.solidSettled + state.vapor
      + (includeFilterCake ? state.filterCake : 0);
  }

  function solidAmount(state) {
    return state ? state.solidSuspended + state.solidSettled : 0;
  }

  function selectedVessel() {
    return engine.vessels[engine.selectedVesselId];
  }

  function notify(message, tone = "info") {
    const toast = document.createElement("div");
    toast.className = `toast${tone === "error" ? " error" : ""}`;
    toast.textContent = message;
    elements.toastRegion.append(toast);
    window.setTimeout(() => toast.remove(), 3200);
  }

  function populateProtocols() {
    elements.protocolSelect.innerHTML = data.presets
      .slice()
      .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))
      .map((preset) => `<option value="${escapeHtml(preset.id)}">T${preset.tier} · ${escapeHtml(preset.name)}</option>`)
      .join("");
  }

  function populateSolvents() {
    elements.solventProduct.innerHTML = data.solvents.products
      .map((product) => `<option value="${escapeHtml(product.id)}">T${product.minimum_tier} · ${escapeHtml(product.name)}</option>`)
      .join("");
    updateSolventDescription();
  }

  function updateSolventDescription() {
    const product = solventProductsById[elements.solventProduct.value] || data.solvents.products[0];
    const blend = Object.entries(product.components)
      .map(([id, fraction]) => `${id === "ethanol" ? "spirit" : titleCase(id)} ${Math.round(fraction * 100)}%`)
      .join(" · ");
    elements.solventDescription.textContent = `${product.description} ${blend}.`;
  }

  function populateMixtures() {
    elements.mixtureList.innerHTML = (data.test_mixtures || []).map((mixture) => {
      const formula = Object.entries(mixture.compounds)
        .map(([id, amount]) => `${compoundsById[id]?.simulation?.formula || id} ${amount}`)
        .join(" + ");
      return `<button type="button" class="mixture-button" data-mixture="${escapeHtml(mixture.id)}">
        <strong>${escapeHtml(mixture.name)}</strong>
        <small>${escapeHtml(mixture.description)}</small>
        <code>${escapeHtml(formula)}</code>
      </button>`;
    }).join("");
  }

  function populateCompounds() {
    const focus = new Set(data.tuning.focus_compound_ids || []);
    const options = (items) => items.map((compound) => (
      `<option value="${escapeHtml(compound.id)}">${escapeHtml(compound.name)} · ${escapeHtml(titleCase(compound.family_id))}</option>`
    )).join("");
    const focused = data.compounds.filter((item) => focus.has(item.id)).sort((a, b) => a.name.localeCompare(b.name));
    const rest = data.compounds.filter((item) => !focus.has(item.id)).sort((a, b) => a.name.localeCompare(b.name));
    elements.compoundSelect.innerHTML = `<optgroup label="V2 vertical slice">${options(focused)}</optgroup><optgroup label="Full Codex">${options(rest)}</optgroup>`;
    elements.compoundSelect.value = selectedCompoundId;

    elements.timelineCompound.innerHTML = focused
      .map((compound) => `<option value="${escapeHtml(compound.id)}">${escapeHtml(compound.name)}</option>`)
      .join("");
    elements.timelineCompound.value = selectedCompoundId;
    renderCompoundPreview();
  }

  function renderCompoundPreview() {
    const compound = compoundsById[elements.compoundSelect.value];
    if (!compound) {
      elements.compoundPreview.innerHTML = "";
      return;
    }
    const affinity = compound.phase_affinity || {};
    const effects = Object.entries(compound.effects || {})
      .map(([id, value]) => `${effectsById[id]?.name || titleCase(id)} ${format(value, 2)}`)
      .join(" · ") || "No direct biological effect";
    elements.compoundPreview.innerHTML = `
      <i class="compound-dot" style="background:${escapeHtml(compound.physical?.color || "#ccc")}"></i>
      <div><strong>${escapeHtml(compound.name)} <code>${escapeHtml(compound.simulation?.formula || compound.id)}</code></strong>
      <p>${escapeHtml(compound.description || "")}</p>
      <small>Affinity W ${format(affinity.water)} · S ${format(affinity.ethanol)} · O ${format(affinity.oil)}<br>${escapeHtml(effects)}</small></div>`;
  }

  function createVisualParticles() {
    if (!elements.crystalField.children.length) {
      for (let index = 0; index < 28; index += 1) {
        const dot = document.createElement("i");
        dot.className = "crystal-dot";
        dot.style.left = `${10 + ((index * 37) % 79)}%`;
        dot.style.bottom = `${7 + ((index * 53) % 76)}%`;
        dot.style.transitionDelay = `${(index % 8) * 18}ms`;
        elements.crystalField.append(dot);
      }
    }
    if (!elements.bubbleField.children.length) {
      for (let index = 0; index < 18; index += 1) {
        const bubble = document.createElement("i");
        bubble.className = "bubble";
        const size = 3 + (index % 5);
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${8 + ((index * 41) % 84)}%`;
        bubble.style.animationDelay = `${-(index * 0.19)}s`;
        bubble.style.animationDuration = `${2.1 + (index % 6) * 0.21}s`;
        elements.bubbleField.append(bubble);
      }
    }
  }

  function bindEvents() {
    elements.protocolSelect.addEventListener("change", () => loadProtocol(elements.protocolSelect.value));
    elements.resetButton.addEventListener("click", () => loadProtocol(currentProtocolId));

    elements.solventProduct.addEventListener("change", updateSolventDescription);
    elements.addSolvent.addEventListener("click", () => addSelectedSolvent(Number(elements.solventVolume.value) || 20));
    document.querySelector(".quick-add-row")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-solvent-volume]");
      if (!button) return;
      addSelectedSolvent(Number(button.dataset.solventVolume));
    });

    elements.compoundSelect.addEventListener("change", () => {
      selectedCompoundId = elements.compoundSelect.value;
      renderCompoundPreview();
      if ([...elements.timelineCompound.options].some((option) => option.value === selectedCompoundId)) {
        elements.timelineCompound.value = selectedCompoundId;
      }
    });
    elements.addCompound.addEventListener("click", addSelectedCompound);
    elements.mixtureList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mixture]");
      if (!button) return;
      try {
        engine.addMixture(engine.selectedVesselId, button.dataset.mixture, 1);
        afterMutation(`${data.test_mixtures.find((item) => item.id === button.dataset.mixture)?.name || "Mixture"} added.`);
      } catch (error) {
        notify(error.message, "error");
      }
    });

    elements.apparatusControls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-apparatus]");
      if (!button) return;
      try {
        engine.setApparatus(engine.selectedVesselId, button.dataset.apparatus);
        afterMutation();
      } catch (error) {
        notify(error.message, "error");
      }
    });
    elements.distillTarget.addEventListener("change", () => {
      try {
        engine.setDistillTarget(engine.selectedVesselId, elements.distillTarget.value);
        afterMutation();
      } catch (error) {
        notify(error.message, "error");
      }
    });

    elements.targetTemperature.addEventListener("input", () => {
      const value = Number(elements.targetTemperature.value);
      elements.targetTempValue.textContent = String(value);
      engine.setTargetTemperature(engine.selectedVesselId, value);
      renderControls(selectedVessel());
    });
    document.querySelector(".temperature-presets")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-temperature]");
      if (!button) return;
      const value = Number(button.dataset.temperature);
      engine.setTargetTemperature(engine.selectedVesselId, value);
      elements.targetTemperature.value = String(value);
      elements.targetTempValue.textContent = String(value);
      render(true);
    });

    elements.mixingControls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mixing]");
      if (!button) return;
      try {
        engine.setMixing(engine.selectedVesselId, button.dataset.mixing);
        afterMutation();
      } catch (error) {
        notify(error.message, "error");
      }
    });

    elements.settleButton.addEventListener("click", () => {
      engine.settle(engine.selectedVesselId);
      afterMutation("Mixing stopped. Layers and solids will settle over time.");
    });
    elements.seedButton.addEventListener("click", () => {
      const vessel = selectedVessel();
      const selected = compoundsById[selectedCompoundId];
      const canSeed = Boolean(selected?.solubility?.polar?.crystallization?.enabled && vessel.compounds[selectedCompoundId]?.polar > 0.0001);
      engine.seedCrystals(engine.selectedVesselId, canSeed ? selectedCompoundId : null);
      afterMutation(canSeed ? `${selected.name} seeded.` : "Available crystallizable compounds seeded.");
    });
    elements.filterButton.addEventListener("click", () => {
      const captured = engine.filter(engine.selectedVesselId);
      afterMutation(`${format(captured, 2)} EU moved into the filter cake.`);
    });

    elements.separationTarget.addEventListener("change", renderSeparationQuality);
    elements.transferPolar.addEventListener("click", () => separate("polar"));
    elements.transferOil.addEventListener("click", () => separate("oil"));

    elements.vesselTabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-vessel]");
      if (!button) return;
      engine.selectVessel(button.dataset.vessel);
      const first = firstPresentCompound(selectedVessel());
      if (first) selectedCompoundId = first;
      normalizeTransferTargets();
      render(true);
    });

    elements.pauseButton.addEventListener("click", () => {
      engine.setRunning(!engine.running);
      renderTop();
    });
    elements.speedControls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-speed]");
      if (!button) return;
      engine.setSpeed(Number(button.dataset.speed));
      renderTop();
    });
    elements.stepControls.addEventListener("click", (event) => {
      const button = event.target.closest("[data-step]");
      if (!button) return;
      manualAdvance(Number(button.dataset.step));
    });

    elements.inspectorTabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-tab]");
      if (!button) return;
      activeInspectorTab = button.dataset.tab;
      renderInspector(selectedVessel(), engine.audit());
    });
    elements.inspectorContent.addEventListener("click", (event) => {
      const row = event.target.closest("[data-compound]");
      if (row) {
        selectedCompoundId = row.dataset.compound;
        if ([...elements.compoundSelect.options].some((option) => option.value === selectedCompoundId)) {
          elements.compoundSelect.value = selectedCompoundId;
          renderCompoundPreview();
        }
        if ([...elements.timelineCompound.options].some((option) => option.value === selectedCompoundId)) {
          elements.timelineCompound.value = selectedCompoundId;
        }
        renderInspector(selectedVessel(), engine.audit());
      }
    });
    elements.inspectorContent.addEventListener("change", (event) => {
      if (event.target.id === "reaction-filter") {
        reactionFilter = event.target.value;
        renderInspector(selectedVessel(), engine.audit());
      }
    });

    elements.timelineMode.addEventListener("change", () => {
      elements.timelineCompound.style.display = elements.timelineMode.value === "compound" ? "block" : "none";
      drawTimeline(selectedVessel());
    });
    elements.timelineCompound.addEventListener("change", () => drawTimeline(selectedVessel()));

    elements.exportButton.addEventListener("click", exportState);
    window.addEventListener("resize", () => drawTimeline(selectedVessel()));
  }

  function addSelectedSolvent(amount) {
    try {
      const product = solventProductsById[elements.solventProduct.value];
      engine.addSolventProduct(engine.selectedVesselId, product.id, amount);
      afterMutation(`${amount} mL ${product.name} added to ${selectedVessel().name}.`);
    } catch (error) {
      notify(error.message, "error");
    }
  }

  function addSelectedCompound() {
    try {
      const id = elements.compoundSelect.value;
      const amount = Number(elements.compoundAmount.value) || 1;
      engine.addCompound(engine.selectedVesselId, id, amount, elements.compoundPhase.value);
      selectedCompoundId = id;
      afterMutation(`${compoundsById[id].name} added to ${selectedVessel().name}.`);
    } catch (error) {
      notify(error.message, "error");
    }
  }

  function separate(layer) {
    try {
      const target = elements.separationTarget.value;
      const result = engine.separateLayer(engine.selectedVesselId, layer, target);
      afterMutation(`${titleCase(layer)} layer transferred. Estimated carryover ${format(result.contaminationFraction * 100, 1)}%.`);
    } catch (error) {
      notify(error.message, "error");
    }
  }

  function manualAdvance(seconds) {
    engine.advance(seconds);
    engine.refresh();
    render(true);
  }

  function afterMutation(message = null) {
    engine.refresh();
    if (message) notify(message);
    render(true);
  }

  function loadProtocol(id) {
    currentProtocolId = presetsById[id] ? id : "blank_lab";
    engine.reset(currentProtocolId);
    engine.setRunning(false);
    engine.selectVessel("main");
    engine.refresh();
    selectedCompoundId = firstPresentCompound(engine.vessels.main) || data.tuning.focus_compound_ids[0];
    elements.protocolSelect.value = currentProtocolId;
    if ([...elements.compoundSelect.options].some((option) => option.value === selectedCompoundId)) {
      elements.compoundSelect.value = selectedCompoundId;
      renderCompoundPreview();
    }
    if ([...elements.timelineCompound.options].some((option) => option.value === selectedCompoundId)) {
      elements.timelineCompound.value = selectedCompoundId;
    }
    renderProtocol();
    normalizeTransferTargets();
    render(true);
  }

  function firstPresentCompound(vessel) {
    return Object.entries(vessel.compounds)
      .filter(([, state]) => activeAmount(state, true) > 0.0001)
      .sort((a, b) => activeAmount(b[1], true) - activeAmount(a[1], true))[0]?.[0] || null;
  }

  function renderProtocol() {
    const preset = presetsById[currentProtocolId];
    elements.protocolName.textContent = preset.name;
    elements.protocolSummary.textContent = preset.summary;
    elements.protocolGoal.textContent = preset.goal;
  }

  function normalizeTransferTargets() {
    const source = engine.selectedVesselId;
    [elements.separationTarget, elements.distillTarget].forEach((select) => {
      [...select.options].forEach((option) => { option.disabled = option.value === source; });
      if (select.value === source) select.value = vesselIds.find((id) => id !== source) || "main";
    });
    if (selectedVessel().distillTarget === source) {
      selectedVessel().distillTarget = elements.distillTarget.value;
    } else {
      elements.distillTarget.value = selectedVessel().distillTarget;
    }
  }

  function render(forceTimeline = false) {
    const snapshot = engine.snapshot();
    const vessel = snapshot.vessels[snapshot.selectedVesselId];
    renderTop(snapshot.audit);
    renderControls(vessel);
    renderVesselTabs();
    renderVessel(vessel);
    renderCurrentReactions(vessel);
    renderEvents(snapshot.eventLog);
    renderInspector(vessel, snapshot.audit);
    if (forceTimeline || performance.now() - lastTimelineRender > 350) {
      drawTimeline(vessel);
      lastTimelineRender = performance.now();
    }
  }

  function renderTop(audit = engine.audit()) {
    elements.codexBadge.textContent = `Codex ${data.meta.codex_version}`;
    elements.topologyBadge.textContent = `${data.compounds.length} compounds · ${data.reactions.length} reactions`;
    elements.auditBadge.textContent = audit.healthy ? "Matter balanced" : "Audit discrepancy";
    elements.auditBadge.classList.toggle("bad", !audit.healthy);
    elements.simTime.textContent = formatTime(engine.simTimeS);
    elements.pauseButton.textContent = engine.running ? "Pause" : "Run";
    elements.pauseButton.classList.toggle("button-primary", engine.running);
    elements.speedControls.querySelectorAll("[data-speed]").forEach((button) => {
      button.classList.toggle("active", Number(button.dataset.speed) === engine.speed);
    });
  }

  function renderControls(vessel) {
    elements.targetTemperature.value = String(Math.round(vessel.targetTemperatureC));
    elements.targetTempValue.textContent = String(Math.round(vessel.targetTemperatureC));
    elements.apparatusControls.querySelectorAll("[data-apparatus]").forEach((button) => {
      button.classList.toggle("active", button.dataset.apparatus === vessel.apparatus);
    });
    elements.mixingControls.querySelectorAll("[data-mixing]").forEach((button) => {
      button.classList.toggle("active", button.dataset.mixing === vessel.mixing);
    });
    elements.distillTarget.value = vessel.distillTarget;
    elements.distillTarget.closest(".inline-fields").style.opacity = vessel.apparatus === "distillation" ? "1" : ".45";
    elements.distillTarget.disabled = vessel.apparatus !== "distillation";
    elements.filterButton.disabled = engine.totalSolids(vessel) <= 0.0001;
    elements.transferPolar.disabled = engine.polarVolume(vessel) <= 0.0001;
    elements.transferOil.disabled = vessel.solvents.carrier_oil <= 0.0001;
    renderSeparationQuality();
  }

  function renderSeparationQuality() {
    const vessel = selectedVessel();
    const contamination = clamp(0.01 + vessel.emulsion * 0.24, 0.01, 0.26);
    const quality = vessel.emulsion < 0.12 ? "Clear" : vessel.emulsion < 0.35 ? "Recovering" : vessel.emulsion < 0.7 ? "Clouded" : "Dense emulsion";
    elements.separationQuality.innerHTML = `<span>Interface</span><strong>${quality}</strong><small>Estimated carryover ${format(contamination * 100, 1)}%</small>`;
  }

  function renderVesselTabs() {
    elements.vesselTabs.querySelectorAll("[data-vessel]").forEach((button) => {
      button.classList.toggle("active", button.dataset.vessel === engine.selectedVesselId);
    });
    const volume = (id) => engine.totalLiquidVolume(engine.vessels[id]);
    elements.tabMainVolume.textContent = `${format(volume("main"), 1)} mL`;
    elements.tabAVolume.textContent = `${format(volume("receiver_a"), 1)} mL`;
    elements.tabBVolume.textContent = `${format(volume("receiver_b"), 1)} mL`;
  }

  function renderVessel(vessel) {
    const polar = engine.polarVolume(vessel);
    const oil = vessel.solvents.carrier_oil;
    const total = polar + oil;
    const visualCapacity = Math.max(120, total);
    const polarHeight = polar / visualCapacity * 76;
    const oilHeight = oil / visualCapacity * 76;
    const appearance = vessel.appearance || {};
    const suspended = Object.values(vessel.compounds).reduce((sum, state) => sum + state.solidSuspended, 0);
    const settled = Object.values(vessel.compounds).reduce((sum, state) => sum + state.solidSettled, 0);

    elements.selectedVesselName.textContent = vessel.name;
    elements.apparatusLabel.textContent = apparatusLabel(vessel.apparatus);
    elements.apparatusVisual.classList.toggle("visible", ["reflux", "distillation"].includes(vessel.apparatus));
    elements.polarLayer.style.height = `${polarHeight}%`;
    elements.polarLayer.style.backgroundColor = appearance.polarColor || "#24242c";
    elements.polarLayer.style.opacity = polar > 0.001 ? String(appearance.polarOpacity || 0.76) : "0";
    elements.oilLayer.style.height = `${oilHeight}%`;
    elements.oilLayer.style.bottom = `${polarHeight}%`;
    elements.oilLayer.style.backgroundColor = appearance.oilColor || "#24242c";
    elements.oilLayer.style.opacity = oil > 0.001 ? String(appearance.oilOpacity || 0.8) : "0";
    elements.emulsionLayer.style.opacity = String(clamp(vessel.emulsion * 0.85, 0, 0.85));
    elements.cloudLayer.style.opacity = String(clamp(appearance.cloudiness || 0, 0, 0.72));
    elements.settledSolids.style.height = `${clamp(Math.sqrt(settled) * 4.4, 0, 24)}%`;
    elements.settledSolids.style.backgroundColor = appearance.solidColor || "#bdb7cc";
    elements.temperaturePill.textContent = `${format(vessel.temperatureC, 1)}°C`;
    elements.heatRing.style.opacity = String(clamp((vessel.temperatureC - 35) / 68, 0, 0.85));
    elements.bubbleField.style.opacity = String(clamp((vessel.temperatureC - 45) / 45, 0, 0.92));

    const crystalVisibility = clamp((suspended + settled) / 5, 0, 1);
    [...elements.crystalField.children].forEach((dot, index) => {
      const threshold = index / Math.max(1, elements.crystalField.children.length - 1);
      dot.style.opacity = crystalVisibility > threshold ? String(0.35 + crystalVisibility * 0.55) : "0";
      dot.style.backgroundColor = appearance.solidColor || "#ddd";
      dot.style.color = appearance.solidColor || "#ddd";
    });

    elements.polarSwatch.style.backgroundColor = appearance.polarColor || "#24242c";
    elements.oilSwatch.style.backgroundColor = appearance.oilColor || "#24242c";
    elements.polarVolume.textContent = `${format(polar, 1)} mL`;
    elements.oilVolume.textContent = `${format(oil, 1)} mL`;
    elements.solidAmount.textContent = `${format(suspended + settled, 2)} EU`;
    elements.polarRatio.textContent = polar > 0.001 ? `${format(engine.waterFraction(vessel) * 100, 0)}% / ${format(engine.ethanolFraction(vessel) * 100, 0)}%` : "—";
    elements.livePh.textContent = format(engine.acidityIndex(vessel), 2);
    elements.liveContact.textContent = `${format(engine.contactFactor(vessel) * 100, 0)}%`;
    elements.liveEmulsion.textContent = `${format(vessel.emulsion * 100, 0)}%`;
    elements.activeCount.textContent = String(vessel.activeReactionIds.length);
  }

  function apparatusLabel(mode) {
    if (mode === "open") return "Open vessel";
    if (mode === "covered") return "Covered infusion";
    if (mode === "reflux") return "Reflux condenser";
    return "Distillation train";
  }

  function renderCurrentReactions(vessel) {
    const active = vessel.activeReactionIds
      .map((id) => vessel.reactionStatus[id])
      .filter(Boolean)
      .sort((a, b) => b.rateEuPerS - a.rateEuPerS)
      .slice(0, 8);
    elements.currentReactions.innerHTML = active.length ? active.map((status) => `
      <div class="reaction-chip"><i class="pulse"></i><div><strong>${escapeHtml(status.name)}</strong><small>${format(status.rateEuPerS, 4)} EU/s${status.competitionScale < 0.999 ? ` · ${format(status.competitionScale * 100, 0)}% share` : ""}</small></div></div>`).join("")
      : '<span class="no-active">No reaction currently progressing. The Reactions tab explains nearby blockers.</span>';
  }

  function renderEvents(events) {
    const relevant = events.filter((entry) => !entry.vesselId || entry.vesselId === engine.selectedVesselId).slice(0, 35);
    elements.eventCount.textContent = `${relevant.length} shown`;
    elements.eventList.innerHTML = relevant.length ? relevant.map((entry) => `
      <article class="event-row ${escapeHtml(entry.type)}"><time>${formatTime(entry.timeS)}</time><i class="event-dot"></i><p>${escapeHtml(entry.message)}</p></article>`).join("")
      : '<p class="empty-state">No observations recorded.</p>';
  }

  function interfaceState(vessel) {
    if (engine.polarVolume(vessel) <= 0.001 || vessel.solvents.carrier_oil <= 0.001) return "Single liquid phase";
    if (vessel.emulsion >= 0.7) return "Dense emulsion";
    if (vessel.emulsion >= 0.35) return "Clouded interface";
    if (vessel.emulsion >= 0.12) return "Layers recovering";
    return "Distinct layers";
  }

  function effectProfile(effects) {
    const entries = Object.entries(effects || {}).filter(([, value]) => value > 0.03).sort((a, b) => b[1] - a[1]);
    const dominant = entries.slice(0, 3).map(([id]) => effectsById[id]?.name || titleCase(id));
    const risk = (effects?.toxicity || 0) + (effects?.confusion || 0) * 0.7 + (effects?.nausea || 0) * 0.5;
    return {
      title: dominant.length ? dominant.join(" · ") : "Inert or weak preparation",
      entries,
      risk,
    };
  }

  function renderInspector(vessel, audit) {
    elements.inspectorTabs.querySelectorAll("[data-tab]").forEach((button) => {
      button.classList.toggle("active", button.dataset.tab === activeInspectorTab);
    });
    elements.statusDot.classList.toggle("bad", !audit.healthy);
    elements.statusDot.title = audit.healthy ? "Matter ledger balanced" : "Matter discrepancy detected";

    if (activeInspectorTab === "overview") elements.inspectorContent.innerHTML = overviewMarkup(vessel);
    if (activeInspectorTab === "compounds") elements.inspectorContent.innerHTML = compoundsMarkup(vessel);
    if (activeInspectorTab === "reactions") elements.inspectorContent.innerHTML = reactionsMarkup(vessel);
    if (activeInspectorTab === "solids") elements.inspectorContent.innerHTML = solidsMarkup(vessel);
    if (activeInspectorTab === "audit") elements.inspectorContent.innerHTML = auditMarkup(audit);
  }

  function overviewMarkup(vessel) {
    const polar = engine.polarVolume(vessel);
    const total = engine.totalLiquidVolume(vessel);
    const suspended = Object.values(vessel.compounds).reduce((sum, state) => sum + state.solidSuspended, 0);
    const settled = Object.values(vessel.compounds).reduce((sum, state) => sum + state.solidSettled, 0);
    const filterCake = Object.values(vessel.compounds).reduce((sum, state) => sum + state.filterCake, 0);
    const profile = effectProfile(vessel.effects);
    const metrics = [
      ["Temperature", `${format(vessel.temperatureC, 1)}°C`, `Target ${format(vessel.targetTemperatureC, 0)}°C`],
      ["Total liquid", `${format(total, 1)} mL`, titleCase(vessel.apparatus)],
      ["Acidity index", format(engine.acidityIndex(vessel), 2), acidityDescription(engine.acidityIndex(vessel))],
      ["Water / spirit", polar > 0.001 ? `${format(engine.waterFraction(vessel) * 100, 0)} / ${format(engine.ethanolFraction(vessel) * 100, 0)}` : "—", "inside polar phase"],
      ["Oil fraction", `${format(engine.oilFraction(vessel) * 100, 0)}%`, `${format(vessel.solvents.carrier_oil, 1)} mL oil`],
      ["Oxygen exposure", `${format(engine.oxygenExposure(vessel) * 100, 0)}%`, titleCase(vessel.apparatus)],
      ["Interface contact", `${format(engine.contactFactor(vessel) * 100, 0)}%`, interfaceState(vessel)],
      ["Cloudiness", `${format((vessel.appearance?.cloudiness || 0) * 100, 0)}%`, `${format(vessel.emulsion * 100, 0)}% emulsion`],
    ];
    const effects = profile.entries.slice(0, 10);
    return `
      <div class="metric-grid">${metrics.map(([label, value, note]) => `<div class="metric-card"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(note)}</small></div>`).join("")}</div>
      <h3 class="inspector-section-title">Derived potion effects</h3>
      ${effects.length ? `<div class="effect-list">${effects.map(([id, value]) => {
        const width = clamp(value / 8 * 100, 2, 100);
        return `<div class="effect-row"><span>${escapeHtml(effectsById[id]?.name || titleCase(id))}</span><div class="bar"><i style="width:${width}%"></i></div><b>${format(value, 2)}</b></div>`;
      }).join("")}</div><div class="metric-card" style="margin-top:9px"><span>Outcome profile</span><strong style="font-size:12px">${escapeHtml(profile.title)}</strong><small>Risk index ${format(profile.risk, 2)}</small></div>` : '<div class="empty-state">No meaningful biological effect is present yet.</div>'}
      <h3 class="inspector-section-title">Physical readout</h3>
      <div class="metric-grid">
        <div class="metric-card"><span>Polar phase</span><strong>${format(polar, 1)} mL</strong><small>${vessel.appearance?.polarColor || "—"}</small></div>
        <div class="metric-card"><span>Oil phase</span><strong>${format(vessel.solvents.carrier_oil, 1)} mL</strong><small>${vessel.appearance?.oilColor || "—"}</small></div>
        <div class="metric-card"><span>Suspended solid</span><strong>${format(suspended, 2)} EU</strong><small>moves under stirring</small></div>
        <div class="metric-card"><span>Settled solid</span><strong>${format(settled, 2)} EU</strong><small>available to filter</small></div>
        <div class="metric-card"><span>Filter cake</span><strong>${format(filterCake, 2)} EU</strong><small>removed from liquid</small></div>
        <div class="metric-card"><span>Mixing</span><strong>${escapeHtml(titleCase(vessel.mixing))}</strong><small>${escapeHtml(interfaceState(vessel))}</small></div>
      </div>`;
  }

  function acidityDescription(value) {
    if (value < 4.5) return "strongly acidic";
    if (value < 6.5) return "mildly acidic";
    if (value > 9.5) return "strongly basic";
    if (value > 7.5) return "mildly basic";
    return "near neutral";
  }

  function compoundsMarkup(vessel) {
    const rows = Object.entries(vessel.compounds)
      .map(([id, state]) => ({ id, state, total: activeAmount(state) }))
      .filter((item) => item.total > 0.0001 || item.state.filterCake > 0.0001)
      .sort((a, b) => b.total - a.total || compoundsById[a.id].name.localeCompare(compoundsById[b.id].name));
    if (!rows.length) return '<div class="empty-state">No compounds present. Add a controlled reagent or load a protocol.</div>';
    if (!rows.some((row) => row.id === selectedCompoundId)) selectedCompoundId = rows[0].id;
    const compound = compoundsById[selectedCompoundId];
    const state = vessel.compounds[selectedCompoundId];
    const affinity = compound.phase_affinity || {};
    const effectText = Object.entries(compound.effects || {}).map(([id, value]) => `${effectsById[id]?.name || titleCase(id)} ${value}`).join(" · ") || "No direct effect";
    const saturation = vessel.saturation[selectedCompoundId];
    return `
      <table class="compound-table"><thead><tr><th>Compound</th><th>Polar</th><th>Oil</th><th>Solid</th><th>Vapor</th></tr></thead><tbody>
        ${rows.map(({ id, state: rowState }) => {
          const item = compoundsById[id];
          return `<tr data-compound="${escapeHtml(id)}" class="${id === selectedCompoundId ? "selected" : ""}"><td><span class="compound-name-cell"><i style="background:${escapeHtml(item.physical?.color || "#ccc")}"></i><span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.simulation?.formula || item.id)}</small></span></span></td><td class="${rowState.polar < .0001 ? "number-zero" : ""}">${format(rowState.polar, 2)}</td><td class="${rowState.oil < .0001 ? "number-zero" : ""}">${format(rowState.oil, 2)}</td><td class="${solidAmount(rowState) < .0001 ? "number-zero" : ""}">${format(solidAmount(rowState), 2)}</td><td class="${rowState.vapor < .0001 ? "number-zero" : ""}">${format(rowState.vapor, 2)}</td></tr>`;
        }).join("")}
      </tbody></table>
      <article class="solid-card" style="margin-top:12px;border-color:${escapeHtml(compound.physical?.color || "#444")}55">
        <div class="solid-head"><strong>${escapeHtml(compound.name)} <code>${escapeHtml(compound.simulation?.formula || compound.id)}</code></strong><span>${format(activeAmount(state, true), 2)} EU total</span></div>
        <p style="color:var(--muted);font-size:9px;line-height:1.45">${escapeHtml(compound.description || "")}</p>
        <div class="solid-stats">
          <div><span>Water aff.</span><b>${format(affinity.water)}</b></div><div><span>Spirit aff.</span><b>${format(affinity.ethanol)}</b></div><div><span>Oil aff.</span><b>${format(affinity.oil)}</b></div><div><span>Filter</span><b>${format(state.filterCake, 2)}</b></div>
        </div>
        <p style="color:var(--dim);font-size:8px;line-height:1.4;margin:8px 0 0">${escapeHtml(effectText)}${saturation ? ` · Saturation ${format(saturation.ratio, 2)}×` : ""}</p>
      </article>`;
  }

  function reactionEquation(reaction) {
    const term = (entry) => {
      const compound = compoundsById[entry.compound_id];
      const coefficient = entry.coefficient && entry.coefficient !== 1 ? `${entry.coefficient} ` : "";
      return `${coefficient}${compound?.name || entry.compound_id}`;
    };
    return `${reaction.reactants.map(term).join(" + ")} → ${reaction.products.map(term).join(" + ")}`;
  }

  function reactionRelevant(reaction, vessel) {
    return [...reaction.reactants, ...reaction.products].some((term) => activeAmount(vessel.compounds[term.compound_id], true) > 0.0001)
      || vessel.reactionStatus[reaction.id]?.active;
  }

  function reactionsMarkup(vessel) {
    let reactions = data.reactions.slice();
    if (reactionFilter === "active") reactions = reactions.filter((reaction) => vessel.reactionStatus[reaction.id]?.active);
    if (reactionFilter === "relevant") reactions = reactions.filter((reaction) => reactionRelevant(reaction, vessel));
    reactions.sort((a, b) => {
      const aStatus = vessel.reactionStatus[a.id] || {};
      const bStatus = vessel.reactionStatus[b.id] || {};
      return (bStatus.rateEuPerS || 0) - (aStatus.rateEuPerS || 0)
        || (aStatus.blockers?.length || 99) - (bStatus.blockers?.length || 99)
        || a.name.localeCompare(b.name);
    });
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:9px;gap:8px"><span class="inspector-section-title" style="margin:0">Reaction diagnostics</span><select id="reaction-filter" class="select compact-select" style="width:130px"><option value="relevant" ${reactionFilter === "relevant" ? "selected" : ""}>Relevant</option><option value="active" ${reactionFilter === "active" ? "selected" : ""}>Active only</option><option value="all" ${reactionFilter === "all" ? "selected" : ""}>All Codex</option></select></div>
      <div class="reaction-list">${reactions.length ? reactions.map((reaction) => {
        const status = vessel.reactionStatus[reaction.id] || { blockers: ["Not evaluated"], rateEuPerS: 0, competitionScale: 1, catalystsPresent: [] };
        const active = status.rateEuPerS > 0.00001;
        const blockers = (status.blockers || []).slice(0, 5);
        return `<article class="reaction-card ${active ? "active" : ""}"><div class="reaction-card-head"><strong>${escapeHtml(reaction.name)}</strong><span class="rate">${active ? `${format(status.rateEuPerS, 4)} EU/s` : "blocked"}</span></div><p>${escapeHtml(reactionEquation(reaction))}</p><p>${escapeHtml(reaction.description || "")}</p>${blockers.length && !active ? `<ul class="blocker-list">${blockers.map((blocker) => `<li>${escapeHtml(blocker)}</li>`).join("")}</ul>` : ""}<div class="reaction-meta"><span class="mini-tag">${escapeHtml(titleCase(reaction.kind))}</span><span class="mini-tag">T${reaction.progression?.minimum_tier ?? 0}</span><span class="mini-tag">${escapeHtml(titleCase(reaction.locus))}</span>${status.catalystsPresent?.length ? `<span class="mini-tag good">Catalyst ${escapeHtml(status.catalystsPresent.join(", "))}</span>` : ""}${status.competitionScale < 0.999 ? `<span class="mini-tag warn">Competition ${format(status.competitionScale * 100, 0)}%</span>` : ""}</div></article>`;
      }).join("") : '<div class="empty-state">No reactions match this filter.</div>'}</div>`;
  }

  function solidsMarkup(vessel) {
    const rows = Object.entries(vessel.saturation || {})
      .filter(([id, saturation]) => activeAmount(vessel.compounds[id], true) > 0.0001 || saturation.ratio > 0.001)
      .sort((a, b) => b[1].ratio - a[1].ratio);
    const allSolidRows = Object.entries(vessel.compounds)
      .filter(([, state]) => solidAmount(state) > 0.0001 || state.filterCake > 0.0001)
      .sort((a, b) => solidAmount(b[1]) - solidAmount(a[1]));
    const suspended = allSolidRows.reduce((sum, [, state]) => sum + state.solidSuspended, 0);
    const settled = allSolidRows.reduce((sum, [, state]) => sum + state.solidSettled, 0);
    const filtered = allSolidRows.reduce((sum, [, state]) => sum + state.filterCake, 0);
    return `
      <div class="metric-grid" style="margin-bottom:10px"><div class="metric-card"><span>Suspended</span><strong>${format(suspended, 2)} EU</strong><small>moves with stirring</small></div><div class="metric-card"><span>Settled</span><strong>${format(settled, 2)} EU</strong><small>available to filter</small></div><div class="metric-card"><span>Filter cake</span><strong>${format(filtered, 2)} EU</strong><small>isolated material</small></div><div class="metric-card"><span>Crystals tracked</span><strong>${rows.length}</strong><small>solubility models</small></div></div>
      <h3 class="inspector-section-title">Saturation and crystallization</h3>
      ${rows.length ? rows.map(([id, saturation]) => {
        const state = vessel.compounds[id];
        const ratio = Number.isFinite(saturation.ratio) ? saturation.ratio : 99;
        const width = clamp(ratio / 1.5 * 100, 0, 100);
        const status = vessel.nucleated[id] ? "nucleated" : vessel.seeded[id] ? "seeded" : ratio > 1 ? "supersaturated" : "dissolved";
        return `<article class="solid-card"><div class="solid-head"><strong>${escapeHtml(compoundsById[id].name)}</strong><span>${format(ratio, 2)}×</span></div><div class="saturation-track"><i style="width:${width}%"></i></div><div class="solid-stats"><div><span>Capacity</span><b>${format(saturation.capacity, 2)}</b></div><div><span>Dissolved</span><b>${format(state.polar, 2)}</b></div><div><span>Suspended</span><b>${format(state.solidSuspended, 2)}</b></div><div><span>Settled</span><b>${format(state.solidSettled, 2)}</b></div></div><p style="color:var(--dim);font-size:8px;margin:7px 0 0">${escapeHtml(status)}</p></article>`;
      }).join("") : '<div class="empty-state">No crystallizable compound is currently dissolved in a polar phase.</div>'}
      <h3 class="inspector-section-title">Solid inventory</h3>
      ${allSolidRows.length ? `<table class="audit-table">${allSolidRows.map(([id, state]) => `<tr><td>${escapeHtml(compoundsById[id]?.name || id)}</td><td>${format(state.solidSuspended, 2)} sus · ${format(state.solidSettled, 2)} set · ${format(state.filterCake, 2)} filter</td></tr>`).join("")}</table>` : '<div class="empty-state">No solids or filter cake present.</div>'}`;
  }

  function auditMarkup(audit) {
    const discrepancies = Object.entries(audit.compoundDiscrepancy)
      .filter(([, value]) => Math.abs(value) > 1e-8)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    return `
      <div class="audit-summary ${audit.healthy ? "" : "bad"}"><strong>${audit.healthy ? "Inventory ledger balanced" : "Inventory discrepancy detected"}</strong><p>Maximum solvent error ${audit.maxSolventError.toExponential(2)} · compound error ${audit.maxCompoundError.toExponential(2)}.</p></div>
      <h3 class="inspector-section-title">Solvent inventory across all vessels</h3>
      <table class="audit-table">${Object.keys(audit.solventCurrent).map((id) => `<tr><td>${escapeHtml(id === "ethanol" ? "Spirit" : titleCase(id))}</td><td>${format(audit.solventCurrent[id], 3)} mL · Δ ${Number(audit.solventDiscrepancy[id]).toExponential(1)}</td></tr>`).join("")}</table>
      <h3 class="inspector-section-title">Recorded losses</h3>
      <table class="audit-table">${Object.entries(engine.ledger.solventLost).map(([id, value]) => `<tr><td>${escapeHtml(id === "ethanol" ? "Spirit" : titleCase(id))}</td><td>${format(value, 3)} mL</td></tr>`).join("")}</table>
      <h3 class="inspector-section-title">Compound discrepancies</h3>
      ${discrepancies.length ? `<table class="audit-table">${discrepancies.map(([id, value]) => `<tr><td>${escapeHtml(compoundsById[id]?.name || id)}</td><td>Δ ${Number(value).toExponential(3)}</td></tr>`).join("")}</table>` : '<div class="empty-state">All compound inventories reconcile within tolerance.</div>'}`;
  }

  function drawTimeline(vessel) {
    const canvas = elements.timelineCanvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = 170;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#11151c";
    ctx.fillRect(0, 0, width, height);
    const history = vessel.history || [];
    if (history.length < 2) {
      ctx.fillStyle = "rgba(154,166,182,.72)";
      ctx.font = "11px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("Timeline begins after one simulated second.", width / 2, height / 2);
      elements.timelineLegend.innerHTML = "";
      return;
    }

    const mode = elements.timelineMode.value;
    let series;
    let unit;
    if (mode === "temperature") {
      series = [{ name: "Temperature", color: "#e69b72", values: history.map((point) => point.temperatureC) }];
      unit = "°C";
    } else if (mode === "solvents") {
      series = [
        { name: "Water", color: "#8bcff0", values: history.map((point) => point.water) },
        { name: "Spirit", color: "#e9d18b", values: history.map((point) => point.ethanol) },
        { name: "Oil", color: "#d2ac62", values: history.map((point) => point.oil) },
      ];
      unit = "mL";
    } else {
      const id = elements.timelineCompound.value;
      const compound = compoundsById[id];
      series = [{ name: compound?.name || titleCase(id), color: compound?.physical?.color || "#a98bff", values: history.map((point) => point.compounds[id] || 0) }];
      unit = "EU";
    }

    const margin = { left: 42, right: 13, top: 14, bottom: 26 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const values = series.flatMap((item) => item.values);
    let minimum = Math.min(...values);
    let maximum = Math.max(...values);
    if (Math.abs(maximum - minimum) < 0.001) {
      minimum = Math.max(0, minimum - 1);
      maximum += 1;
    } else {
      const padding = (maximum - minimum) * 0.08;
      minimum = Math.max(0, minimum - padding);
      maximum += padding;
    }
    const minTime = history[0].timeS;
    const maxTime = history.at(-1).timeS;
    const xFor = (time) => margin.left + (time - minTime) / Math.max(1, maxTime - minTime) * plotWidth;
    const yFor = (value) => margin.top + (maximum - value) / Math.max(0.0001, maximum - minimum) * plotHeight;

    ctx.strokeStyle = "rgba(73,86,108,.45)";
    ctx.fillStyle = "rgba(154,166,182,.7)";
    ctx.font = "9px ui-monospace, monospace";
    ctx.lineWidth = 1;
    for (let index = 0; index <= 4; index += 1) {
      const y = margin.top + plotHeight * index / 4;
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(width - margin.right, y);
      ctx.stroke();
      const value = maximum - (maximum - minimum) * index / 4;
      ctx.textAlign = "right";
      ctx.fillText(`${value.toFixed(value >= 10 ? 0 : 1)}${unit}`, margin.left - 6, y + 3);
    }
    for (let index = 0; index <= 4; index += 1) {
      const x = margin.left + plotWidth * index / 4;
      const time = minTime + (maxTime - minTime) * index / 4;
      ctx.textAlign = "center";
      ctx.fillText(formatTime(time), x, height - 9);
    }
    for (const item of series) {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      item.values.forEach((value, index) => {
        const x = xFor(history[index].timeS);
        const y = yFor(value);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    elements.timelineLegend.innerHTML = series.map((item) => `<span><i style="background:${escapeHtml(item.color)}"></i>${escapeHtml(item.name)}</span>`).join("");
  }

  function exportState() {
    const blob = new Blob([engine.exportState()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `alchemy-lab-v2-${currentProtocolId}-${Math.floor(engine.simTimeS)}s.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify("Lab state exported as JSON.");
  }

  function animationFrame(now) {
    const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (engine.running) {
      try {
        engine.step(delta);
      } catch (error) {
        engine.setRunning(false);
        notify(`Simulation paused: ${error.message}`, "error");
        console.error(error);
      }
      if (now - lastRender > 90) {
        render(false);
        lastRender = now;
      }
    }
    requestAnimationFrame(animationFrame);
  }

  function initialize() {
    populateProtocols();
    populateSolvents();
    populateMixtures();
    populateCompounds();
    createVisualParticles();
    bindEvents();
    elements.timelineCompound.style.display = "none";
    loadProtocol(currentProtocolId);
    window.AlchemyLabV2App = {
      engine,
      loadProtocol,
      render,
      manualAdvance,
      data,
    };
    requestAnimationFrame(animationFrame);
  }

  initialize();
})();
