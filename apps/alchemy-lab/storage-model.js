(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyStorageModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EPS = 1e-9;
  const STORAGE_SCHEMA_VERSION = "0.1.0";
  const CONTAINER_STATES = Object.freeze(["clean", "filled"]);
  const DEFAULT_CONTAINER_TYPES = Object.freeze({
    test_vial_5ml: Object.freeze({
      id: "test_vial_5ml",
      name: "5 mL Test Vial",
      capacityMl: 5,
      slotClass: "vial",
      closureRetention: 0.86,
      lightProtection: 0.05,
    }),
    storage_bottle_50ml: Object.freeze({
      id: "storage_bottle_50ml",
      name: "50 mL Storage Bottle",
      capacityMl: 50,
      slotClass: "bottle",
      closureRetention: 0.94,
      lightProtection: 0.12,
    }),
    storage_flask_150ml: Object.freeze({
      id: "storage_flask_150ml",
      name: "150 mL Storage Flask",
      capacityMl: 150,
      slotClass: "flask",
      closureRetention: 0.9,
      lightProtection: 0.08,
    }),
  });
  const DEFAULT_STORAGE_LOCATIONS = Object.freeze({
    workbench: Object.freeze({ id: "workbench", name: "Workbench", slots: Object.freeze({ vial: 4, bottle: 2, flask: 1 }), environment: Object.freeze({ targetTemperatureC: 21, lightExposure: 0.8, evaporationMultiplier: 1.15, oxidationMultiplier: 1, reactionRateMultiplier: 1 }) }),
    open_shelf: Object.freeze({ id: "open_shelf", name: "Open Shelf", slots: Object.freeze({ vial: 6, bottle: 4, flask: 2 }), environment: Object.freeze({ targetTemperatureC: 21, lightExposure: 0.9, evaporationMultiplier: 1, oxidationMultiplier: 0.9, reactionRateMultiplier: 1 }) }),
    dark_cabinet: Object.freeze({ id: "dark_cabinet", name: "Dark Cabinet", slots: Object.freeze({ vial: 4, bottle: 3, flask: 1 }), environment: Object.freeze({ targetTemperatureC: 18, lightExposure: 0.08, evaporationMultiplier: 0.62, oxidationMultiplier: 0.5, reactionRateMultiplier: 0.82 }) }),
    cold_box: Object.freeze({ id: "cold_box", name: "Cold Box", slots: Object.freeze({ vial: 4, bottle: 2, flask: 0 }), environment: Object.freeze({ targetTemperatureC: 6, lightExposure: 0.03, evaporationMultiplier: 0.2, oxidationMultiplier: 0.22, reactionRateMultiplier: 0.3 }) }),
  });

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function requireId(value, label) {
    const id = String(value || "");
    if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error(`${label} must be a lowercase snake-case ID.`);
    return id;
  }

  function finiteNonnegative(value, label) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 0) throw new Error(`${label} must be finite and nonnegative.`);
    return numeric;
  }

  function normalizeDefinitions(definitions, label) {
    if (!definitions || typeof definitions !== "object" || Array.isArray(definitions)) {
      throw new Error(`${label} definitions must be an object keyed by ID.`);
    }
    return clone(definitions);
  }

  function mixtureLiquidVolumeMl(mixtureState) {
    if (!mixtureState || typeof mixtureState !== "object") throw new Error("A vessel mixture state is required.");
    const solvents = mixtureState.solvents || {};
    return ["water", "ethanol", "carrier_oil"].reduce(
      (total, componentId) => total + finiteNonnegative(solvents[componentId] ?? 0, `Solvent ${componentId}`),
      0,
    );
  }

  function validateMixtureState(mixtureState) {
    mixtureLiquidVolumeMl(mixtureState);
    for (const [compoundId, state] of Object.entries(mixtureState.compounds || {})) {
      requireId(compoundId, "Mixture compound ID");
      for (const stateKey of ["polar", "oil", "solidSuspended", "solidSettled", "vapor", "filterCake"]) {
        finiteNonnegative(state[stateKey] ?? 0, `Compound ${compoundId}.${stateKey}`);
      }
    }
    for (const collectionName of ["ingredientSources", "ingredientFilterCake"]) {
      const sources = mixtureState[collectionName] || [];
      if (!Array.isArray(sources)) throw new Error(`${collectionName} must be an array.`);
      for (const source of sources) {
        requireId(source.sourceId, "Ingredient source ID");
        finiteNonnegative(source.originalMassG, `Ingredient source ${source.sourceId} original mass`);
        finiteNonnegative(source.remainingMassG, `Ingredient source ${source.sourceId} remaining mass`);
        for (const [compoundId, amount] of Object.entries(source.reservoirCompounds || {})) {
          finiteNonnegative(amount, `Ingredient source ${source.sourceId}.${compoundId}`);
        }
        for (const [componentId, amount] of Object.entries(source.retainedSolventsMl || {})) {
          finiteNonnegative(amount, `Ingredient source ${source.sourceId}.${componentId}`);
        }
      }
    }
    if (mixtureState.temperatureC != null && !Number.isFinite(Number(mixtureState.temperatureC))) {
      throw new Error("Mixture temperature must be finite.");
    }
    return true;
  }

  function createCleanContainer(containerId, containerTypeId) {
    return {
      containerId: requireId(containerId, "Container ID"),
      containerTypeId: requireId(containerTypeId, "Container type ID"),
      state: "clean",
      locationId: null,
      slotClass: null,
      slotIndex: null,
    };
  }

  function validateContainer(container, containerTypes = DEFAULT_CONTAINER_TYPES) {
    if (!container || typeof container !== "object") throw new Error("Container must be an object.");
    requireId(container.containerId, "Container ID");
    const typeId = requireId(container.containerTypeId, "Container type ID");
    const type = containerTypes[typeId];
    if (!type) throw new Error(`Unknown container type: ${typeId}`);
    if (!CONTAINER_STATES.includes(container.state)) throw new Error(`Unsupported container state: ${container.state}`);
    if (container.state === "clean" && Object.prototype.hasOwnProperty.call(container, "mixtureState")) {
      throw new Error("Clean containers cannot contain mixture state.");
    }
    if (container.state === "filled") {
      if (!container.mixtureState) throw new Error("Filled containers require mixture state.");
      validateMixtureState(container.mixtureState);
      const volume = mixtureLiquidVolumeMl(container.mixtureState);
      if (volume > finiteNonnegative(type.capacityMl, `Capacity for ${typeId}`) + EPS) {
        throw new Error(`Container ${container.containerId} exceeds its ${type.capacityMl} mL capacity.`);
      }
    }
    return true;
  }

  function createStorageState(options = {}) {
    const containerTypes = normalizeDefinitions(options.containerTypes || DEFAULT_CONTAINER_TYPES, "Container type");
    const locationDefinitions = normalizeDefinitions(options.locationDefinitions || DEFAULT_STORAGE_LOCATIONS, "Storage location");
    const locations = {};
    for (const [locationId, definition] of Object.entries(locationDefinitions).sort(([left], [right]) => left.localeCompare(right))) {
      if (definition.id !== locationId) throw new Error(`Storage location key does not match ID: ${locationId}`);
      const slots = {};
      for (const [slotClass, rawCount] of Object.entries(definition.slots || {}).sort(([left], [right]) => left.localeCompare(right))) {
        const count = finiteNonnegative(rawCount, `Slot count ${locationId}.${slotClass}`);
        if (!Number.isInteger(count)) throw new Error(`Slot count ${locationId}.${slotClass} must be an integer.`);
        slots[slotClass] = Array(count).fill(null);
      }
      locations[locationId] = { id: locationId, slots };
    }
    return {
      storageVersion: STORAGE_SCHEMA_VERSION,
      containerTypes,
      locationDefinitions,
      containers: {},
      locations,
      lossRecords: [],
      provenanceEvents: [],
    };
  }

  function registerContainer(storage, container) {
    const next = clone(storage);
    validateStorageState(next);
    validateContainer(container, next.containerTypes);
    if (next.containers[container.containerId]) throw new Error(`Container ID already exists: ${container.containerId}`);
    next.containers[container.containerId] = clone(container);
    validateStorageState(next);
    return next;
  }

  function moveContainer(storage, containerId, locationId, options = {}) {
    const next = clone(storage);
    validateStorageState(next);
    const container = next.containers[containerId];
    if (!container) throw new Error(`Unknown container: ${containerId}`);
    const location = next.locations[locationId];
    if (!location) throw new Error(`Unknown storage location: ${locationId}`);
    const type = next.containerTypes[container.containerTypeId];
    const requestedClass = options.slotClass || type.slotClass;
    if (requestedClass !== type.slotClass) {
      throw new Error(`Container ${containerId} requires a ${type.slotClass} slot, not ${requestedClass}.`);
    }
    const slots = location.slots[requestedClass];
    if (!slots) throw new Error(`Location ${locationId} has no ${requestedClass} slots.`);
    let slotIndex = options.slotIndex;
    if (slotIndex == null) slotIndex = slots.findIndex((occupant) => occupant == null);
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= slots.length) {
      throw new Error(`No valid ${requestedClass} slot is available at ${locationId}.`);
    }
    const occupant = slots[slotIndex];
    if (occupant != null && occupant !== containerId) throw new Error(`Storage slot ${locationId}.${requestedClass}[${slotIndex}] is occupied.`);

    if (container.locationId != null) {
      const previousSlots = next.locations[container.locationId]?.slots?.[container.slotClass];
      if (!previousSlots || previousSlots[container.slotIndex] !== containerId) {
        throw new Error(`Container ${containerId} has an inconsistent prior storage slot.`);
      }
      previousSlots[container.slotIndex] = null;
    }
    slots[slotIndex] = containerId;
    container.locationId = locationId;
    container.slotClass = requestedClass;
    container.slotIndex = slotIndex;
    validateStorageState(next);
    return next;
  }

  function fillContainer(container, mixtureState, containerTypes = DEFAULT_CONTAINER_TYPES, metadata = {}) {
    validateContainer(container, containerTypes);
    if (container.state !== "clean") throw new Error(`Container ${container.containerId} is already filled.`);
    const next = clone(container);
    next.state = "filled";
    next.mixtureState = clone(mixtureState);
    next.label = {
      name: String(metadata.name || ""),
      tags: [...(metadata.tags || [])].map(String),
      warning: String(metadata.warning || ""),
      notes: String(metadata.notes || ""),
    };
    if (metadata.filledAt != null) next.filledAt = String(metadata.filledAt);
    if (metadata.provenanceId != null) next.provenanceId = requireId(metadata.provenanceId, "Provenance ID");
    validateContainer(next, containerTypes);
    return next;
  }

  function cleanContainer(container) {
    const clean = createCleanContainer(container.containerId, container.containerTypeId);
    clean.locationId = container.locationId ?? null;
    clean.slotClass = container.slotClass ?? null;
    clean.slotIndex = container.slotIndex ?? null;
    return clean;
  }

  function emptyContainer(container, options = {}) {
    validateContainer(container, options.containerTypes || DEFAULT_CONTAINER_TYPES);
    if (container.state !== "filled") throw new Error(`Container ${container.containerId} is already clean.`);
    const mode = options.mode || "transfer";
    if (!["transfer", "discard"].includes(mode)) throw new Error(`Unsupported empty mode: ${mode}`);
    const contents = clone(container.mixtureState);
    const result = { container: cleanContainer(container), contents, lossRecord: null };
    if (mode === "discard") {
      result.lossRecord = {
        id: requireId(options.lossRecordId, "Discard loss record ID"),
        type: "discard_loss",
        process: "discard",
        sourceContainerId: container.containerId,
        discardedAt: String(options.discardedAt || ""),
        mixtureState: contents,
      };
      result.contents = null;
    }
    return result;
  }

  function replaceContainer(storage, container) {
    const next = clone(storage);
    if (!next.containers[container.containerId]) throw new Error(`Unknown container: ${container.containerId}`);
    validateContainer(container, next.containerTypes);
    next.containers[container.containerId] = clone(container);
    validateStorageState(next);
    return next;
  }

  function fillStoredContainer(storage, containerId, mixtureState, metadata = {}) {
    const container = storage.containers[containerId];
    if (!container) throw new Error(`Unknown container: ${containerId}`);
    return replaceContainer(storage, fillContainer(container, mixtureState, storage.containerTypes, metadata));
  }

  function transferFilledContainer(storage, sourceContainerId, destinationContainerId, metadata = {}) {
    const source = storage.containers[sourceContainerId];
    const destination = storage.containers[destinationContainerId];
    if (!source || !destination) throw new Error("Full transfer requires known source and destination containers.");
    validateContainer(source, storage.containerTypes);
    validateContainer(destination, storage.containerTypes);
    if (source.state !== "filled") throw new Error(`Source container ${sourceContainerId} is clean.`);
    if (destination.state !== "clean") throw new Error(`Destination container ${destinationContainerId} is filled.`);
    const inheritedMetadata = {
      ...(source.label || {}),
      filledAt: source.filledAt,
      provenanceId: source.provenanceId,
    };
    const destinationMetadata = {
      ...inheritedMetadata,
      ...metadata,
      tags: metadata.tags ?? inheritedMetadata.tags,
    };
    const filledDestination = fillContainer(destination, source.mixtureState, storage.containerTypes, destinationMetadata);
    let next = replaceContainer(storage, cleanContainer(source));
    next = replaceContainer(next, filledDestination);
    return next;
  }

  function discardStoredContents(storage, containerId, options) {
    const container = storage.containers[containerId];
    if (!container) throw new Error(`Unknown container: ${containerId}`);
    const result = emptyContainer(container, { ...options, mode: "discard", containerTypes: storage.containerTypes });
    const next = replaceContainer(storage, result.container);
    if (next.lossRecords.some((record) => record.id === result.lossRecord.id)) {
      throw new Error(`Loss record ID already exists: ${result.lossRecord.id}`);
    }
    next.lossRecords.push(result.lossRecord);
    next.lossRecords.sort((left, right) => left.id.localeCompare(right.id));
    validateStorageState(next);
    return next;
  }

  function emptyMixtureLike(source, destinationContainerId) {
    const mixture = clone(source);
    mixture.id = destinationContainerId;
    mixture.name = destinationContainerId;
    mixture.solvents = { water: 0, ethanol: 0, carrier_oil: 0 };
    mixture.compounds = Object.fromEntries(Object.keys(source.compounds || {}).map((compoundId) => [compoundId, {
      polar: 0,
      oil: 0,
      solidSuspended: 0,
      solidSettled: 0,
      vapor: 0,
      filterCake: 0,
    }]));
    mixture.ingredientSources = [];
    mixture.ingredientFilterCake = [];
    mixture.seeded = {};
    mixture.nucleated = {};
    mixture.saturation = {};
    mixture.reactionStatus = {};
    mixture.reactionProgress = {};
    mixture.reactionObserved = {};
    mixture.activeReactionIds = [];
    mixture.appearance = {};
    mixture.effects = {};
    mixture.history = [];
    mixture.historyAccumulator = 0;
    return mixture;
  }

  function transferPartialContents(storage, sourceContainerId, destinationContainerId, volumeMl, options = {}) {
    const next = clone(storage);
    validateStorageState(next);
    const source = next.containers[sourceContainerId];
    const destination = next.containers[destinationContainerId];
    if (!source || !destination) throw new Error("Partial transfer requires known source and destination containers.");
    if (source.state !== "filled") throw new Error(`Source container ${sourceContainerId} is clean.`);
    if (destination.state !== "clean") throw new Error(`Destination container ${destinationContainerId} is filled.`);
    const sourceVolume = mixtureLiquidVolumeMl(source.mixtureState);
    const requestedVolume = finiteNonnegative(volumeMl, "Partial transfer volume");
    if (requestedVolume <= EPS || requestedVolume >= sourceVolume - EPS) {
      throw new Error("Partial transfer volume must be positive and leave liquid in the source container.");
    }
    const destinationType = next.containerTypes[destination.containerTypeId];
    if (requestedVolume > destinationType.capacityMl + EPS) {
      throw new Error(`Partial transfer exceeds destination capacity of ${destinationType.capacityMl} mL.`);
    }
    const sampleMode = options.sampleMode || "clear";
    if (!["clear", "mixed"].includes(sampleMode)) throw new Error(`Unsupported sampling mode: ${sampleMode}`);
    if (sampleMode === "mixed" && options.agitated !== true) {
      throw new Error("Mixed sampling requires an explicit agitation action.");
    }
    const fraction = requestedVolume / sourceVolume;
    const movedMixture = emptyMixtureLike(source.mixtureState, destinationContainerId);
    for (const componentId of ["water", "ethanol", "carrier_oil"]) {
      const moved = source.mixtureState.solvents[componentId] * fraction;
      source.mixtureState.solvents[componentId] -= moved;
      movedMixture.solvents[componentId] = moved;
    }
    for (const [compoundId, state] of Object.entries(source.mixtureState.compounds || {})) {
      const movedState = movedMixture.compounds[compoundId];
      for (const phase of ["polar", "oil"]) {
        const moved = state[phase] * fraction;
        state[phase] -= moved;
        movedState[phase] = moved;
      }
      if (sampleMode === "mixed") {
        const mixedSolids = state.solidSuspended + state.solidSettled;
        const movedSolids = mixedSolids * fraction;
        state.solidSuspended = mixedSolids - movedSolids;
        state.solidSettled = 0;
        movedState.solidSuspended = movedSolids;
      }
    }
    movedMixture.emulsion = source.mixtureState.emulsion || 0;
    const destinationMetadata = {
      ...(source.label || {}),
      ...options.label,
      tags: options.label?.tags ?? source.label?.tags,
      filledAt: options.transferredAt,
      provenanceId: options.provenanceId,
    };
    const filledDestination = fillContainer(destination, movedMixture, next.containerTypes, destinationMetadata);
    next.containers[destinationContainerId] = filledDestination;
    const transferRecord = {
      id: requireId(options.transferRecordId, "Transfer record ID"),
      type: "partial_transfer",
      sourceContainerId,
      destinationContainerId,
      transferredAt: String(options.transferredAt || ""),
      volumeMl: requestedVolume,
      liquidFraction: fraction,
      sampleMode,
      settledSolidsMoved: sampleMode === "mixed",
    };
    if (next.provenanceEvents.some((event) => event.id === transferRecord.id)) {
      throw new Error(`Provenance event ID already exists: ${transferRecord.id}`);
    }
    next.provenanceEvents.push(transferRecord);
    next.provenanceEvents.sort((left, right) => left.id.localeCompare(right.id));
    validateStorageState(next);
    return next;
  }

  function validateStorageState(storage) {
    if (!storage || typeof storage !== "object") throw new Error("Storage state must be an object.");
    if (storage.storageVersion !== STORAGE_SCHEMA_VERSION) {
      throw new Error(`Unsupported storage version: ${storage.storageVersion}`);
    }
    const containerTypes = normalizeDefinitions(storage.containerTypes, "Container type");
    if (!Array.isArray(storage.lossRecords)) throw new Error("Storage loss records must be an array.");
    if (!Array.isArray(storage.provenanceEvents)) throw new Error("Storage provenance events must be an array.");
    const seen = new Set();
    for (const [containerId, container] of Object.entries(storage.containers || {})) {
      if (containerId !== container.containerId) throw new Error(`Container map key does not match ID: ${containerId}`);
      validateContainer(container, containerTypes);
    }
    const locationDefinitions = normalizeDefinitions(storage.locationDefinitions, "Storage location");
    for (const [locationId, definition] of Object.entries(locationDefinitions)) {
      const location = storage.locations?.[locationId];
      if (!location) throw new Error(`Missing storage location state: ${locationId}`);
      if (!Number.isFinite(Number(definition.environment?.targetTemperatureC))) {
        throw new Error(`Storage environment ${locationId} requires a finite target temperature.`);
      }
      for (const key of ["lightExposure", "evaporationMultiplier", "oxidationMultiplier", "reactionRateMultiplier"]) {
        finiteNonnegative(definition.environment?.[key], `Storage environment ${locationId}.${key}`);
      }
      for (const [slotClass, rawCount] of Object.entries(definition.slots || {})) {
        const count = finiteNonnegative(rawCount, `Slot count ${locationId}.${slotClass}`);
        if (!Array.isArray(location.slots?.[slotClass]) || location.slots[slotClass].length !== count) {
          throw new Error(`Storage slot count does not match definition: ${locationId}.${slotClass}`);
        }
      }
    }
    for (const [locationId, location] of Object.entries(storage.locations || {})) {
      if (!locationDefinitions[locationId]) throw new Error(`Unknown storage location state: ${locationId}`);
      if (locationId !== location.id) throw new Error(`Location map key does not match ID: ${locationId}`);
      for (const [slotClass, slots] of Object.entries(location.slots || {})) {
        if (!Array.isArray(slots)) throw new Error(`Storage slots must be arrays: ${locationId}.${slotClass}`);
        for (let index = 0; index < slots.length; index += 1) {
          const containerId = slots[index];
          if (containerId == null) continue;
          const container = storage.containers[containerId];
          if (!container) throw new Error(`Storage slot references unknown container: ${containerId}`);
          if (seen.has(containerId)) throw new Error(`Container occupies multiple slots: ${containerId}`);
          const type = containerTypes[container.containerTypeId];
          if (type.slotClass !== slotClass) throw new Error(`Container ${containerId} occupies the wrong slot class.`);
          if (container.locationId !== locationId || container.slotClass !== slotClass || container.slotIndex !== index) {
            throw new Error(`Container ${containerId} location metadata is inconsistent.`);
          }
          seen.add(containerId);
        }
      }
    }
    for (const container of Object.values(storage.containers || {})) {
      if (container.locationId == null && (container.slotClass != null || container.slotIndex != null)) {
        throw new Error(`Unplaced container ${container.containerId} has partial slot metadata.`);
      }
      if (container.locationId != null && !seen.has(container.containerId)) {
        throw new Error(`Placed container ${container.containerId} is absent from its storage slot.`);
      }
    }
    const lossIds = new Set();
    for (const record of storage.lossRecords || []) {
      requireId(record.id, "Loss record ID");
      if (lossIds.has(record.id)) throw new Error(`Duplicate loss record ID: ${record.id}`);
      lossIds.add(record.id);
    }
    const eventIds = new Set();
    for (const event of storage.provenanceEvents || []) {
      requireId(event.id, "Provenance event ID");
      if (eventIds.has(event.id)) throw new Error(`Duplicate provenance event ID: ${event.id}`);
      eventIds.add(event.id);
    }
    return true;
  }

  return {
    STORAGE_SCHEMA_VERSION,
    CONTAINER_STATES,
    DEFAULT_CONTAINER_TYPES,
    DEFAULT_STORAGE_LOCATIONS,
    mixtureLiquidVolumeMl,
    validateMixtureState,
    createCleanContainer,
    createStorageState,
    validateContainer,
    validateStorageState,
    registerContainer,
    moveContainer,
    fillContainer,
    emptyContainer,
    replaceContainer,
    fillStoredContainer,
    transferFilledContainer,
    transferPartialContents,
    discardStoredContents,
  };
});
