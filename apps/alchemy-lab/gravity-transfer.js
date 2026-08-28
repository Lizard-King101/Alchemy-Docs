(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyGravityTransfer = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EPS = 1e-9;
  const COMPOUND_STATES = Object.freeze([
    "polar", "oil", "solidSuspended", "solidSettled", "vapor", "filterCake",
  ]);

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function finiteNonnegative(value, label) {
    const numeric = Number(value ?? 0);
    if (!Number.isFinite(numeric) || numeric < 0) {
      throw new Error(`${label} must be finite and nonnegative.`);
    }
    return numeric;
  }

  function validateMatterState(state, label) {
    if (!state || typeof state !== "object") throw new Error(`${label} is required.`);
    for (const componentId of ["water", "ethanol", "carrier_oil"]) {
      finiteNonnegative(state.solvents?.[componentId], `${label}.solvents.${componentId}`);
    }
    for (const [compoundId, compound] of Object.entries(state.compounds || {})) {
      for (const phase of COMPOUND_STATES) {
        finiteNonnegative(compound?.[phase], `${label}.compounds.${compoundId}.${phase}`);
      }
    }
    if (state.temperatureC != null && !Number.isFinite(Number(state.temperatureC))) {
      throw new Error(`${label}.temperatureC must be finite.`);
    }
    finiteNonnegative(state.emulsion, `${label}.emulsion`);
  }

  function ensureCompound(state, compoundId) {
    state.compounds ||= {};
    state.compounds[compoundId] ||= {};
    for (const phase of COMPOUND_STATES) state.compounds[compoundId][phase] ??= 0;
    return state.compounds[compoundId];
  }

  function emptySlice() {
    return {
      solvents: { water: 0, ethanol: 0, carrier_oil: 0 },
      compounds: {},
      temperatureC: 0,
      emulsion: 0,
    };
  }

  function liquidVolumeMl(state) {
    return ["water", "ethanol", "carrier_oil"]
      .reduce((total, id) => total + Number(state.solvents?.[id] || 0), 0);
  }

  function phaseVolumesMl(state) {
    return {
      polar: Number(state.solvents?.water || 0) + Number(state.solvents?.ethanol || 0),
      oil: Number(state.solvents?.carrier_oil || 0),
    };
  }

  function cleanSmall(value) {
    return Math.abs(value) <= EPS ? 0 : value;
  }

  function addCompoundAmount(slice, compoundId, phase, amount) {
    if (amount <= EPS) return;
    ensureCompound(slice, compoundId)[phase] += amount;
  }

  /**
   * Deterministic gravity transfer. Returns cloned source/destination states;
   * the caller's objects are never mutated. Capacity is solvent-volume based.
   */
  function applyGravityTransfer(sourceState, destinationState, request = {}) {
    validateMatterState(sourceState, "Source state");
    if (destinationState != null) validateMatterState(destinationState, "Destination state");

    const sourceId = String(request.sourceId || sourceState.id || "source");
    const destinationId = destinationState == null
      ? null
      : String(request.destinationId || destinationState.id || "destination");
    if (destinationId != null && sourceId === destinationId) {
      throw new Error("Source and destination must be different vessels.");
    }

    const requestedPolar = finiteNonnegative(request.polarMl, "Requested polar volume");
    const requestedOil = finiteNonnegative(request.oilMl, "Requested oil volume");
    const destinationCapacity = destinationState == null
      ? 0
      : finiteNonnegative(request.destinationCapacityMl, "Destination capacity");
    const sourceVolumes = phaseVolumesMl(sourceState);
    const removedPolar = Math.min(requestedPolar, sourceVolumes.polar);
    const removedOil = Math.min(requestedOil, sourceVolumes.oil);
    const removedTotal = removedPolar + removedOil;

    const source = clone(sourceState);
    const destination = destinationState == null ? null : clone(destinationState);
    source.solvents = { water: 0, ethanol: 0, carrier_oil: 0, ...(source.solvents || {}) };
    if (destination != null) {
      destination.solvents = { water: 0, ethanol: 0, carrier_oil: 0, ...(destination.solvents || {}) };
    }
    const accepted = emptySlice();
    const spilled = emptySlice();
    accepted.temperatureC = Number(source.temperatureC || 0);
    accepted.emulsion = Number(source.emulsion || 0);
    spilled.temperatureC = accepted.temperatureC;
    spilled.emulsion = accepted.emulsion;

    const destinationBeforeMl = destination == null ? 0 : liquidVolumeMl(destination);
    if (destination != null && destinationBeforeMl > destinationCapacity + EPS) {
      throw new Error(`Destination contents exceed capacity of ${destinationCapacity} mL.`);
    }
    const availableCapacity = destination == null
      ? 0
      : Math.max(0, destinationCapacity - destinationBeforeMl);
    const acceptedScale = removedTotal <= EPS
      ? 0
      : Math.min(1, availableCapacity / removedTotal);

    function movePhase(phase, removedMl, componentIds) {
      if (removedMl <= EPS) return;
      const availableMl = sourceVolumes[phase];
      const sourceFraction = removedMl / availableMl;
      const acceptedFraction = sourceFraction * acceptedScale;
      const spillFraction = sourceFraction - acceptedFraction;

      for (const componentId of componentIds) {
        const original = Number(sourceState.solvents?.[componentId] || 0);
        const removed = original * sourceFraction;
        const acceptedAmount = original * acceptedFraction;
        const spillAmount = original * spillFraction;
        source.solvents[componentId] = cleanSmall(original - removed);
        accepted.solvents[componentId] += acceptedAmount;
        spilled.solvents[componentId] += spillAmount;
        if (destination != null) destination.solvents[componentId] += acceptedAmount;
      }

      for (const [compoundId, originalCompound] of Object.entries(sourceState.compounds || {})) {
        const originalAmount = Number(originalCompound?.[phase] || 0);
        const removedAmount = originalAmount * sourceFraction;
        const acceptedAmount = originalAmount * acceptedFraction;
        const spillAmount = originalAmount * spillFraction;
        ensureCompound(source, compoundId)[phase] = cleanSmall(originalAmount - removedAmount);
        addCompoundAmount(accepted, compoundId, phase, acceptedAmount);
        addCompoundAmount(spilled, compoundId, phase, spillAmount);
        if (destination != null) ensureCompound(destination, compoundId)[phase] += acceptedAmount;
      }
    }

    movePhase("polar", removedPolar, ["water", "ethanol"]);
    movePhase("oil", removedOil, ["carrier_oil"]);

    const sourceLiquidBefore = liquidVolumeMl(sourceState);
    const suspendedRemovalFraction = sourceLiquidBefore <= EPS ? 0 : removedTotal / sourceLiquidBefore;
    for (const [compoundId, originalCompound] of Object.entries(sourceState.compounds || {})) {
      const originalSuspended = Number(originalCompound?.solidSuspended || 0);
      const removedSuspended = originalSuspended * suspendedRemovalFraction;
      const acceptedSuspended = removedSuspended * acceptedScale;
      const spilledSuspended = removedSuspended - acceptedSuspended;
      ensureCompound(source, compoundId).solidSuspended = cleanSmall(originalSuspended - removedSuspended);
      addCompoundAmount(accepted, compoundId, "solidSuspended", acceptedSuspended);
      addCompoundAmount(spilled, compoundId, "solidSuspended", spilledSuspended);
      if (destination != null) ensureCompound(destination, compoundId).solidSuspended += acceptedSuspended;
    }

    const acceptedVolumeMl = liquidVolumeMl(accepted);
    const spilledVolumeMl = liquidVolumeMl(spilled);
    if (destination != null && acceptedVolumeMl > EPS) {
      const incomingTemperature = Number(sourceState.temperatureC || 0);
      const existingTemperature = Number(destinationState.temperatureC || 0);
      const existingEmulsion = Number(destinationState.emulsion || 0);
      const incomingEmulsion = Number(sourceState.emulsion || 0);
      const combinedVolume = destinationBeforeMl + acceptedVolumeMl;
      destination.temperatureC = destinationBeforeMl <= EPS
        ? incomingTemperature
        : (existingTemperature * destinationBeforeMl + incomingTemperature * acceptedVolumeMl) / combinedVolume;
      destination.emulsion = destinationBeforeMl <= EPS
        ? incomingEmulsion
        : (existingEmulsion * destinationBeforeMl + incomingEmulsion * acceptedVolumeMl) / combinedVolume;
    }

    return {
      source,
      destination,
      accepted,
      spilled,
      requested: { polarMl: requestedPolar, oilMl: requestedOil },
      removed: { polarMl: removedPolar, oilMl: removedOil },
      acceptedVolumeMl,
      spilledVolumeMl,
      destinationRemainingCapacityMl: destination == null
        ? 0
        : Math.max(0, destinationCapacity - liquidVolumeMl(destination)),
    };
  }

  return Object.freeze({
    EPS,
    COMPOUND_STATES,
    applyGravityTransfer,
    liquidVolumeMl,
    phaseVolumesMl,
  });
});
