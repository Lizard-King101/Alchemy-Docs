(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemySim = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const round = (value, digits = 2) => {
    const factor = 10 ** digits;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  };

  const EFFECT_LABELS = Object.freeze({
    sedation: "Sedation",
    stimulation: "Stimulation",
    dream: "Dream",
    lucidity: "Lucidity",
    healing: "Healing",
    toxicity: "Toxicity",
    confusion: "Confusion",
    nausea: "Nausea",
  });

  const COMPOUNDS = Object.freeze({
    somnine: {
      name: "Somnine",
      formula: "SmN",
      family: "Alkaloid",
      description: "A delicate sedative alkaloid. It remains useful at gentle temperatures but quietly denatures when overheated.",
      solubility: { water: 1.0, spirit: 0.64 },
      extractionRate: 0.012,
      color: "#b9dcff",
      colorStrength: 0.24,
      opacity: 0.02,
      acidity: 0.15,
      effects: { sedation: 1.0 },
      rule: "Sedative; begins degrading above ~74°C.",
    },
    somnalene: {
      name: "Somnalene",
      formula: "SmL",
      family: "Denatured alkaloid",
      description: "The deceptively similar-looking breakdown product of Somnine. It retains little sedative value and causes queasiness.",
      solubility: { water: 1.0, spirit: 0.8 },
      extractionRate: 0,
      color: "#c5dbed",
      colorStrength: 0.18,
      opacity: 0.02,
      acidity: 0.05,
      effects: { sedation: 0.15, nausea: 0.45 },
      rule: "Looks similar to Somnine, but is weak and nauseating.",
    },
    veiloside: {
      name: "Veiloside",
      formula: "Vei-G",
      family: "Veil glycoside",
      description: "A mostly inactive yellow precursor. Controlled heat releases its dream-active derivative.",
      solubility: { water: 0.38, spirit: 1.12 },
      extractionRate: 0.010,
      color: "#f1d85b",
      colorStrength: 0.82,
      opacity: 0.04,
      acidity: 0,
      effects: {},
      rule: "Converts to Veiline from roughly 48–85°C.",
    },
    veiline: {
      name: "Veiline",
      formula: "Vei",
      family: "Veil alkaloid",
      description: "A violet dream-active compound released from Veiloside. It can combine with Emberic Acid to form Oneirite.",
      solubility: { water: 0.72, spirit: 1.0 },
      extractionRate: 0,
      color: "#a566d8",
      colorStrength: 1.08,
      opacity: 0.05,
      acidity: 0,
      effects: { dream: 0.8, confusion: 0.08 },
      rule: "Dream-active; reacts with Emberic Acid; degrades at extreme heat.",
    },
    emberic_acid: {
      name: "Emberic Acid",
      formula: "EmA",
      family: "Organic acid",
      description: "A warm, orange acid that drives several veil reactions and lowers the brew's pH.",
      solubility: { water: 1.08, spirit: 0.66 },
      extractionRate: 0.015,
      color: "#ec6f3c",
      colorStrength: 0.72,
      opacity: 0.03,
      acidity: -1.0,
      effects: { toxicity: 0.05 },
      rule: "Acidic reactant; combines with Veiline at warm temperatures.",
    },
    vigilene: {
      name: "Vigilene",
      formula: "Vig",
      family: "Stimulant alkaloid",
      description: "A robust yellow stimulant that survives temperatures which destroy more delicate compounds.",
      solubility: { water: 0.82, spirit: 1.0 },
      extractionRate: 0.012,
      color: "#ffd95a",
      colorStrength: 0.50,
      opacity: 0.02,
      acidity: 0.1,
      effects: { stimulation: 1.0 },
      rule: "Stimulant; stable throughout the prototype's temperature range.",
    },
    oneirite: {
      name: "Oneirite",
      formula: "OnR",
      family: "Veil salt",
      description: "A vivid violet compound associated with lucid dreams. Argent Resin lets it form at safer temperatures.",
      solubility: { water: 0.94, spirit: 1.0 },
      extractionRate: 0,
      color: "#7c3dcc",
      colorStrength: 1.55,
      opacity: 0.08,
      acidity: -0.1,
      effects: { lucidity: 1.0, dream: 0.65, sedation: 0.18 },
      rule: "Lucid-dream compound; breaks down above ~86°C.",
    },
    umbrol: {
      name: "Umbrol",
      formula: "UmB",
      family: "Charred veil compound",
      description: "A dark purple heat-damaged veil product. Potent, disorienting, and visibly ominous.",
      solubility: { water: 0.9, spirit: 1.0 },
      extractionRate: 0,
      color: "#3e176f",
      colorStrength: 1.9,
      opacity: 0.18,
      acidity: -0.05,
      effects: { dream: 1.1, confusion: 0.9, toxicity: 0.3 },
      rule: "Forms when Veiline or Oneirite is severely overheated.",
    },
    argent_resin: {
      name: "Argent Resin",
      formula: "AgR",
      family: "Catalytic resin",
      description: "A silver catalytic resin. It accelerates veil reactions without being consumed, but water leaves much of it suspended and filterable.",
      solubility: { water: 0.25, spirit: 1.18 },
      extractionRate: 0.008,
      phaseBySolvent: { water: "suspended", spirit: "dissolved" },
      color: "#c9d0d8",
      colorStrength: 0.13,
      opacity: 0.24,
      acidity: 0,
      effects: {},
      rule: "Catalyst; greatly speeds Oneirite formation. Filtering can remove suspended resin.",
    },
    verdant_salt: {
      name: "Verdant Salt",
      formula: "VeS",
      family: "Mineral salt",
      description: "A pale green salt that binds Mordrine into a nearly inert precipitate.",
      solubility: { water: 1.05, spirit: 0.34 },
      extractionRate: 0.014,
      color: "#9bd6a5",
      colorStrength: 0.24,
      opacity: 0.02,
      acidity: 0.55,
      effects: {},
      rule: "Detoxifying reactant; binds Mordrine between ~30–80°C.",
    },
    vitae_glycoside: {
      name: "Vitae Glycoside",
      formula: "Vit-G",
      family: "Restorative glycoside",
      description: "A green restorative precursor. Warm hydrolysis activates it into Vitaene.",
      solubility: { water: 0.94, spirit: 0.48 },
      extractionRate: 0.011,
      color: "#75b970",
      colorStrength: 0.56,
      opacity: 0.04,
      acidity: 0,
      effects: { healing: 0.08 },
      rule: "Mostly inactive; converts to Vitaene around 55–95°C.",
    },
    vitaene: {
      name: "Vitaene",
      formula: "Vit",
      family: "Restorative alkaloid",
      description: "The active restorative product of Vitae Glycoside. Strong heat scorches it into Bitter Ash.",
      solubility: { water: 1.0, spirit: 0.75 },
      extractionRate: 0,
      color: "#45c783",
      colorStrength: 0.92,
      opacity: 0.04,
      acidity: 0.05,
      effects: { healing: 1.0 },
      rule: "Healing compound; begins scorching above ~90°C.",
    },
    mordrine: {
      name: "Mordrine",
      formula: "Mor",
      family: "Toxic alkaloid",
      description: "A crimson toxic alkaloid hiding alongside Bloodroot's restorative precursor.",
      solubility: { water: 0.82, spirit: 1.06 },
      extractionRate: 0.013,
      color: "#a43349",
      colorStrength: 0.92,
      opacity: 0.04,
      acidity: 0.2,
      effects: { toxicity: 1.2 },
      rule: "Toxic; Verdant Salt can bind it into inert Mordate.",
    },
    mordate: {
      name: "Mordate",
      formula: "Mor-S",
      family: "Inert precipitate",
      description: "A nearly colorless precipitate formed when Verdant Salt binds Mordrine. It can be filtered away.",
      solubility: { water: 0, spirit: 0 },
      extractionRate: 0,
      color: "#d2c5b5",
      colorStrength: 0.05,
      opacity: 0.72,
      acidity: 0,
      effects: {},
      rule: "Inert suspended product; filtering improves clarity.",
    },
    bitter_ash: {
      name: "Bitter Ash",
      formula: "BtA",
      family: "Scorched organic",
      description: "The brown, unpleasant product of overheated Vitaene.",
      solubility: { water: 0.5, spirit: 0.45 },
      extractionRate: 0,
      color: "#69463b",
      colorStrength: 1.22,
      opacity: 0.22,
      acidity: -0.15,
      effects: { toxicity: 0.55, nausea: 0.72 },
      rule: "Forms when active Vitaene is held above ~90°C.",
    },
  });

  const INGREDIENTS = Object.freeze({
    moonflower: {
      name: "Moonflower",
      mark: "MF",
      reputation: "A delicate sleep herb with a yellow precursor hidden beneath its familiar calming reputation.",
      compounds: { somnine: 8, veiloside: 7 },
      hint: "Gentle heat can reveal dream chemistry without destroying Somnine.",
    },
    emberroot: {
      name: "Emberroot",
      mark: "ER",
      reputation: "A warm stimulant root whose acidic extract reacts with veil compounds.",
      compounds: { emberic_acid: 7, vigilene: 6 },
      hint: "Its acid can create Oneirite, while Vigilene remains stimulating.",
    },
    silver_moss: {
      name: "Silver Moss",
      mark: "SM",
      reputation: "A stabilizer and purifier containing both a catalytic resin and detoxifying salt.",
      compounds: { argent_resin: 4, verdant_salt: 5 },
      hint: "Add it before filtering if you want its suspended catalyst to participate.",
    },
    bloodroot: {
      name: "Bloodroot",
      mark: "BR",
      reputation: "A dangerous restorative root carrying healing potential beside a crimson toxin.",
      compounds: { vitae_glycoside: 9, mordrine: 6 },
      hint: "Warmth activates healing, but detoxification requires Verdant Salt.",
    },
  });

  const REACTION_INFO = Object.freeze({
    release_veiline: {
      name: "Veiloside hydrolysis",
      equation: "Veiloside → Veiline",
      message: "Veiloside is releasing violet Veiline.",
    },
    denature_somnine: {
      name: "Somnine denaturation",
      equation: "Somnine → Somnalene",
      message: "Somnine is quietly denaturing into weak Somnalene.",
    },
    form_oneirite: {
      name: "Oneirite formation",
      equation: "Veiline + Emberic Acid → Oneirite",
      message: "Veiline and Emberic Acid are forming vivid Oneirite.",
    },
    char_oneirite: {
      name: "Oneirite charring",
      equation: "Oneirite → Umbrol",
      message: "Oneirite is darkening into disorienting Umbrol.",
    },
    char_veiline: {
      name: "Veiline charring",
      equation: "Veiline → Umbrol",
      message: "Excess heat is charring Veiline into Umbrol.",
    },
    activate_vitae: {
      name: "Vitae activation",
      equation: "Vitae Glycoside → Vitaene",
      message: "Vitae Glycoside is hydrolyzing into active Vitaene.",
    },
    scorch_vitaene: {
      name: "Vitaene scorching",
      equation: "Vitaene → Bitter Ash",
      message: "Vitaene is scorching into Bitter Ash.",
    },
    bind_mordrine: {
      name: "Mordrine binding",
      equation: "Mordrine + Verdant Salt → Mordate",
      message: "Verdant Salt is binding Mordrine into a pale precipitate.",
    },
  });

  function makeEmptyMap() {
    return Object.fromEntries(Object.keys(COMPOUNDS).map((id) => [id, 0]));
  }

  function addToMap(map, id, amount) {
    map[id] = (map[id] || 0) + amount;
  }

  function removeFromMap(map, id, amount) {
    const actual = Math.min(map[id] || 0, Math.max(0, amount));
    map[id] = Math.max(0, (map[id] || 0) - actual);
    return actual;
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHex({ r, g, b }) {
    const part = (value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0");
    return `#${part(r)}${part(g)}${part(b)}`;
  }

  function temperatureWindow(temp, min, optimum, max, tail = 0.15) {
    if (temp < min || temp > max) return 0;
    if (temp <= optimum) return clamp((temp - min) / Math.max(0.001, optimum - min), 0, 1);
    const decline = (temp - optimum) / Math.max(0.001, max - optimum);
    return clamp(1 - decline * (1 - tail), tail, 1);
  }

  function amountLabel(amount) {
    if (amount < 0.005) return "trace";
    if (amount < 0.5) return "very low";
    if (amount < 1.5) return "low";
    if (amount < 3.5) return "moderate";
    if (amount < 6.5) return "high";
    return "very high";
  }

  class AlchemySimulation {
    constructor(options = {}) {
      this.options = {
        maxLogEntries: 120,
        ...options,
      };
      this.reset(options.solvent || "water");
    }

    reset(solvent = "water") {
      this.time = 0;
      this.temperature = 20;
      this.targetTemperature = 20;
      this.solvent = solvent === "spirit" ? "spirit" : "water";
      this.stirring = false;
      this.iceBathRemaining = 0;
      this.solids = [];
      this.dissolved = makeEmptyMap();
      this.suspended = makeEmptyMap();
      this.logEntries = [];
      this.reactionState = {};
      this.reactionRates = {};
      this.totalFiltered = 0;
      this.version = 0;
      this._lastColorFamily = "clear";
      this._lastColorLogTime = -999;
      this._log(`Clean ${this.solvent === "water" ? "water" : "spirit"} flask prepared.`, "system");
      return this.getSnapshot();
    }

    isEmpty() {
      const compoundTotal = Object.values(this.dissolved).reduce((sum, value) => sum + value, 0)
        + Object.values(this.suspended).reduce((sum, value) => sum + value, 0);
      return this.solids.length === 0 && compoundTotal < 0.001;
    }

    setSolvent(solvent) {
      if (!this.isEmpty()) {
        throw new Error("The base solvent is locked once ingredients have been added. Reset the flask first.");
      }
      this.solvent = solvent === "spirit" ? "spirit" : "water";
      this._log(`Base solvent changed to ${this.solvent}.`, "process");
      this.version += 1;
    }

    addIngredient(ingredientId, crushed = false) {
      const ingredient = INGREDIENTS[ingredientId];
      if (!ingredient) throw new Error(`Unknown ingredient: ${ingredientId}`);

      const remaining = makeEmptyMap();
      Object.entries(ingredient.compounds).forEach(([compoundId, amount]) => {
        remaining[compoundId] = amount;
      });

      this.solids.push({
        ingredientId,
        crushed: Boolean(crushed),
        remaining,
        addedAt: this.time,
      });
      this._log(`${ingredient.name} added ${crushed ? "crushed" : "whole"}.`, "process");
      this.version += 1;
      return this.getSnapshot();
    }

    setTargetTemperature(value) {
      this.targetTemperature = clamp(Number(value) || 20, 5, 110);
      this.iceBathRemaining = 0;
      this.version += 1;
    }

    setStirring(value) {
      const next = Boolean(value);
      if (next !== this.stirring) {
        this.stirring = next;
        this._log(next ? "Stirring started." : "Stirring stopped.", "process");
        this.version += 1;
      }
    }

    applyIceBath() {
      this.targetTemperature = 8;
      this.iceBathRemaining = 15;
      this._log("Ice bath applied. Cooling rate increased temporarily.", "process");
      this.version += 1;
    }

    filter() {
      let removedSolid = 0;
      this.solids.forEach((solid) => {
        removedSolid += Object.values(solid.remaining).reduce((sum, value) => sum + value, 0);
      });
      const removedSuspended = Object.values(this.suspended).reduce((sum, value) => sum + value, 0);
      this.solids = [];
      this.suspended = makeEmptyMap();
      this.totalFiltered += removedSolid + removedSuspended;
      this._log(
        `Filtered the flask: ${round(removedSolid, 1)} units of solids and ${round(removedSuspended, 1)} units of suspended material removed.`,
        "process",
      );
      this.version += 1;
      return { removedSolid, removedSuspended };
    }

    tick(seconds) {
      let remaining = Math.max(0, Number(seconds) || 0);
      const maxSubstep = 0.2;
      while (remaining > 0.000001) {
        const dt = Math.min(maxSubstep, remaining);
        this._step(dt);
        remaining -= dt;
      }
      this._updateColorLog();
      this.version += 1;
      return this.getSnapshot();
    }

    _step(dt) {
      this.time += dt;
      this._updateTemperature(dt);
      this._extractCompounds(dt);
      this.reactionRates = {};
      this._runReactions(dt);
      this._settleReactionStates();
    }

    _updateTemperature(dt) {
      const delta = this.targetTemperature - this.temperature;
      if (Math.abs(delta) < 0.001) {
        this.temperature = this.targetTemperature;
      } else {
        const heating = delta > 0;
        const baseRate = heating ? 2.4 : 1.45;
        const rate = !heating && this.iceBathRemaining > 0 ? 6.2 : baseRate;
        this.temperature += Math.sign(delta) * Math.min(Math.abs(delta), rate * dt);
      }
      if (this.iceBathRemaining > 0) this.iceBathRemaining = Math.max(0, this.iceBathRemaining - dt);
    }

    _extractCompounds(dt) {
      const tempFactor = clamp(0.32 + ((this.temperature - 10) / 90) * 1.9, 0.18, 2.35);
      const stirFactor = this.stirring ? 1.7 : 1;

      this.solids.forEach((solid) => {
        const particleFactor = solid.crushed ? 3.15 : 1;
        Object.entries(solid.remaining).forEach(([compoundId, remaining]) => {
          if (remaining <= 0.000001) return;
          const compound = COMPOUNDS[compoundId];
          const solventFactor = compound.solubility[this.solvent] || 0;
          const k = compound.extractionRate * particleFactor * stirFactor * tempFactor * solventFactor;
          if (k <= 0) return;
          const extracted = remaining * (1 - Math.exp(-k * dt));
          solid.remaining[compoundId] = Math.max(0, remaining - extracted);
          const phase = compound.phaseBySolvent?.[this.solvent] || "dissolved";
          addToMap(phase === "suspended" ? this.suspended : this.dissolved, compoundId, extracted);
        });
      });
    }

    _runReactions(dt) {
      const veilosideHeatFactor = this.temperature < 47
        ? 0
        : this.temperature <= 68
          ? clamp((this.temperature - 47) / 21, 0, 1)
          : 1 + Math.min(0.85, ((this.temperature - 68) / 42) * 0.85);
      this._firstOrderReaction({
        id: "release_veiline",
        reactant: "veiloside",
        product: "veiline",
        yield: 0.94,
        k: 0.019 * veilosideHeatFactor,
        dt,
      });

      const somnineOverheat = Math.max(0, this.temperature - 72);
      this._firstOrderReaction({
        id: "denature_somnine",
        reactant: "somnine",
        product: "somnalene",
        yield: 0.88,
        k: clamp(0.006 * (somnineOverheat / 8) ** 2, 0, 0.14),
        dt,
      });

      const catalystAmount = (this.dissolved.argent_resin || 0) + (this.suspended.argent_resin || 0);
      const catalystFactor = 1 + Math.min(4.5, catalystAmount * 0.92);
      const oneiriteTempFactor = temperatureWindow(this.temperature, 48, 66, 88, 0.48);
      this._binaryReaction({
        id: "form_oneirite",
        reactantA: "veiline",
        reactantB: "emberic_acid",
        product: "oneirite",
        productPhase: "dissolved",
        yield: 0.93,
        k: 0.00145 * oneiriteTempFactor * catalystFactor,
        dt,
      });

      const oneiriteOverheat = Math.max(0, this.temperature - 83);
      this._firstOrderReaction({
        id: "char_oneirite",
        reactant: "oneirite",
        product: "umbrol",
        yield: 0.82,
        k: clamp(0.0048 * (oneiriteOverheat / 8) ** 2, 0, 0.16),
        dt,
      });

      const veilineOverheat = Math.max(0, this.temperature - 88);
      this._firstOrderReaction({
        id: "char_veiline",
        reactant: "veiline",
        product: "umbrol",
        yield: 0.76,
        k: clamp(0.0068 * (veilineOverheat / 7) ** 2, 0, 0.19),
        dt,
      });

      this._firstOrderReaction({
        id: "activate_vitae",
        reactant: "vitae_glycoside",
        product: "vitaene",
        yield: 0.91,
        k: 0.015 * temperatureWindow(this.temperature, 54, 73, 96, 0.42),
        dt,
      });

      const vitaeneOverheat = Math.max(0, this.temperature - 89);
      this._firstOrderReaction({
        id: "scorch_vitaene",
        reactant: "vitaene",
        product: "bitter_ash",
        yield: 0.8,
        k: clamp(0.0058 * (vitaeneOverheat / 8) ** 2, 0, 0.14),
        dt,
      });

      const mordrineTempFactor = temperatureWindow(this.temperature, 28, 54, 82, 0.35);
      this._binaryReaction({
        id: "bind_mordrine",
        reactantA: "mordrine",
        reactantB: "verdant_salt",
        product: "mordate",
        productPhase: "suspended",
        yield: 0.96,
        k: 0.0048 * mordrineTempFactor,
        dt,
      });
    }

    _firstOrderReaction({ id, reactant, product, yield: productYield, k, dt }) {
      const available = this.dissolved[reactant] || 0;
      if (available <= 0.000001 || k <= 0) {
        this._markReaction(id, 0);
        return;
      }
      const consumed = Math.min(available, available * (1 - Math.exp(-k * dt)));
      removeFromMap(this.dissolved, reactant, consumed);
      addToMap(this.dissolved, product, consumed * productYield);
      this._markReaction(id, consumed / Math.max(dt, 0.000001));
    }

    _binaryReaction({ id, reactantA, reactantB, product, productPhase, yield: productYield, k, dt }) {
      const amountA = this.dissolved[reactantA] || 0;
      const amountB = this.dissolved[reactantB] || 0;
      if (amountA <= 0.000001 || amountB <= 0.000001 || k <= 0) {
        this._markReaction(id, 0);
        return;
      }
      const rawRate = k * amountA * amountB;
      const consumed = Math.min(amountA, amountB, rawRate * dt);
      removeFromMap(this.dissolved, reactantA, consumed);
      removeFromMap(this.dissolved, reactantB, consumed);
      addToMap(productPhase === "suspended" ? this.suspended : this.dissolved, product, consumed * productYield);
      this._markReaction(id, consumed / Math.max(dt, 0.000001));
    }

    _markReaction(id, rate) {
      const previous = this.reactionRates[id] || 0;
      this.reactionRates[id] = Math.max(previous, rate);
      const threshold = 0.0015;
      const state = this.reactionState[id] || { active: false, lastActiveAt: -999 };
      if (rate > threshold) {
        state.lastActiveAt = this.time;
        if (!state.active) {
          state.active = true;
          this._log(REACTION_INFO[id].message, "reaction");
        }
      }
      this.reactionState[id] = state;
    }

    _settleReactionStates() {
      Object.values(this.reactionState).forEach((state) => {
        if (state.active && this.time - state.lastActiveAt > 1.2) state.active = false;
      });
    }

    _log(message, type = "info") {
      this.logEntries.push({
        time: this.time,
        type,
        message,
      });
      if (this.logEntries.length > this.options.maxLogEntries) this.logEntries.shift();
    }

    _updateColorLog() {
      const family = this.getVisual().family;
      if (family !== this._lastColorFamily && this.time - this._lastColorLogTime > 5) {
        if (family !== "clear") this._log(`The potion's visible hue has shifted toward ${family}.`, "observation");
        this._lastColorFamily = family;
        this._lastColorLogTime = this.time;
      }
    }

    getSolidAmounts() {
      const totals = makeEmptyMap();
      this.solids.forEach((solid) => {
        Object.entries(solid.remaining).forEach(([id, amount]) => addToMap(totals, id, amount));
      });
      return totals;
    }

    getEffectScores() {
      const totals = Object.fromEntries(Object.keys(EFFECT_LABELS).map((id) => [id, 0]));
      const apply = (map) => {
        Object.entries(map).forEach(([compoundId, amount]) => {
          const effects = COMPOUNDS[compoundId]?.effects || {};
          Object.entries(effects).forEach(([effectId, strength]) => {
            totals[effectId] += amount * strength;
          });
        });
      };
      apply(this.dissolved);
      apply(this.suspended);
      Object.keys(totals).forEach((key) => {
        totals[key] = round(totals[key], 2);
      });
      return totals;
    }

    getPH() {
      let contribution = 0;
      Object.entries(this.dissolved).forEach(([compoundId, amount]) => {
        contribution += (COMPOUNDS[compoundId].acidity || 0) * amount;
      });
      return round(clamp(7 + contribution * 0.17, 1.5, 12.5), 2);
    }

    getVisual() {
      const base = this.solvent === "spirit" ? hexToRgb("#f1e5c7") : hexToRgb("#deedf3");
      let totalWeight = 2.2;
      let r = base.r * totalWeight;
      let g = base.g * totalWeight;
      let b = base.b * totalWeight;
      let opacityContribution = 0;

      const apply = (map, phaseMultiplier) => {
        Object.entries(map).forEach(([compoundId, amount]) => {
          if (amount <= 0.000001) return;
          const compound = COMPOUNDS[compoundId];
          const weight = amount * compound.colorStrength * phaseMultiplier;
          if (weight > 0) {
            const rgb = hexToRgb(compound.color);
            r += rgb.r * weight;
            g += rgb.g * weight;
            b += rgb.b * weight;
            totalWeight += weight;
          }
          opacityContribution += amount * compound.opacity * phaseMultiplier;
        });
      };

      apply(this.dissolved, 1);
      apply(this.suspended, 1.25);

      const rgb = {
        r: r / totalWeight,
        g: g / totalWeight,
        b: b / totalWeight,
      };
      const hex = rgbToHex(rgb);
      const suspendedMass = Object.values(this.suspended).reduce((sum, value) => sum + value, 0);
      const solidMass = Object.values(this.getSolidAmounts()).reduce((sum, value) => sum + value, 0);
      const clarity = clamp(100 - suspendedMass * 8 - solidMass * 1.3 - opacityContribution * 2.6, 4, 100);
      const family = this._classifyColor(rgb);
      return {
        rgb: { r: round(rgb.r, 0), g: round(rgb.g, 0), b: round(rgb.b, 0) },
        hex,
        family,
        clarity: round(clarity, 0),
        opacity: round(clamp(0.58 + (100 - clarity) / 180, 0.58, 0.96), 2),
        suspendedMass: round(suspendedMass, 2),
        solidMass: round(solidMass, 2),
      };
    }

    _classifyColor(rgb) {
      const { r, g, b } = rgb;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max - min < 13 && max > 190) return "clear";
      if (r > 1.22 * b && g > 0.72 * r) return "amber";
      if (r > 1.2 * g && r > 1.15 * b) return "red";
      if (b > 1.12 * g && r > 0.63 * b) return "violet";
      if (b > 1.18 * r) return "blue";
      if (g > 1.12 * r && g > 1.06 * b) return "green";
      if (r > b && g > b) return "yellow";
      if (r > g && b > g) return "purple";
      return "muddy";
    }

    getProfile() {
      const effects = this.getEffectScores();
      const risk = effects.toxicity + effects.confusion + effects.nausea;
      const beneficial = {
        healing: effects.healing,
        lucidity: effects.lucidity,
        dream: effects.dream,
        sedation: effects.sedation,
        stimulation: effects.stimulation,
      };
      const [dominant, value] = Object.entries(beneficial).sort((a, b) => b[1] - a[1])[0];

      let name = "Weak extract";
      if (effects.sedation > 3 && effects.stimulation > 3) name = "Contradictory tonic";
      else if (effects.sedation > 3 && effects.dream > 2.5) name = "Dreaming sedative";
      else if (effects.lucidity > 2.5) name = "Lucid-dream tincture";
      else if (dominant === "healing" && value > 1) name = "Restorative draught";
      else if (dominant === "sedation" && value > 1) name = "Sleep tincture";
      else if (dominant === "stimulation" && value > 1) name = "Stimulant tonic";
      else if (dominant === "dream" && value > 1) name = "Vision brew";

      if (risk > Math.max(2.5, value * 0.68)) name = `Hazardous ${name.toLowerCase()}`;
      else if (risk > 1.5) name = `Rough ${name.toLowerCase()}`;

      return {
        name,
        risk: round(risk, 2),
        dominantEffect: dominant,
        dominantValue: round(value, 2),
      };
    }

    getActiveReactions() {
      return Object.entries(this.reactionRates)
        .filter(([, rate]) => rate > 0.0005)
        .map(([id, rate]) => ({
          id,
          ...REACTION_INFO[id],
          rate: round(rate, 3),
        }))
        .sort((a, b) => b.rate - a.rate);
    }

    getCompoundRows() {
      const solid = this.getSolidAmounts();
      return Object.keys(COMPOUNDS)
        .map((id) => ({
          id,
          ...COMPOUNDS[id],
          dissolved: round(this.dissolved[id] || 0, 3),
          suspended: round(this.suspended[id] || 0, 3),
          solid: round(solid[id] || 0, 3),
          total: round((this.dissolved[id] || 0) + (this.suspended[id] || 0) + (solid[id] || 0), 3),
          qualitative: amountLabel((this.dissolved[id] || 0) + (this.suspended[id] || 0)),
        }))
        .filter((row) => row.total > 0.001)
        .sort((a, b) => b.total - a.total);
    }

    getSnapshot() {
      const visual = this.getVisual();
      return {
        time: round(this.time, 2),
        temperature: round(this.temperature, 1),
        targetTemperature: round(this.targetTemperature, 1),
        solvent: this.solvent,
        stirring: this.stirring,
        iceBathRemaining: round(this.iceBathRemaining, 1),
        pH: this.getPH(),
        visual,
        effects: this.getEffectScores(),
        profile: this.getProfile(),
        compounds: this.getCompoundRows(),
        activeReactions: this.getActiveReactions(),
        logEntries: this.logEntries.map((entry) => ({ ...entry, time: round(entry.time, 1) })),
        solids: this.solids.map((solid) => ({
          ingredientId: solid.ingredientId,
          ingredientName: INGREDIENTS[solid.ingredientId].name,
          crushed: solid.crushed,
          remaining: round(Object.values(solid.remaining).reduce((sum, value) => sum + value, 0), 2),
        })),
        filtered: round(this.totalFiltered, 2),
        version: this.version,
      };
    }
  }

  return {
    AlchemySimulation,
    COMPOUNDS,
    INGREDIENTS,
    REACTION_INFO,
    EFFECT_LABELS,
    helpers: { clamp, round, temperatureWindow, amountLabel },
  };
});
