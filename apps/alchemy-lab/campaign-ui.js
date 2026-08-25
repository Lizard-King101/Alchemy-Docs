(function () {
  "use strict";

  const app = window.AlchemyLabV2App;
  const data = window.AlchemyCodexData;
  const LotGenerator = window.AlchemyLotGenerator;
  const IngredientModel = window.AlchemyIngredientModel;
  const Storage = window.AlchemyStorageModel;
  const Save = window.AlchemySaveModel;
  const Offline = window.AlchemyOfflineSimulation;
  if (!app || !data || !LotGenerator || !IngredientModel || !Storage || !Save || !Offline) return;

  const SAVE_KEY = "alchemy_lab_v2_1a_campaign";
  const ingredientsById = Object.fromEntries(data.ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const $ = (id) => document.getElementById(id);
  const elements = {
    status: $("campaign-status"),
    ingredient: $("ingredient-select"),
    region: $("ingredient-region"),
    season: $("ingredient-season"),
    supplier: $("ingredient-supplier"),
    grade: $("ingredient-grade"),
    seed: $("ingredient-seed"),
    generate: $("generate-lot"),
    lotResult: $("lot-result"),
    dry: $("dry-portion"),
    crush: $("crush-portion"),
    addPortion: $("add-portion"),
    bottleLabel: $("bottle-label"),
    bottleVessel: $("bottle-vessel"),
    containerList: $("container-list"),
    sampleSource: $("sample-source"),
    sampleDestination: $("sample-destination"),
    sampleVolume: $("sample-volume"),
    sampleMode: $("sample-mode"),
    takeSample: $("take-sample"),
    save: $("save-campaign"),
    load: $("load-campaign"),
    offlineSeconds: $("offline-seconds"),
    advanceStorage: $("advance-storage"),
    returnSummary: $("return-summary"),
  };

  let memorySave = null;

  function createInitialStorage() {
    let storage = Storage.createStorageState();
    const initial = [
      ["container_vial_a", "test_vial_5ml", "workbench"],
      ["container_vial_b", "test_vial_5ml", "workbench"],
      ["container_bottle_a", "storage_bottle_50ml", "open_shelf"],
      ["container_bottle_b", "storage_bottle_50ml", "dark_cabinet"],
      ["container_flask_a", "storage_flask_150ml", "workbench"],
    ];
    for (const [containerId, typeId, locationId] of initial) {
      storage = Storage.registerContainer(storage, Storage.createCleanContainer(containerId, typeId));
      storage = Storage.moveContainer(storage, containerId, locationId);
    }
    return storage;
  }

  const initialTimestamp = new Date().toISOString();
  const state = {
    storage: createInitialStorage(),
    lots: [],
    portions: [],
    processingLosses: [],
    consumedPortionIds: [],
    currentLot: null,
    currentPortion: null,
    createdAt: initialTimestamp,
    lastSimulatedAt: initialTimestamp,
    lastSummary: null,
  };

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function titleCase(value) {
    return String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function setStatus(message, error = false) {
    elements.status.textContent = message;
    elements.status.classList.toggle("bad", error);
  }

  function withErrorBoundary(action) {
    try {
      action();
    } catch (error) {
      setStatus(error.message, true);
      console.error(error);
    }
  }

  function optionsFor(values) {
    return values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(titleCase(value))}</option>`).join("");
  }

  function populateIngredients() {
    elements.ingredient.innerHTML = data.ingredients
      .slice()
      .sort((left, right) => left.progression_tier - right.progression_tier || left.name.localeCompare(right.name))
      .map((ingredient) => `<option value="${escapeHtml(ingredient.id)}">T${ingredient.progression_tier} · ${escapeHtml(ingredient.name)}</option>`)
      .join("");
    elements.ingredient.value = "moonflower";
    populateProfiles();
  }

  function populateProfiles() {
    const ingredient = ingredientsById[elements.ingredient.value];
    const profiles = ingredient.variation_profiles;
    elements.region.innerHTML = optionsFor(Object.keys(profiles.regions || {}).sort());
    elements.season.innerHTML = optionsFor(Object.keys(profiles.seasons || {}).sort());
    elements.supplier.innerHTML = optionsFor(Object.keys(profiles.suppliers || {}).sort());
    elements.grade.innerHTML = optionsFor(Object.keys(profiles.grades || {}).sort());
    renderLot();
  }

  function selectedLotRequest() {
    return {
      regionId: elements.region.value,
      seasonId: elements.season.value,
      supplierId: elements.supplier.value,
      gradeId: elements.grade.value,
      seed: Number(elements.seed.value),
    };
  }

  function generateLot() {
    const ingredient = ingredientsById[elements.ingredient.value];
    const lot = LotGenerator.generateLot(ingredient, selectedLotRequest());
    const existingLot = state.lots.find((item) => item.lot_id === lot.lot_id);
    if (!existingLot) state.lots.push(lot);
    state.currentLot = existingLot || lot;
    const portionId = `portion_${lot.ingredient_id}_${lot.lot_id.split("_").at(-1)}`;
    const existingPortion = state.portions.find((portion) => portion.portionId === portionId);
    if (existingPortion) {
      state.currentPortion = existingPortion;
    } else if (state.consumedPortionIds.includes(portionId)) {
      state.currentPortion = null;
      setStatus("That deterministic lot is already allocated to a vessel or container.", true);
    } else {
      state.currentPortion = IngredientModel.createLotPortion(lot, portionId);
      state.portions.push(state.currentPortion);
      setStatus(`${ingredient.name} lot generated and stored.`);
    }
    renderLot();
    renderContainers();
  }

  function replaceCurrentPortion(portion) {
    state.portions = state.portions.filter((item) => item.portionId !== portion.portionId);
    state.portions.push(portion);
    state.currentPortion = portion;
  }

  function dryCurrentPortion() {
    const portion = state.currentPortion;
    const ingredient = ingredientsById[portion.ingredientId];
    const result = IngredientModel.dryPortion(portion, ingredient, data.compounds, {
      targetMoistureFraction: Math.max(0, Math.min(0.12, portion.moistureFraction - 0.01)),
      lossRecordId: `loss_dry_${portion.portionId.replace(/^portion_/, "")}`,
    });
    replaceCurrentPortion(result.portion);
    state.processingLosses.push(result.lossRecord);
    setStatus("Portion dried; removed moisture and compounds were recorded explicitly.");
    renderLot();
  }

  function crushCurrentPortion() {
    replaceCurrentPortion(IngredientModel.crushPortion(state.currentPortion));
    setStatus("Portion crushed without changing its mass or compound inventory.");
    renderLot();
  }

  function addCurrentPortion() {
    const portion = state.currentPortion;
    app.engine.addIngredientSource(app.engine.selectedVesselId, portion);
    state.portions = state.portions.filter((item) => item.portionId !== portion.portionId);
    state.consumedPortionIds.push(portion.portionId);
    state.currentPortion = null;
    app.engine.refresh();
    app.render(true);
    setStatus(`Ingredient portion added to ${app.engine.selectedVessel.name}.`);
    renderLot();
  }

  function renderLot() {
    const lot = state.currentLot;
    const portion = state.currentPortion;
    if (!lot) {
      elements.lotResult.className = "lot-result empty";
      elements.lotResult.textContent = "Choose a source profile and generate a lot.";
    } else {
      const ingredient = ingredientsById[lot.ingredient_id];
      const traits = lot.visible_traits.map((trait) => `<li>${escapeHtml(trait.text)}</li>`).join("");
      const compounds = Object.entries(lot.actual_compounds)
        .map(([compoundId, amount]) => `${compoundId}: ${Number(amount).toFixed(4)} EU`)
        .join("\n");
      elements.lotResult.className = "lot-result";
      elements.lotResult.innerHTML = `<strong>${escapeHtml(ingredient.name)}</strong>
        <div class="lot-meta"><span>${escapeHtml(portion?.preparationForm || "allocated")}</span><span>${Number(portion?.massG ?? lot.mass_g).toFixed(2)} g</span><span>${Math.round((portion?.moistureFraction ?? lot.moisture_fraction) * 100)}% moisture</span></div>
        <ul class="trait-list">${traits}</ul>
        <details class="developer-details"><summary>Developer composition</summary><code>${escapeHtml(compounds)}</code></details>`;
    }
    const whole = portion?.preparationForm === "whole";
    elements.dry.disabled = !whole;
    elements.crush.disabled = !whole;
    elements.addPortion.disabled = !portion;
  }

  function containerVolume(container) {
    return container.state === "filled" ? Storage.mixtureLiquidVolumeMl(container.mixtureState) : 0;
  }

  function renderContainers() {
    const locationOptions = (selected) => Object.values(state.storage.locationDefinitions)
      .map((location) => `<option value="${escapeHtml(location.id)}"${location.id === selected ? " selected" : ""}>${escapeHtml(location.name)}</option>`)
      .join("");
    elements.containerList.innerHTML = Object.values(state.storage.containers)
      .sort((left, right) => left.containerId.localeCompare(right.containerId))
      .map((container) => {
        const type = state.storage.containerTypes[container.containerTypeId];
        const filled = container.state === "filled";
        const label = filled && container.label?.name ? container.label.name : type.name;
        return `<div class="container-card${filled ? " filled" : ""}" data-container-card="${escapeHtml(container.containerId)}">
          <div class="container-head"><strong>${escapeHtml(label)}</strong><span class="container-badge">${escapeHtml(container.state)}</span></div>
          <div class="container-meta">${escapeHtml(type.name)} · ${containerVolume(container).toFixed(1)}/${type.capacityMl} mL</div>
          <div class="container-controls">
            <select class="select compact-select" data-container-location="${escapeHtml(container.containerId)}">${locationOptions(container.locationId)}</select>
            <button class="button" type="button" data-container-load="${escapeHtml(container.containerId)}"${filled ? "" : " disabled"}>To vessel</button>
            <button class="button" type="button" data-container-discard="${escapeHtml(container.containerId)}"${filled ? "" : " disabled"}>Discard</button>
          </div>
        </div>`;
      }).join("");
    const filled = Object.values(state.storage.containers).filter((container) => container.state === "filled");
    const clean = Object.values(state.storage.containers).filter((container) => container.state === "clean");
    elements.sampleSource.innerHTML = filled.map((container) => `<option value="${escapeHtml(container.containerId)}">${escapeHtml(container.label?.name || container.containerId)}</option>`).join("");
    elements.sampleDestination.innerHTML = clean.map((container) => `<option value="${escapeHtml(container.containerId)}">${escapeHtml(state.storage.containerTypes[container.containerTypeId].name)} · ${escapeHtml(container.containerId)}</option>`).join("");
    elements.takeSample.disabled = filled.length === 0 || clean.length === 0;
  }

  function bottleSelectedVessel() {
    const vessel = app.engine.selectedVessel;
    if (app.engine.vesselMatterAmount(vessel) <= 1e-9) throw new Error("The selected vessel is empty.");
    const volume = app.engine.totalLiquidVolume(vessel);
    const cleanContainers = Object.values(state.storage.containers)
      .filter((container) => container.state === "clean")
      .sort((left, right) => state.storage.containerTypes[left.containerTypeId].capacityMl - state.storage.containerTypes[right.containerTypeId].capacityMl);
    const destination = cleanContainers.find((container) => state.storage.containerTypes[container.containerTypeId].capacityMl + 1e-9 >= volume);
    if (!destination) throw new Error(`No clean container can hold ${volume.toFixed(1)} mL.`);
    const timestamp = new Date().toISOString();
    const nextStorage = Storage.fillStoredContainer(state.storage, destination.containerId, vessel, {
      name: elements.bottleLabel.value.trim() || `Stored ${vessel.name}`,
      filledAt: timestamp,
      provenanceId: `provenance_bottle_${Math.floor(Date.now() / 1000)}`,
    });
    app.engine.takeVesselState(app.engine.selectedVesselId);
    state.storage = nextStorage;
    app.render(true);
    renderContainers();
    setStatus(`Vessel contents moved into ${state.storage.containerTypes[destination.containerTypeId].name}.`);
  }

  function loadContainerIntoVessel(containerId) {
    const vessel = app.engine.selectedVessel;
    if (app.engine.vesselMatterAmount(vessel) > 1e-9) throw new Error("Empty the selected vessel before loading stored contents.");
    const container = state.storage.containers[containerId];
    const result = Storage.emptyContainer(container, { containerTypes: state.storage.containerTypes, mode: "transfer" });
    const nextStorage = Storage.replaceContainer(state.storage, result.container);
    app.engine.loadVesselState(app.engine.selectedVesselId, result.contents, { name: vessel.name });
    state.storage = nextStorage;
    app.engine.refresh();
    app.render(true);
    renderContainers();
    setStatus(`${container.label?.name || "Stored preparation"} returned to ${vessel.name}.`);
  }

  function discardContainer(containerId) {
    const container = state.storage.containers[containerId];
    if (!window.confirm(`Discard all contents of ${container.label?.name || containerId}? This records an explicit loss.`)) return;
    const stamp = Date.now();
    state.storage = Storage.discardStoredContents(state.storage, containerId, {
      lossRecordId: `loss_discard_${stamp}`,
      discardedAt: new Date(stamp).toISOString(),
    });
    renderContainers();
    setStatus("Contents discarded explicitly; the container is clean again.");
  }

  function transferSample() {
    const sourceId = elements.sampleSource.value;
    const destinationId = elements.sampleDestination.value;
    const mode = elements.sampleMode.value;
    const stamp = Date.now();
    state.storage = Storage.transferPartialContents(state.storage, sourceId, destinationId, Number(elements.sampleVolume.value), {
      sampleMode: mode,
      agitated: mode === "mixed",
      transferRecordId: `transfer_sample_${stamp}`,
      transferredAt: new Date(stamp).toISOString(),
      label: { name: `${mode === "mixed" ? "Mixed" : "Clear"} sample` },
    });
    renderContainers();
    setStatus(`${titleCase(mode)} sample transferred without deleting matter.`);
  }

  function campaignSave(timestamp = new Date().toISOString()) {
    const savedAt = new Date(Math.max(Date.parse(timestamp), Date.parse(state.lastSimulatedAt))).toISOString();
    return Save.createSave({
      storage: state.storage,
      ingredientLots: state.lots,
      ingredientPortions: state.portions,
      processingLosses: state.processingLosses,
      settings: {
        campaignCreatedAt: state.createdAt,
        consumedPortionIds: state.consumedPortionIds,
      },
    }, {
      saveId: "save_browser_primary",
      gameVersion: "0.1.0",
      codexVersion: data.meta.codex_version,
      codexHash: `sha256:${LotGenerator.sha256(JSON.stringify(data.meta))}`,
      createdAt: state.createdAt,
      savedAt,
      lastSimulatedAt: state.lastSimulatedAt,
    });
  }

  function storeSerialized(serialized) {
    memorySave = serialized;
    try { window.localStorage.setItem(SAVE_KEY, serialized); } catch (_) { /* in-memory fallback for opaque origins */ }
  }

  function retrieveSerialized() {
    try { return window.localStorage.getItem(SAVE_KEY) || memorySave; } catch (_) { return memorySave; }
  }

  function saveLocally() {
    const serialized = Save.serializeSave(campaignSave());
    storeSerialized(serialized);
    setStatus("Campaign saved locally with exact lots, containers, and chemistry.");
  }

  function adoptSave(save, summary = null) {
    state.storage = save.storage;
    state.lots = save.ingredientLots;
    state.portions = save.ingredientPortions;
    state.processingLosses = save.processingLosses;
    state.consumedPortionIds = [...(save.settings.consumedPortionIds || [])];
    state.createdAt = save.settings.campaignCreatedAt || save.createdAt;
    state.lastSimulatedAt = save.lastSimulatedAt;
    state.currentLot = state.lots.at(-1) || null;
    state.currentPortion = state.portions.at(-1) || null;
    state.lastSummary = summary;
    renderAllCampaign();
  }

  function loadAndAdvance() {
    const serialized = retrieveSerialized();
    if (!serialized) throw new Error("No local campaign save exists yet.");
    const loaded = Save.deserializeSave(serialized);
    const advanced = Offline.advanceSave(loaded, data, new Date().toISOString(), { maxElapsedSeconds: 300 });
    adoptSave(advanced.save, advanced.summary);
    storeSerialized(Save.serializeSave(advanced.save));
    setStatus(advanced.summary.appliedSeconds > 0
      ? `Loaded and advanced ${advanced.summary.appliedSeconds.toFixed(0)} stored seconds.`
      : "Loaded without advancing time twice.");
  }

  function previewOfflineAdvance() {
    const seconds = Math.max(0, Number(elements.offlineSeconds.value) || 0);
    const save = campaignSave(state.lastSimulatedAt);
    const target = new Date(Date.parse(state.lastSimulatedAt) + seconds * 1000).toISOString();
    const advanced = Offline.advanceSave(save, data, target, { maxElapsedSeconds: seconds });
    adoptSave(advanced.save, advanced.summary);
    setStatus(`Stored chemistry advanced ${advanced.summary.appliedSeconds.toFixed(0)} seconds.`);
  }

  function renderSummary() {
    const summary = state.lastSummary;
    if (!summary || summary.changedContainers.length === 0) {
      elements.returnSummary.className = "return-summary empty";
      elements.returnSummary.textContent = summary
        ? `${summary.advancedContainerCount} filled container${summary.advancedContainerCount === 1 ? "" : "s"} advanced; no readable visual changes crossed the reporting threshold.`
        : "No stored changes to report yet.";
      return;
    }
    const items = summary.changedContainers.flatMap((container) => container.changes.map((change) => (
      `<li><strong>${escapeHtml(container.label)}</strong>: ${escapeHtml(change.text)}</li>`
    ))).join("");
    elements.returnSummary.className = "return-summary";
    elements.returnSummary.innerHTML = `<div class="summary-meta">${summary.appliedSeconds.toFixed(0)} seconds applied${summary.capped ? " · elapsed time capped" : ""}</div><ul>${items}</ul>`;
  }

  function renderAllCampaign() {
    renderLot();
    renderContainers();
    renderSummary();
  }

  function bindEvents() {
    elements.ingredient.addEventListener("change", populateProfiles);
    elements.generate.addEventListener("click", () => withErrorBoundary(generateLot));
    elements.dry.addEventListener("click", () => withErrorBoundary(dryCurrentPortion));
    elements.crush.addEventListener("click", () => withErrorBoundary(crushCurrentPortion));
    elements.addPortion.addEventListener("click", () => withErrorBoundary(addCurrentPortion));
    elements.bottleVessel.addEventListener("click", () => withErrorBoundary(bottleSelectedVessel));
    elements.containerList.addEventListener("change", (event) => {
      const select = event.target.closest("[data-container-location]");
      if (!select) return;
      withErrorBoundary(() => {
        state.storage = Storage.moveContainer(state.storage, select.dataset.containerLocation, select.value);
        renderContainers();
        setStatus("Container moved to a compatible storage slot.");
      });
    });
    elements.containerList.addEventListener("click", (event) => {
      const load = event.target.closest("[data-container-load]");
      const discard = event.target.closest("[data-container-discard]");
      if (load) withErrorBoundary(() => loadContainerIntoVessel(load.dataset.containerLoad));
      if (discard) withErrorBoundary(() => discardContainer(discard.dataset.containerDiscard));
    });
    elements.takeSample.addEventListener("click", () => withErrorBoundary(transferSample));
    elements.save.addEventListener("click", () => withErrorBoundary(saveLocally));
    elements.load.addEventListener("click", () => withErrorBoundary(loadAndAdvance));
    elements.advanceStorage.addEventListener("click", () => withErrorBoundary(previewOfflineAdvance));
  }

  populateIngredients();
  bindEvents();
  renderAllCampaign();
  window.AlchemyCampaignUI = {
    state,
    generateLot,
    bottleSelectedVessel,
    loadAndAdvance,
    previewOfflineAdvance,
    render: renderAllCampaign,
  };
})();
