(function (root, factory) {
  const storageApi = typeof module === "object" && module.exports
    ? require("./storage-model.js")
    : root.AlchemyStorageModel;
  const api = factory(storageApi);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemySaveModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (StorageModel) {
  "use strict";

  const SAVE_SCHEMA_VERSION = "0.1.0";
  const OFFLINE_STEP_POLICY_VERSION = "0.1.0";

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function requireId(value, label) {
    const id = String(value || "");
    if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error(`${label} must be a lowercase snake-case ID.`);
    return id;
  }

  function requireText(value, label) {
    const text = String(value || "");
    if (!text) throw new Error(`${label} is required.`);
    return text;
  }

  function requireTimestamp(value, label) {
    const timestamp = requireText(value, label);
    if (!Number.isFinite(Date.parse(timestamp))) throw new Error(`${label} must be an ISO-compatible timestamp.`);
    return timestamp;
  }

  function assertFiniteNumbers(value, path = "save") {
    if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`${path} contains a non-finite number.`);
    if (Array.isArray(value)) {
      value.forEach((item, index) => assertFiniteNumbers(item, `${path}[${index}]`));
    } else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) assertFiniteNumbers(item, `${path}.${key}`);
    }
  }

  function canonicalize(value) {
    if (Array.isArray(value)) return value.map(canonicalize);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, item]) => [key, canonicalize(item)]),
      );
    }
    return value;
  }

  function createSave(payload, metadata) {
    if (!payload || typeof payload !== "object") throw new Error("Save payload is required.");
    if (!metadata || typeof metadata !== "object") throw new Error("Save metadata is required.");
    if (!StorageModel) throw new Error("Storage model is required for save validation.");
    StorageModel.validateStorageState(payload.storage);
    const save = {
      saveVersion: SAVE_SCHEMA_VERSION,
      offlineStepPolicyVersion: OFFLINE_STEP_POLICY_VERSION,
      gameVersion: requireText(metadata.gameVersion, "Game version"),
      codexVersion: requireText(metadata.codexVersion, "Codex version"),
      codexHash: requireText(metadata.codexHash, "Codex hash"),
      saveId: requireId(metadata.saveId, "Save ID"),
      createdAt: requireTimestamp(metadata.createdAt, "Created timestamp"),
      savedAt: requireTimestamp(metadata.savedAt, "Saved timestamp"),
      lastSimulatedAt: requireTimestamp(metadata.lastSimulatedAt, "Last-simulated timestamp"),
      storage: clone(payload.storage),
      ingredientLots: clone(payload.ingredientLots || []),
      ingredientPortions: clone(payload.ingredientPortions || []),
      processingLosses: clone(payload.processingLosses || []),
      formulaRuns: clone(payload.formulaRuns || []),
      settings: clone(payload.settings || {}),
      migrationHistory: clone(payload.migrationHistory || []),
    };
    validateSave(save);
    return save;
  }

  function validateSave(save) {
    if (!save || typeof save !== "object" || Array.isArray(save)) throw new Error("Save root must be an object.");
    if (save.saveVersion !== SAVE_SCHEMA_VERSION) throw new Error(`Unsupported save version: ${save.saveVersion}`);
    if (save.offlineStepPolicyVersion !== OFFLINE_STEP_POLICY_VERSION) {
      throw new Error(`Unsupported offline-step policy: ${save.offlineStepPolicyVersion}`);
    }
    requireText(save.gameVersion, "Game version");
    requireText(save.codexVersion, "Codex version");
    requireText(save.codexHash, "Codex hash");
    requireId(save.saveId, "Save ID");
    const createdAt = requireTimestamp(save.createdAt, "Created timestamp");
    const savedAt = requireTimestamp(save.savedAt, "Saved timestamp");
    const lastSimulatedAt = requireTimestamp(save.lastSimulatedAt, "Last-simulated timestamp");
    if (Date.parse(createdAt) > Date.parse(savedAt)) throw new Error("Save timestamp cannot precede creation.");
    if (Date.parse(lastSimulatedAt) > Date.parse(savedAt)) throw new Error("Last-simulated timestamp cannot exceed save timestamp.");
    for (const field of ["ingredientLots", "ingredientPortions", "processingLosses", "formulaRuns", "migrationHistory"]) {
      if (!Array.isArray(save[field])) throw new Error(`${field} must be an array.`);
    }
    if (!save.settings || typeof save.settings !== "object" || Array.isArray(save.settings)) {
      throw new Error("Save settings must be an object.");
    }
    StorageModel.validateStorageState(save.storage);
    assertFiniteNumbers(save);
    return true;
  }

  function serializeSave(save) {
    validateSave(save);
    return `${JSON.stringify(canonicalize(save), null, 2)}\n`;
  }

  function deserializeSave(serialized) {
    let parsed;
    try {
      parsed = JSON.parse(String(serialized));
    } catch (error) {
      throw new Error(`Invalid save JSON: ${error.message}`);
    }
    validateSave(parsed);
    return clone(parsed);
  }

  return {
    SAVE_SCHEMA_VERSION,
    OFFLINE_STEP_POLICY_VERSION,
    createSave,
    validateSave,
    serializeSave,
    deserializeSave,
    canonicalize,
  };
});
