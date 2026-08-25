(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyLabV2 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EPS = 1e-9;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const round = (value, digits = 3) => {
    const factor = 10 ** digits;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  };
  const sum = (values) => values.reduce((acc, value) => acc + value, 0);
  const deepClone = (value) => (typeof structuredClone === "function"
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value)));
  const titleCase = (value) => String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const STATE_KEYS = Object.freeze([
    "polar", "oil", "solidSuspended", "solidSettled", "vapor", "filterCake",
  ]);

  const MIXING_VALUES = Object.freeze({ none: 0, gentle: 0.35, vigorous: 1 });

  function hexToRgb(hex) {
    const clean = String(hex || "#ffffff").replace("#", "");
    const value = clean.length === 3
      ? clean.split("").map((char) => char + char).join("")
      : clean.padEnd(6, "f").slice(0, 6);
    const parsed = Number.parseInt(value, 16);
    return {
      r: (parsed >> 16) & 255,
      g: (parsed >> 8) & 255,
      b: parsed & 255,
    };
  }

  function rgbToHex({ r, g, b }) {
    const channel = (value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
    return `#${channel(r)}${channel(g)}${channel(b)}`;
  }

  function interpolateCurve(points, x, xKey, yKey) {
    if (!Array.isArray(points) || points.length === 0) return 0;
    const sorted = [...points].sort((a, b) => a[xKey] - b[xKey]);
    if (x <= sorted[0][xKey]) return sorted[0][yKey];
    if (x >= sorted[sorted.length - 1][xKey]) return sorted[sorted.length - 1][yKey];
    for (let index = 0; index < sorted.length - 1; index += 1) {
      const left = sorted[index];
      const right = sorted[index + 1];
      if (x >= left[xKey] && x <= right[xKey]) {
        const t = (x - left[xKey]) / Math.max(EPS, right[xKey] - left[xKey]);
        return lerp(left[yKey], right[yKey], t);
      }
    }
    return sorted[sorted.length - 1][yKey];
  }

  function createCompoundState() {
    return {
      polar: 0,
      oil: 0,
      solidSuspended: 0,
      solidSettled: 0,
      vapor: 0,
      filterCake: 0,
    };
  }

  function createVessel(id, name, ambientTemperature) {
    return {
      id,
      name,
      temperatureC: ambientTemperature,
      targetTemperatureC: ambientTemperature,
      apparatus: "open",
      mixing: "none",
      emulsion: 0,
      solvents: { water: 0, ethanol: 0, carrier_oil: 0 },
      compounds: {},
      ingredientSources: [],
      ingredientFilterCake: [],
      environment: {
        storageLocationId: null,
        lightExposure: 1,
        evaporationMultiplier: 1,
        oxidationMultiplier: 1,
        reactionRateMultiplier: 1,
      },
      seeded: {},
      nucleated: {},
      saturation: {},
      reactionStatus: {},
      reactionProgress: {},
      reactionObserved: {},
      activeReactionIds: [],
      distillTarget: id === "main" ? "receiver_a" : "main",
      appearance: {},
      effects: {},
      history: [],
      historyAccumulator: 0,
    };
  }

  class AlchemyEngine {
    constructor(data) {
      if (!data || !Array.isArray(data.compounds) || !Array.isArray(data.reactions)) {
        throw new Error("AlchemyEngine requires compiled Codex data.");
      }
      this.data = data;
      this.settings = data.tuning.simulation;
      this.evaporationSettings = data.tuning.evaporation;
      this.compoundsById = Object.fromEntries(data.compounds.map((compound) => [compound.id, compound]));
      this.reactionsById = Object.fromEntries(data.reactions.map((reaction) => [reaction.id, reaction]));
      this.ingredientsById = Object.fromEntries((data.ingredients || []).map((ingredient) => [ingredient.id, ingredient]));
      this.solventProductsById = Object.fromEntries(data.solvents.products.map((product) => [product.id, product]));
      this.effectLabels = Object.fromEntries((data.effects || []).map((effect) => [effect.id, effect.name || titleCase(effect.id)]));
      this.presetsById = Object.fromEntries((data.presets || []).map((preset) => [preset.id, preset]));
      this.mixturesById = Object.fromEntries((data.test_mixtures || []).map((mixture) => [mixture.id, mixture]));
      this.speed = 1;
      this.running = true;
      this.selectedVesselId = "main";
      this.simTimeS = 0;
      this.eventLog = [];
      this.ledger = null;
      this.vessels = null;
      this.reset("blank_lab");
    }

    reset(presetId = "blank_lab") {
      const ambient = this.settings.ambient_temperature_c;
      this.vessels = {
        main: createVessel("main", "Main Vessel", ambient),
        receiver_a: createVessel("receiver_a", "Receiver A", ambient),
        receiver_b: createVessel("receiver_b", "Receiver B", ambient),
      };
      this.selectedVesselId = "main";
      this.simTimeS = 0;
      this.eventLog = [];
      this.ledger = {
        solventAdded: { water: 0, ethanol: 0, carrier_oil: 0 },
        solventLost: { water: 0, ethanol: 0, carrier_oil: 0 },
        compoundAdded: {},
        compoundLost: {},
        reactionNet: {},
        ingredientMassAdded: 0,
      };
      const preset = this.presetsById[presetId] || this.presetsById.blank_lab;
      if (preset) this._loadPresetIntoMain(preset);
      this._deriveAll();
      this.recordEvent("system", `Loaded protocol: ${preset ? preset.name : "Blank Lab"}.`, "main");
      return this.snapshot();
    }

    _loadPresetIntoMain(preset) {
      const vessel = this.vessels.main;
      const source = preset.vessel || {};
      vessel.temperatureC = Number(source.temperature_c ?? this.settings.ambient_temperature_c);
      vessel.targetTemperatureC = Number(source.target_temperature_c ?? vessel.temperatureC);
      vessel.apparatus = source.apparatus || "open";
      vessel.mixing = source.mixing || "none";
      vessel.distillTarget = source.distill_target || "receiver_a";
      for (const [componentId, amount] of Object.entries(source.solvents || {})) {
        this.addSolventComponent("main", componentId, Number(amount), { silent: true });
      }
      for (const [compoundId, distribution] of Object.entries(source.compounds || {})) {
        for (const [phase, amount] of Object.entries(distribution || {})) {
          this.addCompound("main", compoundId, Number(amount), phase, { silent: true });
        }
      }
    }

    get selectedVessel() {
      return this.vessels[this.selectedVesselId];
    }

    selectVessel(vesselId) {
      if (!this.vessels[vesselId]) throw new Error(`Unknown vessel: ${vesselId}`);
      this.selectedVesselId = vesselId;
    }

    setSpeed(speed) {
      this.speed = clamp(Number(speed) || 1, 0.1, 100);
    }

    setRunning(running) {
      this.running = Boolean(running);
    }

    refresh() {
      for (const vessel of Object.values(this.vessels)) {
        this._runReactions(vessel, 0);
        this._crystallize(vessel, 0);
        this._deriveVessel(vessel);
      }
      return this.snapshot();
    }

    advance(seconds) {
      const previousRunning = this.running;
      const previousSpeed = this.speed;
      this.running = true;
      this.speed = 1;
      try {
        return this.step(Math.max(0, Number(seconds) || 0));
      } finally {
        this.running = previousRunning;
        this.speed = previousSpeed;
      }
    }

    setTargetTemperature(vesselId, temperatureC) {
      const vessel = this._requireVessel(vesselId);
      vessel.targetTemperatureC = clamp(
        Number(temperatureC),
        this.settings.minimum_temperature_c,
        this.settings.maximum_temperature_c,
      );
    }

    setApparatus(vesselId, apparatus) {
      if (!Object.prototype.hasOwnProperty.call(this.evaporationSettings.apparatus_return_fraction, apparatus)) {
        throw new Error(`Unsupported apparatus mode: ${apparatus}`);
      }
      const vessel = this._requireVessel(vesselId);
      vessel.apparatus = apparatus;
      this.recordEvent("apparatus", `${vessel.name} set to ${titleCase(apparatus)} mode.`, vesselId);
    }

    setMixing(vesselId, mixing) {
      if (!Object.prototype.hasOwnProperty.call(MIXING_VALUES, mixing)) throw new Error(`Unknown mixing mode: ${mixing}`);
      const vessel = this._requireVessel(vesselId);
      vessel.mixing = mixing;
      this.recordEvent("process", `${vessel.name}: ${titleCase(mixing)} mixing.`, vesselId);
    }

    setDistillTarget(vesselId, targetId) {
      const vessel = this._requireVessel(vesselId);
      this._requireVessel(targetId);
      if (vesselId === targetId) throw new Error("A vessel cannot distill into itself.");
      vessel.distillTarget = targetId;
    }

    setEnvironmentModifiers(vesselId, modifiers = {}) {
      const vessel = this._requireVessel(vesselId);
      const next = { ...vessel.environment };
      for (const key of ["lightExposure", "evaporationMultiplier", "oxidationMultiplier", "reactionRateMultiplier"]) {
        if (modifiers[key] == null) continue;
        const value = Number(modifiers[key]);
        if (!Number.isFinite(value) || value < 0) throw new Error(`Environment ${key} must be finite and nonnegative.`);
        next[key] = value;
      }
      if (Object.prototype.hasOwnProperty.call(modifiers, "storageLocationId")) {
        next.storageLocationId = modifiers.storageLocationId == null ? null : String(modifiers.storageLocationId);
      }
      vessel.environment = next;
    }

    addSolventProduct(vesselId, productId, volumeMl, options = {}) {
      const product = this.solventProductsById[productId];
      if (!product) throw new Error(`Unknown solvent product: ${productId}`);
      const volume = Math.max(0, Number(volumeMl) || 0);
      for (const [componentId, fraction] of Object.entries(product.components || {})) {
        this.addSolventComponent(vesselId, componentId, volume * fraction, { silent: true });
      }
      if (!options.silent) {
        this.recordEvent("addition", `Added ${round(volume, 1)} mL ${product.name}.`, vesselId);
      }
    }

    addSolventComponent(vesselId, componentId, volumeMl, options = {}) {
      const vessel = this._requireVessel(vesselId);
      if (!Object.prototype.hasOwnProperty.call(vessel.solvents, componentId)) throw new Error(`Unknown solvent component: ${componentId}`);
      const volume = Math.max(0, Number(volumeMl) || 0);
      vessel.solvents[componentId] += volume;
      this.ledger.solventAdded[componentId] += volume;
      if (!options.silent) this.recordEvent("addition", `Added ${round(volume, 1)} mL ${titleCase(componentId)}.`, vesselId);
    }

    addCompound(vesselId, compoundId, amountEu, phase = "auto", options = {}) {
      const vessel = this._requireVessel(vesselId);
      const compound = this.compoundsById[compoundId];
      if (!compound) throw new Error(`Unknown compound: ${compoundId}`);
      const amount = Math.max(0, Number(amountEu) || 0);
      if (amount <= EPS) return;
      const state = this._compoundState(vessel, compoundId);
      const targetState = this._normalizeAdditionPhase(vessel, compound, phase);
      state[targetState] += amount;
      this.ledger.compoundAdded[compoundId] = (this.ledger.compoundAdded[compoundId] || 0) + amount;
      if (!options.silent) {
        this.recordEvent("addition", `Added ${round(amount, 2)} EU ${compound.name} to ${titleCase(targetState)}.`, vesselId);
      }
    }

    addMixture(vesselId, mixtureId, scale = 1) {
      const mixture = this.mixturesById[mixtureId];
      if (!mixture) throw new Error(`Unknown test mixture: ${mixtureId}`);
      const factor = Math.max(0, Number(scale) || 1);
      for (const [compoundId, amount] of Object.entries(mixture.compounds || {})) {
        this.addCompound(vesselId, compoundId, amount * factor, "auto", { silent: true });
      }
      this.recordEvent("addition", `Added ${mixture.name} ×${round(factor, 2)}.`, vesselId);
    }

    addIngredientSource(vesselId, portion, options = {}) {
      const vessel = this._requireVessel(vesselId);
      if (!portion || typeof portion !== "object") throw new Error("An ingredient lot portion is required.");
      const sourceId = String(portion.portionId || "");
      if (!/^[a-z][a-z0-9_]*$/.test(sourceId)) throw new Error("Ingredient source requires a valid portion ID.");
      if (Object.values(this.vessels).some((candidate) => (
        candidate.ingredientSources.some((source) => source.sourceId === sourceId)
        || candidate.ingredientFilterCake.some((source) => source.sourceId === sourceId)
      ))) {
        throw new Error(`Ingredient source ID is already present: ${sourceId}`);
      }
      const ingredient = this.ingredientsById[portion.ingredientId];
      if (!ingredient) throw new Error(`Unknown ingredient: ${portion.ingredientId}`);
      const lotId = String(portion.lotId || "");
      if (!/^[a-z][a-z0-9_]*$/.test(lotId)) throw new Error("Ingredient source requires a valid source lot ID.");
      const massG = Number(portion.massG);
      const moistureFraction = Number(portion.moistureFraction);
      if (!Number.isFinite(massG) || massG <= EPS) throw new Error("Ingredient portion mass must be positive and finite.");
      if (!Number.isFinite(moistureFraction) || moistureFraction < 0 || moistureFraction > 1) {
        throw new Error("Ingredient portion moisture must be within 0..1.");
      }
      const preparationForm = portion.preparationForm || "whole";
      const form = ingredient.forms?.[preparationForm];
      if (!form) throw new Error(`Ingredient ${ingredient.id} does not support form ${preparationForm}.`);

      const reservoirCompounds = {};
      const baselineCompoundIds = new Set((ingredient.baseline_compounds || []).map((item) => item.compound_id));
      for (const [compoundId, rawAmount] of Object.entries(portion.compounds || {}).sort(([left], [right]) => left.localeCompare(right))) {
        if (!this.compoundsById[compoundId]) throw new Error(`Ingredient source references unknown compound: ${compoundId}`);
        if (!baselineCompoundIds.has(compoundId)) throw new Error(`Compound ${compoundId} is not authored in ingredient ${ingredient.id}.`);
        const amount = Number(rawAmount);
        if (!Number.isFinite(amount) || amount < 0) throw new Error(`Ingredient compound ${compoundId} must be finite and nonnegative.`);
        reservoirCompounds[compoundId] = amount;
        this.ledger.compoundAdded[compoundId] = (this.ledger.compoundAdded[compoundId] || 0) + amount;
      }
      const initialCompoundTotalEu = sum(Object.values(reservoirCompounds));
      const source = {
        sourceId,
        portionId: sourceId,
        lotId,
        ingredientId: ingredient.id,
        matrixId: ingredient.matrix.id,
        matrixType: ingredient.matrix.type,
        originalMassG: massG,
        remainingMassG: massG,
        moistureFraction,
        preparationForm,
        particleState: preparationForm === "crushed" ? "fine" : "whole",
        extractionModifiers: { ...form },
        resolvedAttributes: { ...(portion.resolvedAttributes || {}) },
        reservoirCompounds,
        extractedCompounds: Object.fromEntries(Object.keys(reservoirCompounds).map((compoundId) => [compoundId, 0])),
        retainedSolventsMl: { water: 0, ethanol: 0, carrier_oil: 0 },
        initialCompoundTotalEu,
        extractedTotalEu: 0,
        extractionObserved: false,
        spent: initialCompoundTotalEu <= EPS,
        preparationHistory: (portion.preparationHistory || []).map((event) => ({ ...event })),
      };
      vessel.ingredientSources.push(source);
      vessel.ingredientSources.sort((left, right) => left.sourceId.localeCompare(right.sourceId));
      this.ledger.ingredientMassAdded += massG;
      if (!options.silent) {
        this.recordEvent(
          "addition",
          `Added ${round(massG, 2)} g ${ingredient.name} (${titleCase(preparationForm)}).`,
          vesselId,
        );
      }
      return source;
    }

    seedCrystals(vesselId, compoundId = null) {
      const vessel = this._requireVessel(vesselId);
      const candidates = compoundId ? [compoundId] : Object.keys(vessel.compounds);
      let seededCount = 0;
      for (const id of candidates) {
        const compound = this.compoundsById[id];
        const crystal = compound?.solubility?.polar?.crystallization;
        if (!crystal?.enabled) continue;
        const state = this._compoundState(vessel, id);
        if (state.polar <= EPS) continue;
        vessel.seeded[id] = true;
        const seedAmount = Math.min(0.025, state.polar * 0.01);
        state.polar -= seedAmount;
        state.solidSuspended += seedAmount;
        seededCount += 1;
      }
      this.recordEvent("crystal", seededCount > 0
        ? `Seeded ${seededCount} crystallizable compound${seededCount === 1 ? "" : "s"}.`
        : "No dissolved crystallizable compound was available to seed.", vesselId);
    }

    filter(vesselId) {
      const vessel = this._requireVessel(vesselId);
      let captured = 0;
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const compound = this.compoundsById[compoundId];
        const crystal = compound?.solubility?.polar?.crystallization;
        const filterability = crystal?.filterability
          ?? ((compound?.tags || []).includes("filterable") ? 0.92 : 0.78);
        const available = state.solidSuspended + state.solidSettled;
        if (available <= EPS) continue;
        const moved = available * clamp(filterability, 0, 1);
        const suspendedShare = state.solidSuspended / Math.max(EPS, available);
        state.solidSuspended -= moved * suspendedShare;
        state.solidSettled -= moved * (1 - suspendedShare);
        state.filterCake += moved;
        captured += moved;
      }
      const filteredSources = vessel.ingredientSources.map((source) => ({
        ...source,
        reservoirCompounds: { ...source.reservoirCompounds },
        extractedCompounds: { ...source.extractedCompounds },
        retainedSolventsMl: { ...source.retainedSolventsMl },
        resolvedAttributes: { ...source.resolvedAttributes },
        extractionModifiers: { ...source.extractionModifiers },
        preparationHistory: source.preparationHistory.map((event) => ({ ...event })),
        filterCakeId: `ingredient_filter_${source.sourceId}`,
        filteredAtS: this.simTimeS,
        disposition: "filter_cake",
      }));
      vessel.ingredientFilterCake.push(...filteredSources);
      vessel.ingredientFilterCake.sort((left, right) => left.sourceId.localeCompare(right.sourceId));
      vessel.ingredientSources = [];
      const matrixMassG = sum(filteredSources.map((source) => source.remainingMassG));
      vessel.lastFilterResult = {
        filteredAtS: this.simTimeS,
        compoundSolidsCapturedEu: captured,
        ingredientMatricesCaptured: filteredSources.length,
        ingredientMatrixMassG: matrixMassG,
      };
      this.recordEvent(
        "process",
        `Filtered ${round(captured, 2)} EU of solids and ${filteredSources.length} ingredient matrix${filteredSources.length === 1 ? "" : "es"} (${round(matrixMassG, 2)} g) into the filter cake.`,
        vesselId,
      );
      return captured;
    }

    settle(vesselId) {
      const vessel = this._requireVessel(vesselId);
      vessel.mixing = "none";
      this.recordEvent("process", `${vessel.name} left undisturbed to settle.`, vesselId);
    }

    separateLayer(sourceId, layer, targetId) {
      const source = this._requireVessel(sourceId);
      const target = this._requireVessel(targetId);
      if (sourceId === targetId) throw new Error("Source and target must be different vessels.");
      if (!["polar", "oil"].includes(layer)) throw new Error("Layer must be polar or oil.");
      const requestedVolume = layer === "polar" ? this.polarVolume(source) : source.solvents.carrier_oil;
      if (requestedVolume <= EPS) {
        this.recordEvent("separation", `No ${layer} layer was available to transfer.`, sourceId);
        return { primaryFraction: 0, contaminationFraction: 0 };
      }
      const primaryFraction = clamp(0.95 - source.emulsion * 0.12, 0.65, 0.95);
      const contaminationFraction = clamp(0.01 + source.emulsion * 0.24, 0.01, 0.26);
      const transferSolvent = (componentId, fraction) => {
        const amount = source.solvents[componentId] * fraction;
        source.solvents[componentId] -= amount;
        target.solvents[componentId] += amount;
      };
      if (layer === "polar") {
        transferSolvent("water", primaryFraction);
        transferSolvent("ethanol", primaryFraction);
        transferSolvent("carrier_oil", contaminationFraction);
      } else {
        transferSolvent("carrier_oil", primaryFraction);
        transferSolvent("water", contaminationFraction);
        transferSolvent("ethanol", contaminationFraction);
      }
      for (const state of Object.values(source.compounds)) {
        const primaryKey = layer;
        const otherKey = layer === "polar" ? "oil" : "polar";
        const targetState = this._compoundState(target, this._compoundIdForState(source, state));
        const primaryAmount = state[primaryKey] * primaryFraction;
        const contaminationAmount = state[otherKey] * contaminationFraction;
        state[primaryKey] -= primaryAmount;
        state[otherKey] -= contaminationAmount;
        targetState[primaryKey] += primaryAmount;
        targetState[otherKey] += contaminationAmount;
        const suspendedCarry = state.solidSuspended * clamp(0.05 + source.emulsion * 0.35, 0.05, 0.4);
        state.solidSuspended -= suspendedCarry;
        targetState.solidSuspended += suspendedCarry;
      }
      source.emulsion *= 0.55;
      target.emulsion = clamp(Math.max(target.emulsion, source.emulsion * 0.75), 0, 1);
      this.recordEvent(
        "separation",
        `${titleCase(layer)} layer transferred to ${target.name}; estimated cross-contamination ${round(contaminationFraction * 100, 1)}%.`,
        sourceId,
      );
      return { primaryFraction, contaminationFraction };
    }

    _compoundIdForState(vessel, targetState) {
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        if (state === targetState) return compoundId;
      }
      throw new Error("Internal compound-state lookup failed.");
    }

    step(deltaSeconds) {
      if (!this.running) return this.snapshot();
      let remaining = Math.max(0, Number(deltaSeconds) || 0) * this.speed;
      const maximumSubstep = 0.25;
      while (remaining > EPS) {
        const dt = Math.min(maximumSubstep, remaining);
        this._stepOnce(dt);
        remaining -= dt;
      }
      return this.snapshot();
    }

    _stepOnce(dt) {
      this.simTimeS += dt;
      for (const vessel of Object.values(this.vessels)) {
        this._updateTemperature(vessel, dt);
        this._evaporate(vessel, dt);
        this._routeVapor(vessel, dt);
        this._extractIngredients(vessel, dt);
        this._updateEmulsionBeforeReaction(vessel, dt);
        this._partition(vessel, dt);
        this._runReactions(vessel, dt);
        this._crystallize(vessel, dt);
        this._settleSolids(vessel, dt);
        this._deriveVessel(vessel);
        this._recordHistory(vessel, dt);
      }
    }

    _updateTemperature(vessel, dt) {
      const target = clamp(vessel.targetTemperatureC, this.settings.minimum_temperature_c, this.settings.maximum_temperature_c);
      const volume = Math.max(10, this.totalLiquidVolume(vessel));
      const volumeFactor = clamp(70 / volume, 0.35, 1.5);
      const delta = target - vessel.temperatureC;
      const rate = delta >= 0 ? this.settings.heat_rate_c_per_s : this.settings.cool_rate_c_per_s;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), rate * volumeFactor * dt);
      vessel.temperatureC = clamp(vessel.temperatureC + step, this.settings.minimum_temperature_c, this.settings.maximum_temperature_c);
    }

    _boilActivation(temperatureC, boilingPointC) {
      const value = Math.exp((temperatureC - (boilingPointC - 18)) / 18) - 0.35;
      return clamp(value, 0, 12);
    }

    _evaporate(vessel, dt) {
      const apparatus = vessel.apparatus;
      const returnFraction = this.evaporationSettings.apparatus_return_fraction[apparatus] ?? 0;
      const distillMultiplier = apparatus === "distillation" ? this.evaporationSettings.distillation_rate_multiplier : 1;
      const componentConfig = {
        water: { boiling: 100, scale: this.evaporationSettings.water_rate_scale },
        ethanol: { boiling: 78.3, scale: this.evaporationSettings.ethanol_rate_scale },
        carrier_oil: { boiling: 300, scale: this.evaporationSettings.oil_rate_scale },
      };
      for (const [componentId, config] of Object.entries(componentConfig)) {
        const available = vessel.solvents[componentId];
        if (available <= EPS) continue;
        const gross = Math.min(
          available,
          config.scale * this._boilActivation(vessel.temperatureC, config.boiling) * distillMultiplier
            * (vessel.environment?.evaporationMultiplier ?? 1) * dt,
        );
        if (gross <= EPS) continue;
        if (apparatus === "distillation") {
          const target = this.vessels[vessel.distillTarget];
          if (target && target.id !== vessel.id) {
            vessel.solvents[componentId] -= gross;
            target.solvents[componentId] += gross;
          }
        } else {
          const escaped = gross * (1 - returnFraction);
          vessel.solvents[componentId] -= escaped;
          this.ledger.solventLost[componentId] += escaped;
        }
      }

      const temperatureActivation = Math.pow(clamp((vessel.temperatureC - 35) / 65, 0, 1.4), 2);
      if (temperatureActivation <= EPS) return;
      const oxygen = this.oxygenExposure(vessel);
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const compound = this.compoundsById[compoundId];
        const volatility = compound?.physical?.volatility || 0;
        if (volatility <= EPS) continue;
        for (const phase of ["polar", "oil"]) {
          const available = state[phase];
          if (available <= EPS) continue;
          const phaseFactor = phase === "oil" ? 0.72 : 1;
          const apparatusFactor = apparatus === "distillation" ? 2.1 : (1 - returnFraction) * (0.65 + oxygen * 0.35);
          const fraction = clamp(
            this.evaporationSettings.volatile_compound_rate_scale
              * volatility * temperatureActivation * phaseFactor * apparatusFactor
              * (vessel.environment?.evaporationMultiplier ?? 1) * dt,
            0,
            0.25,
          );
          const moved = available * fraction;
          if (moved <= EPS) continue;
          state[phase] -= moved;
          if (apparatus === "distillation") {
            const target = this.vessels[vessel.distillTarget];
            if (target && target.id !== vessel.id) this._depositCondensate(target, compoundId, moved);
          } else {
            this.ledger.compoundLost[compoundId] = (this.ledger.compoundLost[compoundId] || 0) + moved;
          }
        }
      }
    }

    _routeVapor(vessel, dt) {
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        if (state.vapor <= EPS) continue;
        const rate = clamp(0.7 * dt, 0, 1);
        const moved = state.vapor * rate;
        state.vapor -= moved;
        if (vessel.apparatus === "distillation") {
          const target = this.vessels[vessel.distillTarget];
          if (target && target.id !== vessel.id) this._depositCondensate(target, compoundId, moved);
        } else if (vessel.apparatus === "reflux" || vessel.apparatus === "covered") {
          const returned = moved * (vessel.apparatus === "reflux" ? 0.985 : 0.78);
          this._depositCondensate(vessel, compoundId, returned);
          const lost = moved - returned;
          this.ledger.compoundLost[compoundId] = (this.ledger.compoundLost[compoundId] || 0) + lost;
        } else {
          this.ledger.compoundLost[compoundId] = (this.ledger.compoundLost[compoundId] || 0) + moved;
        }
      }
    }

    _depositCondensate(vessel, compoundId, amount) {
      const compound = this.compoundsById[compoundId];
      const phase = this._bestLiquidPhase(vessel, compound);
      this._compoundState(vessel, compoundId)[phase] += amount;
    }

    _extractIngredients(vessel, dt) {
      if (dt <= 0 || vessel.ingredientSources.length === 0) return;
      const polarVolume = this.polarVolume(vessel);
      const oilVolume = vessel.solvents.carrier_oil;
      const totalVolume = polarVolume + oilVolume;
      if (totalVolume <= EPS) return;
      const waterFraction = this.waterFraction(vessel);
      const ethanolFraction = this.ethanolFraction(vessel);
      const mixingFactor = { none: 0.7, gentle: 1.2, vigorous: 1.7 }[vessel.mixing] || 0.7;

      for (const source of [...vessel.ingredientSources].sort((left, right) => left.sourceId.localeCompare(right.sourceId))) {
        if (source.spent) continue;
        const ingredient = this.ingredientsById[source.ingredientId];
        if (!ingredient) throw new Error(`Ingredient source ${source.sourceId} references unknown ingredient ${source.ingredientId}.`);
        const matrix = ingredient.matrix;
        const form = source.extractionModifiers || ingredient.forms[source.preparationForm];
        if (!form) throw new Error(`Ingredient source ${source.sourceId} has unsupported form ${source.preparationForm}.`);
        const temperatureFactor = this._extractionTemperatureFactor(vessel.temperatureC, matrix);
        const penetration = clamp(Number(source.resolvedAttributes.solvent_penetration ?? 1), 0, 4);
        let extractedThisStep = 0;

        for (const compoundId of Object.keys(source.reservoirCompounds).sort()) {
          const available = source.reservoirCompounds[compoundId];
          if (available <= EPS) continue;
          const compound = this.compoundsById[compoundId];
          const accessibility = matrix.solvent_accessibility || {};
          const affinity = compound?.phase_affinity || {};
          const polarAccessibility = polarVolume > EPS
            ? (accessibility.water || 0) * waterFraction + (accessibility.ethanol || 0) * ethanolFraction
            : 0;
          const polarAffinity = polarVolume > EPS
            ? (affinity.water || 0) * waterFraction + (affinity.ethanol || 0) * ethanolFraction
            : 0;
          const oilAccessibility = oilVolume > EPS ? (accessibility.oil || 0) : 0;
          const oilAffinity = oilVolume > EPS ? (affinity.oil || 0) : 0;
          const polarScore = Math.max(0, polarAccessibility * polarAffinity) * Math.sqrt(polarVolume);
          const oilScore = Math.max(0, oilAccessibility * oilAffinity) * Math.sqrt(oilVolume);
          const combinedScore = polarScore + oilScore;
          if (combinedScore <= EPS) continue;
          const solventFactor = clamp(combinedScore / Math.max(1, Math.sqrt(totalVolume)), 0, 3);
          const ratePerSecond = Math.max(0, matrix.base_extraction_rate_per_s || 0)
            * Math.max(0, form.extraction_rate_multiplier || 0)
            * penetration
            * temperatureFactor
            * mixingFactor
            * solventFactor;
          const moved = Math.min(available, available * (1 - Math.exp(-ratePerSecond * dt)));
          if (moved <= EPS) continue;
          const polarShare = polarScore / combinedScore;
          const state = this._compoundState(vessel, compoundId);
          state.polar += moved * polarShare;
          state.oil += moved * (1 - polarShare);
          source.reservoirCompounds[compoundId] = Math.max(0, available - moved);
          source.extractedCompounds[compoundId] = (source.extractedCompounds[compoundId] || 0) + moved;
          source.extractedTotalEu += moved;
          extractedThisStep += moved;
        }

        const remaining = sum(Object.values(source.reservoirCompounds));
        source.spent = remaining <= Math.max(EPS, source.initialCompoundTotalEu * 0.01);
        if (!source.extractionObserved && source.extractedTotalEu >= 0.04) {
          source.extractionObserved = true;
          this.recordEvent(
            "extraction",
            `${this.ingredientsById[source.ingredientId].name} began releasing soluble material.`,
            vessel.id,
          );
        }
        source.lastExtractedEu = extractedThisStep;
      }
    }

    _extractionTemperatureFactor(temperatureC, matrix) {
      const lower = 5;
      const softening = Math.max(lower + 1, Number(matrix.heat_softening_c) || 45);
      const rupture = Math.max(softening + 1, Number(matrix.heat_rupture_c) || 80);
      if (temperatureC <= softening) {
        return clamp(0.45 + 0.75 * (temperatureC - lower) / (softening - lower), 0.3, 1.2);
      }
      return clamp(1.2 + 0.8 * (temperatureC - softening) / (rupture - softening), 1.2, 2.2);
    }

    _updateEmulsionBeforeReaction(vessel, dt) {
      const hasBoth = this.polarVolume(vessel) > EPS && vessel.solvents.carrier_oil > EPS;
      if (!hasBoth) {
        vessel.emulsion = Math.max(0, vessel.emulsion - this.settings.emulsion_decay_per_s * 3 * dt);
        return;
      }
      const gain = this.settings.emulsion_gain[vessel.mixing] || 0;
      if (gain > 0) {
        const spiritPersistence = 1 + this.ethanolFraction(vessel) * 0.65;
        const target = this.settings.emulsion_target?.[vessel.mixing] ?? 0.75;
        vessel.emulsion = clamp(
          vessel.emulsion + gain * spiritPersistence * (target - vessel.emulsion) * dt,
          0,
          1,
        );
      } else {
        const temperatureFactor = clamp(1.35 - (vessel.temperatureC - 20) / 100, 0.5, 1.4);
        vessel.emulsion = clamp(vessel.emulsion - this.settings.emulsion_decay_per_s * temperatureFactor * dt, 0, 1);
      }
    }

    _partition(vessel, dt) {
      const polarVolume = this.polarVolume(vessel);
      const oilVolume = vessel.solvents.carrier_oil;
      if (polarVolume <= EPS && oilVolume <= EPS) return;
      const waterFraction = this.waterFraction(vessel);
      const ethanolFraction = this.ethanolFraction(vessel);
      const baseRate = this.settings.partition_rate[vessel.mixing] || this.settings.partition_rate.none;
      const contact = this.contactFactor(vessel);
      const rate = clamp(baseRate * (0.35 + contact * 0.9) * dt, 0, 1);
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const dissolved = state.polar + state.oil;
        if (dissolved <= EPS) continue;
        if (polarVolume <= EPS) {
          state.oil += state.polar;
          state.polar = 0;
          continue;
        }
        if (oilVolume <= EPS) {
          state.polar += state.oil;
          state.oil = 0;
          continue;
        }
        const compound = this.compoundsById[compoundId];
        const affinity = compound?.phase_affinity || {};
        const polarAffinity = Math.max(0.001, (affinity.water || 0) * waterFraction + (affinity.ethanol || 0) * ethanolFraction);
        const oilAffinity = Math.max(0.001, affinity.oil || 0);
        const polarScore = polarAffinity * Math.pow(polarVolume, 0.72);
        const oilScore = oilAffinity * Math.pow(oilVolume, 0.72);
        const desiredPolar = dissolved * polarScore / Math.max(EPS, polarScore + oilScore);
        const delta = (desiredPolar - state.polar) * rate;
        state.polar += delta;
        state.oil -= delta;
        state.polar = Math.max(0, state.polar);
        state.oil = Math.max(0, state.oil);
      }
    }

    _runReactions(vessel, dt) {
      const candidates = [];
      const statusByReaction = {};
      for (const reaction of this.data.reactions) {
        const variants = this._reactionVariants(reaction, vessel);
        const variantStatuses = [];
        for (const variant of variants) {
          const evaluation = this._evaluateReaction(reaction, vessel, variant);
          variantStatuses.push(evaluation.status);
          if (evaluation.candidate) candidates.push(evaluation.candidate);
        }
        statusByReaction[reaction.id] = this._mergeReactionStatuses(reaction, variantStatuses);
      }

      const demandByKey = {};
      for (const candidate of candidates) {
        for (const reactant of candidate.reactants) {
          const key = `${reactant.compoundId}:${reactant.stateKey}`;
          demandByKey[key] = (demandByKey[key] || 0) + candidate.desiredExtent * reactant.coefficient;
        }
      }
      for (const candidate of candidates) {
        let scale = 1;
        for (const reactant of candidate.reactants) {
          const key = `${reactant.compoundId}:${reactant.stateKey}`;
          const demand = demandByKey[key] || 0;
          if (demand > EPS) scale = Math.min(scale, reactant.available / demand);
        }
        candidate.competitionScale = clamp(scale, 0, 1);
        candidate.extent = candidate.desiredExtent * candidate.competitionScale;
        const status = statusByReaction[candidate.reaction.id];
        status.rateEuPerS += candidate.rateEuPerS * candidate.competitionScale;
        status.desiredRateEuPerS += candidate.rateEuPerS;
        status.competitionScale = Math.min(status.competitionScale, candidate.competitionScale);
      }

      const reactionDelta = {};
      for (const candidate of candidates) {
        if (candidate.extent <= EPS) continue;
        for (const reactant of candidate.reactants) {
          const amount = candidate.extent * reactant.coefficient;
          this._consumeState(vessel, reactant.compoundId, reactant.stateKey, amount);
          reactionDelta[reactant.compoundId] = (reactionDelta[reactant.compoundId] || 0) - amount;
        }
        for (const product of candidate.products) {
          const amount = candidate.extent * product.coefficient;
          this._produceState(vessel, product.compoundId, product.stateKey, amount);
          reactionDelta[product.compoundId] = (reactionDelta[product.compoundId] || 0) + amount;
        }
        const reactionId = candidate.reaction.id;
        vessel.reactionProgress[reactionId] = (vessel.reactionProgress[reactionId] || 0) + candidate.extent;
        const threshold = candidate.reaction.presentation?.observation_threshold_eu ?? 0.04;
        if (!vessel.reactionObserved[reactionId] && vessel.reactionProgress[reactionId] >= threshold) {
          vessel.reactionObserved[reactionId] = true;
          this.recordEvent(
            candidate.reaction.presentation?.intentionally_subtle ? "subtle" : "reaction",
            candidate.reaction.presentation?.observation || `${candidate.reaction.name} became observable.`,
            vessel.id,
          );
        }
      }
      for (const [compoundId, delta] of Object.entries(reactionDelta)) {
        this.ledger.reactionNet[compoundId] = (this.ledger.reactionNet[compoundId] || 0) + delta;
      }
      vessel.reactionStatus = statusByReaction;
      vessel.activeReactionIds = Object.values(statusByReaction)
        .filter((status) => status.rateEuPerS > 0.00001)
        .sort((a, b) => b.rateEuPerS - a.rateEuPerS)
        .map((status) => status.id);
    }

    _reactionVariants(reaction, vessel) {
      const hasEither = [...(reaction.reactants || []), ...(reaction.products || [])]
        .some((term) => term.phase === "either_liquid");
      if (reaction.locus === "any_liquid" || hasEither) {
        const variants = [];
        if (this.polarVolume(vessel) > EPS) variants.push("polar");
        if (vessel.solvents.carrier_oil > EPS) variants.push("oil");
        return variants.length > 0 ? variants : ["polar"];
      }
      return [null];
    }

    _evaluateReaction(reaction, vessel, variant) {
      const blockers = [];
      const reactants = [];
      let availableExtent = Infinity;
      for (const term of reaction.reactants || []) {
        const stateKey = this._resolveStateKey(term.phase, term.state, variant);
        const available = this._availableState(vessel, term.compound_id, stateKey);
        const coefficient = Math.max(EPS, term.coefficient || 1);
        reactants.push({ compoundId: term.compound_id, stateKey, coefficient, available });
        availableExtent = Math.min(availableExtent, available / coefficient);
        if (available <= 0.0005) blockers.push(`Needs ${this.compoundsById[term.compound_id]?.name || term.compound_id} in ${this._stateLabel(stateKey)}.`);
      }
      if (!Number.isFinite(availableExtent)) availableExtent = 0;

      const condition = this._conditionEvaluation(reaction.conditions || {}, vessel);
      blockers.push(...condition.blockers);
      let catalystMultiplier = 1;
      const catalystsPresent = [];
      for (const catalyst of reaction.catalysts || []) {
        const amount = this._catalystAmount(vessel, catalyst);
        if (amount >= (catalyst.minimum_amount_eu || 0)) {
          catalystMultiplier *= catalyst.rate_multiplier || 1;
          catalystsPresent.push(this.compoundsById[catalyst.compound_id]?.name || catalyst.compound_id);
        }
      }
      let inhibitorMultiplier = 1;
      for (const inhibitor of reaction.inhibitors || []) {
        const amount = this._catalystAmount(vessel, inhibitor);
        if (amount >= (inhibitor.minimum_amount_eu || 0)) inhibitorMultiplier *= inhibitor.rate_multiplier || 0.5;
      }
      const baseRate = reaction.kinetics?.base_rate || 0;
      let concentrationBoost = 1;
      if (reaction.kinetics?.concentration_model === "mass_action" && reactants.length > 1) {
        const liquidVolumeScale = Math.max(1, this.totalLiquidVolume(vessel) / 10);
        const normalized = reactants.map((item) => Math.max(0.05, item.available / liquidVolumeScale));
        concentrationBoost = clamp(Math.pow(normalized.reduce((acc, value) => acc * value, 1), 1 / normalized.length), 0.3, 2.4);
      }
      const rate = availableExtent > EPS
        ? availableExtent * baseRate * this.settings.reaction_rate_scale
          * (vessel.environment?.reactionRateMultiplier ?? 1)
          * condition.factor * catalystMultiplier * inhibitorMultiplier * concentrationBoost
        : 0;
      const desiredExtent = Math.min(availableExtent, rate * 1); // converted to dt below
      const products = (reaction.products || []).map((term) => ({
        compoundId: term.compound_id,
        stateKey: this._resolveStateKey(term.phase, term.state, variant),
        coefficient: term.coefficient || 1,
      }));
      const status = {
        id: reaction.id,
        name: reaction.name,
        kind: reaction.kind,
        description: reaction.description,
        rateEuPerS: 0,
        desiredRateEuPerS: 0,
        competitionScale: 1,
        conditionFactor: condition.factor,
        blockers: [...new Set(blockers)],
        catalystsPresent,
        active: blockers.length === 0 && rate > EPS,
        presentation: reaction.presentation || {},
      };
      const candidate = blockers.length === 0 && rate > EPS
        ? {
          reaction,
          variant,
          reactants,
          products,
          rateEuPerS: rate,
          desiredExtent,
          competitionScale: 1,
          extent: 0,
        }
        : null;
      // Desired extent is assigned by the caller's dt to keep this evaluator side-effect free.
      if (candidate) candidate.desiredExtent = Math.min(availableExtent, rate * this._currentReactionDt);
      return { status, candidate };
    }

    _mergeReactionStatuses(reaction, statuses) {
      if (!statuses.length) {
        return {
          id: reaction.id,
          name: reaction.name,
          kind: reaction.kind,
          description: reaction.description,
          rateEuPerS: 0,
          desiredRateEuPerS: 0,
          competitionScale: 1,
          conditionFactor: 0,
          blockers: ["No compatible reaction locus is present."],
          catalystsPresent: [],
          active: false,
          presentation: reaction.presentation || {},
        };
      }
      const best = [...statuses].sort((a, b) => {
        if (a.active !== b.active) return a.active ? -1 : 1;
        if (a.blockers.length !== b.blockers.length) return a.blockers.length - b.blockers.length;
        return b.conditionFactor - a.conditionFactor;
      })[0];
      return { ...best, blockers: [...new Set(best.blockers)], competitionScale: 1 };
    }

    _conditionEvaluation(conditions, vessel) {
      const factors = [];
      const blockers = [];
      for (const [key, rule] of Object.entries(conditions)) {
        const value = this._conditionMetric(vessel, key);
        const factor = this._rangeFactor(value, rule, key === "temperature_c");
        factors.push(factor);
        if (factor <= 0.0001) blockers.push(this._conditionBlocker(key, value, rule));
      }
      const factor = factors.length === 0 ? 1 : Math.pow(factors.reduce((acc, value) => acc * Math.max(0, value), 1), 1 / factors.length);
      return { factor, blockers };
    }

    _rangeFactor(value, rule, isTemperature = false) {
      if (!rule || typeof rule !== "object") return 1;
      const minimum = rule.minimum;
      const maximum = rule.maximum;
      const optimum = rule.optimum;
      const shape = rule.shape;
      if (shape === "ramp") {
        if (minimum != null && value < minimum) return 0;
        if (optimum == null) return 1;
        if (value >= optimum) return 1;
        return clamp((value - minimum) / Math.max(EPS, optimum - minimum), 0, 1);
      }
      if (minimum != null && value < minimum) return 0;
      if (maximum != null && value > maximum) return 0;
      if (optimum != null) {
        if (value === optimum) return 1;
        if (value < optimum && minimum != null) return clamp((value - minimum) / Math.max(EPS, optimum - minimum), 0, 1);
        if (value > optimum && maximum != null) return clamp((maximum - value) / Math.max(EPS, maximum - optimum), 0, 1);
        return 1;
      }
      if (minimum != null && maximum == null) {
        const span = isTemperature ? 12 : 0.2;
        return clamp(0.15 + 0.85 * (value - minimum) / Math.max(EPS, span), 0, 1);
      }
      if (maximum != null && minimum == null) return value <= maximum ? 1 : 0;
      return 1;
    }

    _conditionMetric(vessel, key) {
      switch (key) {
        case "temperature_c": return vessel.temperatureC;
        case "water_fraction": return this.waterFraction(vessel);
        case "ethanol_fraction": return this.ethanolFraction(vessel);
        case "oil_fraction": return this.oilFraction(vessel);
        case "acidity_index": return this.acidityIndex(vessel);
        case "contact_factor": return this.contactFactor(vessel);
        case "mixing_intensity": return MIXING_VALUES[vessel.mixing] || 0;
        case "oxygen_exposure": return this.oxygenExposure(vessel);
        default: return 0;
      }
    }

    _conditionBlocker(key, value, rule) {
      const labels = {
        temperature_c: "Temperature",
        water_fraction: "Water fraction",
        ethanol_fraction: "Spirit fraction",
        oil_fraction: "Oil fraction",
        acidity_index: "Acidity index",
        contact_factor: "Interface contact",
        mixing_intensity: "Mixing intensity",
        oxygen_exposure: "Oxygen exposure",
      };
      const unit = key === "temperature_c" ? "°C" : "";
      if (rule.minimum != null && value < rule.minimum) return `${labels[key] || titleCase(key)} too low (${round(value, 2)}${unit}; needs ≥ ${rule.minimum}${unit}).`;
      if (rule.maximum != null && value > rule.maximum) return `${labels[key] || titleCase(key)} too high (${round(value, 2)}${unit}; needs ≤ ${rule.maximum}${unit}).`;
      return `${labels[key] || titleCase(key)} is outside the reaction window.`;
    }

    _resolveStateKey(phase, state, variant) {
      if (phase === "either_liquid") return variant || "polar";
      if (phase === "polar" || phase === "oil" || phase === "vapor") return phase;
      if (phase === "solid") {
        if (state === "suspended") return "solidSuspended";
        return "solidAny";
      }
      return "polar";
    }

    _availableState(vessel, compoundId, stateKey) {
      const state = this._compoundState(vessel, compoundId);
      if (stateKey === "solidAny") return state.solidSuspended + state.solidSettled;
      return state[stateKey] || 0;
    }

    _consumeState(vessel, compoundId, stateKey, amount) {
      const state = this._compoundState(vessel, compoundId);
      if (stateKey === "solidAny") {
        const fromSuspended = Math.min(state.solidSuspended, amount);
        state.solidSuspended -= fromSuspended;
        state.solidSettled = Math.max(0, state.solidSettled - (amount - fromSuspended));
      } else {
        state[stateKey] = Math.max(0, (state[stateKey] || 0) - amount);
      }
    }

    _produceState(vessel, compoundId, stateKey, amount) {
      const state = this._compoundState(vessel, compoundId);
      if (stateKey === "solidAny") state.solidSuspended += amount;
      else state[stateKey] = (state[stateKey] || 0) + amount;
    }

    _catalystAmount(vessel, catalyst) {
      const state = this._compoundState(vessel, catalyst.compound_id);
      switch (catalyst.required_phase) {
        case "polar": return state.polar;
        case "oil": return state.oil;
        case "interface": return (state.polar + state.oil) * this.contactFactor(vessel);
        case "solid": return state.solidSuspended + state.solidSettled;
        default: return state.polar + state.oil + state.solidSuspended;
      }
    }

    _crystallize(vessel, dt) {
      vessel.saturation = {};
      const polarVolume = this.polarVolume(vessel);
      if (polarVolume <= EPS) return;
      const ethanolFraction = this.ethanolFraction(vessel);
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const compound = this.compoundsById[compoundId];
        const polarSolubility = compound?.solubility?.polar;
        const crystal = polarSolubility?.crystallization;
        if (!crystal?.enabled) continue;
        const capacityPerMl = interpolateCurve(
          polarSolubility.temperature_curve,
          vessel.temperatureC,
          "temperature_c",
          "capacity_eu_per_ml",
        );
        const rawEthanolMultiplier = interpolateCurve(
          polarSolubility.ethanol_fraction_modifier,
          ethanolFraction,
          "fraction",
          "multiplier",
        ) || 1;
        const antisolventStrength = compound.simulation?.ethanol_antisolvent_strength ?? 1;
        const ethanolMultiplier = Math.pow(rawEthanolMultiplier, antisolventStrength);
        const capacity = Math.max(0.0001, polarVolume * capacityPerMl * ethanolMultiplier);
        const saturation = state.polar / capacity;
        vessel.saturation[compoundId] = { capacity, ratio: saturation };
        const spontaneous = crystal.spontaneous_nucleation_ratio ?? 1.18;
        const seededThreshold = crystal.seeded_nucleation_ratio ?? 1.02;
        if (saturation > 1) {
          if (dt > 0 && !vessel.nucleated[compoundId] && (saturation >= spontaneous || (vessel.seeded[compoundId] && saturation >= seededThreshold))) {
            vessel.nucleated[compoundId] = true;
            this.recordEvent("crystal", `${compound.name} nucleated at ${round(saturation, 2)}× saturation.`, vessel.id);
          }
          if (dt > 0 && vessel.nucleated[compoundId]) {
            const excess = Math.max(0, state.polar - capacity);
            const growth = Math.min(excess, Math.max(0.0005 * dt, excess * (crystal.growth_rate || 0.08) * dt));
            state.polar -= growth;
            state.solidSuspended += growth;
          }
        } else if (compound.simulation?.redissolution_mode !== "reaction_only") {
          const solids = state.solidSuspended + state.solidSettled;
          const room = Math.max(0, capacity - state.polar);
          if (dt > 0 && solids > EPS && room > EPS) {
            const rate = crystal.redissolution_rate || 0.1;
            const dissolve = Math.min(solids, room, Math.max(0.0005 * dt, solids * rate * dt));
            const fromSuspended = Math.min(state.solidSuspended, dissolve);
            state.solidSuspended -= fromSuspended;
            state.solidSettled -= dissolve - fromSuspended;
            state.polar += dissolve;
          }
          if (saturation < 0.95) vessel.nucleated[compoundId] = false;
        }
      }
    }

    _settleSolids(vessel, dt) {
      const mix = vessel.mixing;
      for (const state of Object.values(vessel.compounds)) {
        if (mix === "none") {
          const settle = Math.min(state.solidSuspended, state.solidSuspended * this.settings.solid_settle_per_s * dt);
          state.solidSuspended -= settle;
          state.solidSettled += settle;
        } else {
          const rate = this.settings.solid_resuspend_per_s[mix] || 0;
          const lift = Math.min(state.solidSettled, state.solidSettled * rate * dt);
          state.solidSettled -= lift;
          state.solidSuspended += lift;
        }
      }
    }

    _deriveAll() {
      for (const vessel of Object.values(this.vessels)) this._deriveVessel(vessel);
    }

    _deriveVessel(vessel) {
      vessel.appearance = {
        polarColor: this._phaseColor(vessel, "polar"),
        oilColor: this._phaseColor(vessel, "oil"),
        solidColor: this._solidColor(vessel),
        polarOpacity: this._phaseOpacity(vessel, "polar"),
        oilOpacity: this._phaseOpacity(vessel, "oil"),
        cloudiness: this.cloudiness(vessel),
      };
      vessel.effects = this._deriveEffects(vessel);
    }

    _phaseColor(vessel, phase) {
      let baseRgb;
      let baseWeight;
      if (phase === "polar") {
        const water = vessel.solvents.water;
        const ethanol = vessel.solvents.ethanol;
        if (water + ethanol <= EPS) return "#24242c";
        const waterColor = hexToRgb("#EAF7FF");
        const ethanolColor = hexToRgb("#FFF7E3");
        const total = water + ethanol;
        baseRgb = {
          r: (waterColor.r * water + ethanolColor.r * ethanol) / total,
          g: (waterColor.g * water + ethanolColor.g * ethanol) / total,
          b: (waterColor.b * water + ethanolColor.b * ethanol) / total,
        };
        baseWeight = Math.max(2.4, total * 0.055);
      } else {
        const oil = vessel.solvents.carrier_oil;
        if (oil <= EPS) return "#24242c";
        baseRgb = hexToRgb("#F7E8A8");
        baseWeight = Math.max(2.2, oil * 0.06);
      }
      let r = baseRgb.r * baseWeight;
      let g = baseRgb.g * baseWeight;
      let b = baseRgb.b * baseWeight;
      let weight = baseWeight;
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const amount = state[phase];
        if (amount <= EPS) continue;
        const compound = this.compoundsById[compoundId];
        const strength = compound?.physical?.color_strength || 0;
        const contribution = amount * strength * 1.7;
        if (contribution <= EPS) continue;
        const rgb = hexToRgb(compound.physical.color);
        r += rgb.r * contribution;
        g += rgb.g * contribution;
        b += rgb.b * contribution;
        weight += contribution;
      }
      return rgbToHex({ r: r / weight, g: g / weight, b: b / weight });
    }

    _solidColor(vessel) {
      let r = 210;
      let g = 210;
      let b = 215;
      let weight = 1;
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const amount = state.solidSuspended + state.solidSettled;
        if (amount <= EPS) continue;
        const compound = this.compoundsById[compoundId];
        const color = compound?.solubility?.polar?.crystallization?.crystal_color || compound?.physical?.color || "#cccccc";
        const rgb = hexToRgb(color);
        r += rgb.r * amount;
        g += rgb.g * amount;
        b += rgb.b * amount;
        weight += amount;
      }
      return rgbToHex({ r: r / weight, g: g / weight, b: b / weight });
    }

    _phaseOpacity(vessel, phase) {
      let opacity = phase === "polar" ? 0.72 : 0.76;
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const compound = this.compoundsById[compoundId];
        opacity += state[phase] * (compound?.physical?.opacity || 0) * 0.045;
      }
      return clamp(opacity, 0.58, 0.98);
    }

    cloudiness(vessel) {
      const suspended = sum(Object.values(vessel.compounds).map((state) => state.solidSuspended));
      return clamp(vessel.emulsion * 0.72 + suspended * 0.035, 0, 1);
    }

    _deriveEffects(vessel) {
      const results = {};
      const volumeScale = Math.max(1, this.totalLiquidVolume(vessel) / 50);
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const compound = this.compoundsById[compoundId];
        if (!compound?.effects) continue;
        const bioavailable = state.polar + state.oil * 0.85 + state.solidSuspended * 0.35 + state.solidSettled * 0.08;
        for (const [effectId, strength] of Object.entries(compound.effects)) {
          results[effectId] = (results[effectId] || 0) + bioavailable * strength / volumeScale;
        }
      }
      return results;
    }

    _recordHistory(vessel, dt) {
      vessel.historyAccumulator += dt;
      if (vessel.historyAccumulator < this.settings.history_interval_s) return;
      vessel.historyAccumulator %= this.settings.history_interval_s;
      const compounds = {};
      for (const compoundId of this.data.tuning.focus_compound_ids) compounds[compoundId] = this.compoundTotal(vessel, compoundId, false);
      vessel.history.push({
        timeS: this.simTimeS,
        temperatureC: vessel.temperatureC,
        water: vessel.solvents.water,
        ethanol: vessel.solvents.ethanol,
        oil: vessel.solvents.carrier_oil,
        emulsion: vessel.emulsion,
        compounds,
      });
      const minimumTime = this.simTimeS - this.settings.history_seconds;
      while (vessel.history.length > 0 && vessel.history[0].timeS < minimumTime) vessel.history.shift();
    }

    polarVolume(vessel) {
      return vessel.solvents.water + vessel.solvents.ethanol;
    }

    totalLiquidVolume(vessel) {
      return this.polarVolume(vessel) + vessel.solvents.carrier_oil;
    }

    waterFraction(vessel) {
      const polar = this.polarVolume(vessel);
      return polar <= EPS ? 0 : vessel.solvents.water / polar;
    }

    ethanolFraction(vessel) {
      const polar = this.polarVolume(vessel);
      return polar <= EPS ? 0 : vessel.solvents.ethanol / polar;
    }

    oilFraction(vessel) {
      const total = this.totalLiquidVolume(vessel);
      return total <= EPS ? 0 : vessel.solvents.carrier_oil / total;
    }

    contactFactor(vessel) {
      if (this.polarVolume(vessel) <= EPS || vessel.solvents.carrier_oil <= EPS) return 0;
      const mixing = MIXING_VALUES[vessel.mixing] || 0;
      return clamp(0.04 + mixing * 0.7 + vessel.emulsion * 0.38, 0, 1);
    }

    oxygenExposure(vessel) {
      const base = this.evaporationSettings.apparatus_oxygen_exposure[vessel.apparatus] ?? 1;
      const mixingBoost = (MIXING_VALUES[vessel.mixing] || 0) * 0.32;
      return clamp((base + mixingBoost) * (vessel.environment?.oxidationMultiplier ?? 1), 0, 1);
    }

    acidityIndex(vessel) {
      const polarVolume = this.polarVolume(vessel);
      if (polarVolume <= EPS) return 7;
      let load = 0;
      for (const [compoundId, state] of Object.entries(vessel.compounds)) {
        const acidity = this.compoundsById[compoundId]?.acidity;
        if (!acidity || state.polar <= EPS) continue;
        const direction = acidity.direction === "base" ? 1 : -1;
        load += direction * state.polar * (acidity.strength || 0) * (acidity.buffer_capacity || 0.3);
      }
      const scale = polarVolume * 0.025 + 0.7;
      return clamp(7 + (load / scale) * 2, 1, 13);
    }

    compoundTotal(vessel, compoundId, includeFilterCake = true) {
      const state = this._compoundState(vessel, compoundId);
      return STATE_KEYS.reduce((total, key) => total + (key === "filterCake" && !includeFilterCake ? 0 : state[key]), 0);
    }

    sourceCompoundTotal(vessel, compoundId) {
      return sum(
        [...vessel.ingredientSources, ...vessel.ingredientFilterCake]
          .map((source) => source.reservoirCompounds[compoundId] || 0),
      );
    }

    matterCompoundTotal(vessel, compoundId, includeFilterCake = true) {
      return this.compoundTotal(vessel, compoundId, includeFilterCake) + this.sourceCompoundTotal(vessel, compoundId);
    }

    totalSolids(vessel) {
      return sum(Object.values(vessel.compounds).map((state) => state.solidSuspended + state.solidSettled));
    }

    audit() {
      const solventCurrent = { water: 0, ethanol: 0, carrier_oil: 0 };
      const compoundCurrent = {};
      const sourceCompoundCurrent = {};
      let ingredientMassCurrent = 0;
      for (const vessel of Object.values(this.vessels)) {
        for (const componentId of Object.keys(solventCurrent)) solventCurrent[componentId] += vessel.solvents[componentId];
        for (const [compoundId, state] of Object.entries(vessel.compounds)) {
          compoundCurrent[compoundId] = (compoundCurrent[compoundId] || 0) + STATE_KEYS.reduce((total, key) => total + state[key], 0);
        }
        for (const source of [...vessel.ingredientSources, ...vessel.ingredientFilterCake]) {
          ingredientMassCurrent += source.remainingMassG;
          for (const [compoundId, amount] of Object.entries(source.reservoirCompounds)) {
            sourceCompoundCurrent[compoundId] = (sourceCompoundCurrent[compoundId] || 0) + amount;
            compoundCurrent[compoundId] = (compoundCurrent[compoundId] || 0) + amount;
          }
        }
      }
      const solventDiscrepancy = {};
      for (const componentId of Object.keys(solventCurrent)) {
        solventDiscrepancy[componentId] = this.ledger.solventAdded[componentId]
          - this.ledger.solventLost[componentId]
          - solventCurrent[componentId];
      }
      const compoundIds = new Set([
        ...Object.keys(this.ledger.compoundAdded),
        ...Object.keys(this.ledger.reactionNet),
        ...Object.keys(this.ledger.compoundLost),
        ...Object.keys(compoundCurrent),
      ]);
      const compoundDiscrepancy = {};
      for (const compoundId of compoundIds) {
        compoundDiscrepancy[compoundId] = (this.ledger.compoundAdded[compoundId] || 0)
          + (this.ledger.reactionNet[compoundId] || 0)
          - (this.ledger.compoundLost[compoundId] || 0)
          - (compoundCurrent[compoundId] || 0);
      }
      const maxSolventError = Math.max(0, ...Object.values(solventDiscrepancy).map(Math.abs));
      const maxCompoundError = Math.max(0, ...Object.values(compoundDiscrepancy).map(Math.abs));
      const ingredientMassDiscrepancy = this.ledger.ingredientMassAdded - ingredientMassCurrent;
      return {
        solventCurrent,
        compoundCurrent,
        sourceCompoundCurrent,
        ingredientMassCurrent,
        ingredientMassDiscrepancy,
        solventDiscrepancy,
        compoundDiscrepancy,
        maxSolventError,
        maxCompoundError,
        healthy: maxSolventError < 1e-5 && maxCompoundError < 1e-5 && Math.abs(ingredientMassDiscrepancy) < 1e-5,
      };
    }

    recordEvent(type, message, vesselId = null) {
      this.eventLog.unshift({
        timeS: this.simTimeS,
        type,
        message,
        vesselId,
      });
      if (this.eventLog.length > this.settings.event_log_limit) this.eventLog.length = this.settings.event_log_limit;
    }

    snapshot() {
      return {
        simTimeS: this.simTimeS,
        speed: this.speed,
        running: this.running,
        selectedVesselId: this.selectedVesselId,
        vessels: this.vessels,
        eventLog: this.eventLog,
        audit: this.audit(),
      };
    }

    exportState() {
      return JSON.stringify({
        meta: this.data.meta,
        exportedAtSimulationSecond: this.simTimeS,
        vessels: this.vessels,
        ledger: this.ledger,
        eventLog: this.eventLog,
      }, null, 2);
    }

    loadVesselState(vesselId, vesselState, options = {}) {
      if (!vesselState || typeof vesselState !== "object") throw new Error("A vessel state object is required.");
      const current = this._requireVessel(vesselId);
      const base = createVessel(vesselId, options.name || vesselState.name || current.name, this.settings.ambient_temperature_c);
      const loaded = {
        ...base,
        ...deepClone(vesselState),
        id: vesselId,
        name: options.name || vesselState.name || current.name,
        solvents: { ...base.solvents, ...(vesselState.solvents || {}) },
        compounds: deepClone(vesselState.compounds || {}),
        ingredientSources: deepClone(vesselState.ingredientSources || []),
        ingredientFilterCake: deepClone(vesselState.ingredientFilterCake || []),
        environment: { ...base.environment, ...(vesselState.environment || {}) },
      };
      if (!this.vessels[loaded.distillTarget] || loaded.distillTarget === vesselId) loaded.distillTarget = base.distillTarget;
      this.vessels[vesselId] = loaded;
      if (options.rebaseLedger !== false) this.rebaseLedger();
      this._deriveVessel(loaded);
      return loaded;
    }

    vesselMatterAmount(vessel) {
      const solventAmount = sum(Object.values(vessel.solvents || {}).map((value) => Number(value || 0)));
      const compoundAmount = sum(Object.values(vessel.compounds || {}).flatMap((state) => (
        STATE_KEYS.map((key) => Number(state[key] || 0))
      )));
      const matrixMass = sum(
        [...(vessel.ingredientSources || []), ...(vessel.ingredientFilterCake || [])]
          .map((source) => Number(source.remainingMassG || 0)),
      );
      return solventAmount + compoundAmount + matrixMass;
    }

    takeVesselState(vesselId) {
      const vessel = this._requireVessel(vesselId);
      if (this.vesselMatterAmount(vessel) <= EPS) throw new Error(`${vessel.name} is empty.`);
      const contents = deepClone(vessel);
      this.vessels[vesselId] = createVessel(vesselId, vessel.name, this.settings.ambient_temperature_c);
      this.rebaseLedger();
      this._deriveVessel(this.vessels[vesselId]);
      this.recordEvent("transfer", `${vessel.name} contents moved into storage.`, vesselId);
      return contents;
    }

    rebaseLedger() {
      const ledger = {
        solventAdded: { water: 0, ethanol: 0, carrier_oil: 0 },
        solventLost: { water: 0, ethanol: 0, carrier_oil: 0 },
        compoundAdded: {},
        compoundLost: {},
        reactionNet: {},
        ingredientMassAdded: 0,
      };
      for (const vessel of Object.values(this.vessels)) {
        for (const componentId of Object.keys(ledger.solventAdded)) {
          ledger.solventAdded[componentId] += Number(vessel.solvents[componentId] || 0);
        }
        for (const [compoundId, state] of Object.entries(vessel.compounds || {})) {
          ledger.compoundAdded[compoundId] = (ledger.compoundAdded[compoundId] || 0)
            + STATE_KEYS.reduce((total, key) => total + Number(state[key] || 0), 0);
        }
        for (const source of [...(vessel.ingredientSources || []), ...(vessel.ingredientFilterCake || [])]) {
          ledger.ingredientMassAdded += Number(source.remainingMassG || 0);
          for (const [compoundId, amount] of Object.entries(source.reservoirCompounds || {})) {
            ledger.compoundAdded[compoundId] = (ledger.compoundAdded[compoundId] || 0) + Number(amount || 0);
          }
        }
      }
      this.ledger = ledger;
      return ledger;
    }

    _requireVessel(vesselId) {
      const vessel = this.vessels[vesselId];
      if (!vessel) throw new Error(`Unknown vessel: ${vesselId}`);
      return vessel;
    }

    _compoundState(vessel, compoundId) {
      if (!vessel.compounds[compoundId]) vessel.compounds[compoundId] = createCompoundState();
      return vessel.compounds[compoundId];
    }

    _normalizeAdditionPhase(vessel, compound, phase) {
      const normalized = String(phase || "auto");
      if (["polar", "oil", "vapor", "solidSuspended", "solidSettled"].includes(normalized)) return normalized;
      if (normalized === "solid") return "solidSuspended";
      const preferred = compound.simulation?.default_addition_phase;
      if (preferred && preferred !== "auto") return preferred === "solid" ? "solidSuspended" : preferred;
      return this._bestLiquidPhase(vessel, compound);
    }

    _bestLiquidPhase(vessel, compound) {
      const polarVolume = this.polarVolume(vessel);
      const oilVolume = vessel.solvents.carrier_oil;
      if (polarVolume <= EPS && oilVolume > EPS) return "oil";
      if (oilVolume <= EPS) return "polar";
      const affinity = compound?.phase_affinity || {};
      const polarAffinity = (affinity.water || 0) * this.waterFraction(vessel) + (affinity.ethanol || 0) * this.ethanolFraction(vessel);
      return (affinity.oil || 0) * oilVolume > polarAffinity * polarVolume ? "oil" : "polar";
    }

    _stateLabel(stateKey) {
      const labels = {
        polar: "the polar phase",
        oil: "the oil phase",
        vapor: "vapor",
        solidAny: "the solid phase",
        solidSuspended: "suspended solid",
        solidSettled: "settled solid",
      };
      return labels[stateKey] || titleCase(stateKey);
    }
  }

  // Wrap _runReactions so _evaluateReaction can remain generic while receiving the substep duration.
  const originalRunReactions = AlchemyEngine.prototype._runReactions;
  AlchemyEngine.prototype._runReactions = function wrappedRunReactions(vessel, dt) {
    this._currentReactionDt = dt;
    try {
      return originalRunReactions.call(this, vessel, dt);
    } finally {
      this._currentReactionDt = 0;
    }
  };

  return {
    AlchemyEngine,
    STATE_KEYS,
    MIXING_VALUES,
    clamp,
    round,
    titleCase,
    interpolateCurve,
  };
});
