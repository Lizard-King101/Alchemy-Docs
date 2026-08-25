(function (root, factory) {
  const simulationApi = typeof module === "object" && module.exports
    ? require("./simulation.js")
    : root.AlchemyLabV2;
  const storageApi = typeof module === "object" && module.exports
    ? require("./storage-model.js")
    : root.AlchemyStorageModel;
  const saveApi = typeof module === "object" && module.exports
    ? require("./save-model.js")
    : root.AlchemySaveModel;
  const api = factory(simulationApi, storageApi, saveApi);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyOfflineSimulation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (Simulation, StorageModel, SaveModel) {
  "use strict";

  const EPS = 1e-9;
  const DEFAULT_OFFLINE_CAP_SECONDS = 21600;

  function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  }

  function finiteNonnegative(value, label) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 0) throw new Error(`${label} must be finite and nonnegative.`);
    return numeric;
  }

  function visibleState(mixture) {
    const compounds = Object.values(mixture.compounds || {});
    const volumeMl = StorageModel.mixtureLiquidVolumeMl(mixture);
    const suspendedEu = compounds.reduce((total, state) => total + Number(state.solidSuspended || 0), 0);
    const settledEu = compounds.reduce((total, state) => total + Number(state.solidSettled || 0), 0);
    return {
      volumeMl,
      suspendedEu,
      settledEu,
      emulsion: Number(mixture.emulsion || 0),
      cloudiness: Number(mixture.appearance?.cloudiness || 0),
      polarColor: String(mixture.appearance?.polarColor || ""),
      oilColor: String(mixture.appearance?.oilColor || ""),
    };
  }

  function colorDistance(left, right) {
    if (!/^#[0-9a-f]{6}$/i.test(left) || !/^#[0-9a-f]{6}$/i.test(right)) return 0;
    const channels = (value) => [1, 3, 5].map((index) => Number.parseInt(value.slice(index, index + 2), 16));
    const a = channels(left);
    const b = channels(right);
    return Math.sqrt(a.reduce((total, value, index) => total + (value - b[index]) ** 2, 0));
  }

  function observableChanges(before, after) {
    const changes = [];
    const solidBefore = before.suspendedEu + before.settledEu;
    const solidAfter = after.suspendedEu + after.settledEu;
    if (solidAfter >= solidBefore + 0.08 && solidAfter >= 0.1) {
      changes.push({ type: "visible_solids_formed", text: "Visible solid material formed during storage." });
    }
    if (after.settledEu >= before.settledEu + 0.08) {
      changes.push({ type: "sediment_settled", text: "More sediment collected at the bottom." });
    }
    const volumeLoss = before.volumeMl - after.volumeMl;
    if (volumeLoss >= Math.max(0.5, before.volumeMl * 0.02)) {
      changes.push({ type: "volume_decreased", text: "The stored liquid volume decreased noticeably." });
    }
    if (before.emulsion - after.emulsion >= 0.1) {
      changes.push({ type: "emulsion_cleared", text: "The mixture separated into clearer layers." });
    }
    if (Math.abs(after.cloudiness - before.cloudiness) >= 0.1) {
      changes.push({
        type: after.cloudiness > before.cloudiness ? "cloudiness_increased" : "cloudiness_decreased",
        text: after.cloudiness > before.cloudiness ? "The mixture became visibly cloudier." : "The mixture became visibly clearer.",
      });
    }
    if (colorDistance(before.polarColor, after.polarColor) >= 24
      || colorDistance(before.oilColor, after.oilColor) >= 24) {
      changes.push({ type: "color_shifted", text: "The mixture's visible color shifted during storage." });
    }
    return changes;
  }

  function passiveEnvironment(storage, container, data) {
    if (container.locationId == null) throw new Error(`Filled container ${container.containerId} must occupy a storage location.`);
    const location = storage.locationDefinitions[container.locationId];
    if (!location?.environment) throw new Error(`Storage location ${container.locationId} has no environment definition.`);
    const type = storage.containerTypes[container.containerTypeId];
    if (!type) throw new Error(`Unknown container type: ${container.containerTypeId}`);
    const coveredReturn = Number(data.tuning?.evaporation?.apparatus_return_fraction?.covered ?? 0.78);
    const coveredEscape = Math.max(0.01, 1 - coveredReturn);
    const closureEscape = Math.max(0, 1 - finiteNonnegative(type.closureRetention, "Closure retention"));
    return {
      targetTemperatureC: Number(location.environment.targetTemperatureC),
      storageLocationId: location.id,
      lightExposure: finiteNonnegative(location.environment.lightExposure, "Light exposure"),
      evaporationMultiplier: finiteNonnegative(location.environment.evaporationMultiplier, "Evaporation multiplier")
        * closureEscape / coveredEscape,
      oxidationMultiplier: finiteNonnegative(location.environment.oxidationMultiplier, "Oxidation multiplier"),
      reactionRateMultiplier: finiteNonnegative(location.environment.reactionRateMultiplier, "Reaction-rate multiplier"),
    };
  }

  function advanceMixtureState(mixtureState, data, environment, elapsedSeconds) {
    const seconds = finiteNonnegative(elapsedSeconds, "Elapsed seconds");
    StorageModel.validateMixtureState(mixtureState);
    const originalIdentity = {
      id: mixtureState.id,
      name: mixtureState.name,
      distillTarget: mixtureState.distillTarget,
    };
    const engine = new Simulation.AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.loadVesselState("main", mixtureState);
    const vessel = engine.vessels.main;
    vessel.apparatus = "covered";
    vessel.mixing = "none";
    vessel.targetTemperatureC = environment.targetTemperatureC;
    engine.setEnvironmentModifiers("main", environment);
    engine.simTimeS = Math.max(0, ...vessel.history.map((entry) => Number(entry.timeS || 0)));
    engine.rebaseLedger();
    engine.advance(seconds);
    const advanced = clone(engine.vessels.main);
    advanced.id = originalIdentity.id;
    advanced.name = originalIdentity.name;
    advanced.distillTarget = originalIdentity.distillTarget;
    StorageModel.validateMixtureState(advanced);
    if (!engine.audit().healthy) throw new Error("Offline chemistry stepping failed its matter audit.");
    return advanced;
  }

  function advanceSave(save, data, targetTimestamp, options = {}) {
    SaveModel.validateSave(save);
    const target = String(targetTimestamp || "");
    const targetMs = Date.parse(target);
    if (!Number.isFinite(targetMs)) throw new Error("Offline target timestamp must be ISO-compatible.");
    const previousMs = Date.parse(save.lastSimulatedAt);
    const requestedSeconds = Math.max(0, (targetMs - previousMs) / 1000);
    const capSeconds = finiteNonnegative(options.maxElapsedSeconds ?? DEFAULT_OFFLINE_CAP_SECONDS, "Offline elapsed cap");
    const appliedSeconds = Math.min(requestedSeconds, capSeconds);
    const next = clone(save);
    next.storage.provenanceEvents ||= [];
    const summary = {
      fromTimestamp: save.lastSimulatedAt,
      targetTimestamp: target,
      requestedSeconds,
      appliedSeconds,
      capped: appliedSeconds + EPS < requestedSeconds,
      advancedContainerCount: 0,
      changedContainers: [],
    };
    if (requestedSeconds <= EPS) return { save: next, summary };

    for (const containerId of Object.keys(next.storage.containers).sort()) {
      const container = next.storage.containers[containerId];
      if (container.state !== "filled") continue;
      const before = visibleState(container.mixtureState);
      const environment = passiveEnvironment(next.storage, container, data);
      container.mixtureState = advanceMixtureState(container.mixtureState, data, environment, appliedSeconds);
      container.lastSimulatedAt = target;
      const changes = observableChanges(before, visibleState(container.mixtureState));
      if (changes.length > 0) {
        summary.changedContainers.push({
          containerId,
          label: container.label?.name || "Stored preparation",
          changes,
        });
      }
      const epochSeconds = Math.floor(targetMs / 1000);
      next.storage.provenanceEvents.push({
        id: `offline_${containerId}_${epochSeconds}`,
        type: "offline_advance",
        containerId,
        fromTimestamp: save.lastSimulatedAt,
        toTimestamp: target,
        appliedSeconds,
        storageLocationId: container.locationId,
        observableChangeTypes: changes.map((change) => change.type),
      });
      summary.advancedContainerCount += 1;
    }
    next.storage.provenanceEvents.sort((left, right) => left.id.localeCompare(right.id));
    next.lastSimulatedAt = target;
    next.savedAt = target;
    SaveModel.validateSave(next);
    return { save: next, summary };
  }

  return {
    DEFAULT_OFFLINE_CAP_SECONDS,
    visibleState,
    observableChanges,
    passiveEnvironment,
    advanceMixtureState,
    advanceSave,
  };
});
