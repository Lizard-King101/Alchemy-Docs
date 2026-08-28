"use strict";
const assert = require("node:assert/strict");
const data = require("../chemistry-data.js");
const { AlchemyEngine } = require("../simulation.js");
const {
  createLotPortion,
  dividePortion,
  dryPortion,
  crushPortion,
  portionCompoundTotal,
} = require("../ingredient-model.js");
const moonflowerLot = require("../codex-snapshot/fixtures/moonflower_wet_common_seed_482913.json");
const moonflower = data.ingredients.find((ingredient) => ingredient.id === "moonflower");
const Storage = require("../storage-model.js");
const Save = require("../save-model.js");
const Offline = require("../offline-simulation.js");
const LotGenerator = require("../lot-generator.js");
const GravityTransfer = require("../gravity-transfer.js");
const gravityTransferCases = require("./fixtures/gravity_transfer_cases.json");

function assertNear(actual, expected, label, epsilon = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${label}: expected ${expected}, got ${actual}`);
}

function advance(engine, seconds, step = 0.5) {
  for (let time = 0; time < seconds; time += step) engine.step(Math.min(step, seconds - time));
}

function total(engine, vesselId, compoundId) {
  return engine.compoundTotal(engine.vessels[vesselId], compoundId, false);
}

function makeOneiriteTrial(withCatalyst) {
  const engine = new AlchemyEngine(data);
  engine.reset("blank_lab");
  engine.addSolventComponent("main", "water", 48);
  engine.addSolventComponent("main", "ethanol", 28);
  engine.addCompound("main", "veiline", 7, "polar");
  engine.addCompound("main", "emberic_acid", 7, "polar");
  if (withCatalyst) engine.addCompound("main", "argent_resin", 0.8, "polar");
  engine.setTargetTemperature("main", 65);
  engine.setApparatus("main", "covered");
  engine.setMixing("main", "gentle");
  advance(engine, 90);
  return engine;
}

function extractionTrial(portion, solventProductId, seconds = 60) {
  const engine = new AlchemyEngine(data);
  engine.reset("blank_lab");
  engine.addSolventProduct("main", solventProductId, 60);
  engine.setMixing("main", "gentle");
  engine.addIngredientSource("main", portion);
  advance(engine, seconds);
  return engine;
}

function makeStoredDreamMixture() {
  const engine = new AlchemyEngine(data);
  engine.reset("blank_lab");
  engine.addSolventComponent("main", "water", 25);
  engine.addSolventComponent("main", "ethanol", 15);
  engine.addCompound("main", "oneirite", 4, "polar");
  engine.addCompound("main", "lunal_salt", 4, "polar");
  return structuredClone(engine.vessels.main);
}

function makeSave(storage, timestamp = "2026-08-24T20:00:00Z") {
  return Save.createSave({ storage }, {
    saveId: "save_offline_test",
    gameVersion: "0.1.0",
    codexVersion: data.meta.codex_version,
    codexHash: "sha256:test_fixture",
    createdAt: "2026-08-24T18:00:00Z",
    savedAt: timestamp,
    lastSimulatedAt: timestamp,
  });
}

const tests = [
  ["loads the complete Codex topology", () => {
    assert.equal(data.compounds.length, 40);
    assert.equal(data.reactions.length, 36);
    assert.equal(data.ingredients.length, 4);
    assert.equal(data.meta.codex_version, "0.2.0");
    assert.equal(data.meta.save_schema_version, Save.SAVE_SCHEMA_VERSION);
    assert.equal(data.meta.offline_step_policy_version, Save.OFFLINE_STEP_POLICY_VERSION);
  }],
  ["browser lot generation matches the canonical Python fixture byte-for-byte", () => {
    const generated = LotGenerator.generateLot(moonflower, {
      regionId: moonflowerLot.source.region_id,
      seasonId: moonflowerLot.source.season_id,
      supplierId: moonflowerLot.source.supplier_id,
      gradeId: moonflowerLot.source.grade_id,
      seed: moonflowerLot.seed,
    });
    assert.deepEqual(generated, moonflowerLot);
  }],
  ["ingredient lots divide proportionally without duplicating matter", () => {
    const root = createLotPortion(moonflowerLot, "portion_root");
    const rootCompoundTotal = portionCompoundTotal(root);
    const { first, remainder } = dividePortion(
      root,
      root.massG / 2,
      "portion_half_a",
      "portion_half_b",
    );
    assert.ok(Math.abs(first.massG - remainder.massG) < 1e-9);
    assert.ok(Math.abs(portionCompoundTotal(first) + portionCompoundTotal(remainder) - rootCompoundTotal) < 1e-9);
    for (const compoundId of Object.keys(root.compounds)) {
      assert.ok(Math.abs(first.compounds[compoundId] + remainder.compounds[compoundId] - root.compounds[compoundId]) < 1e-9);
    }

    const secondSplit = dividePortion(
      remainder,
      remainder.massG * 0.3,
      "portion_small",
      "portion_rest",
    );
    assert.ok(Math.abs(
      portionCompoundTotal(first)
        + portionCompoundTotal(secondSplit.first)
        + portionCompoundTotal(secondSplit.remainder)
        - rootCompoundTotal,
    ) < 1e-9);
    assert.equal(new Set([
      first.portionId,
      secondSplit.first.portionId,
      secondSplit.remainder.portionId,
    ]).size, 3);
    assert.equal(secondSplit.first.lotId, root.lotId);
  }],
  ["drying is deterministic and accounts explicitly for moisture and compound losses", () => {
    const root = createLotPortion(moonflowerLot, "portion_drying_root");
    const options = { targetMoistureFraction: 0.12, lossRecordId: "loss_drying_root" };
    const first = dryPortion(root, moonflower, data.compounds, options);
    const repeated = dryPortion(root, moonflower, data.compounds, options);
    assert.deepEqual(repeated, first);
    assert.equal(first.portion.preparationForm, "dried");
    assert.equal(first.portion.moistureFraction, 0.12);
    assert.ok(first.portion.massG < root.massG);
    assert.ok(first.lossRecord.moistureMassLostG > 0);
    assert.equal(first.lossRecord.type, "drying_loss");
    assert.equal(first.portion.preparationHistory.at(-1).lossRecordId, first.lossRecord.id);
    for (const compoundId of Object.keys(root.compounds)) {
      assert.ok(Math.abs(
        first.portion.compounds[compoundId]
          + first.lossRecord.compounds[compoundId]
          - root.compounds[compoundId],
      ) < 1e-9);
    }
    assert.ok(Math.abs(first.portion.massG + first.lossRecord.moistureMassLostG - root.massG) < 1e-9);
    assert.throws(() => dryPortion(first.portion, moonflower, data.compounds, {
      targetMoistureFraction: 0.08,
      lossRecordId: "loss_drying_twice",
    }), /Only whole portions/);
  }],
  ["crushing is a one-way preparation action that preserves matter", () => {
    const root = createLotPortion(moonflowerLot, "portion_crushing_root");
    const crushed = crushPortion(root);
    assert.equal(root.preparationForm, "whole");
    assert.equal(crushed.preparationForm, "crushed");
    assert.equal(crushed.massG, root.massG);
    assert.deepEqual(crushed.compounds, root.compounds);
    assert.deepEqual(crushed.preparationHistory.at(-1), {
      type: "crushed",
      fromPreparationForm: "whole",
    });
    assert.throws(() => crushPortion(crushed), /Only whole portions/);
  }],
  ["ingredient source state serializes exactly and enters the matter audit", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    const portion = createLotPortion(moonflowerLot, "portion_serialized");
    engine.addIngredientSource("main", portion);
    const source = engine.vessels.main.ingredientSources[0];
    assert.deepEqual(source.reservoirCompounds, portion.compounds);
    assert.equal(source.preparationForm, "whole");
    assert.equal(source.matrixType, "fibrous_petal");
    const exported = JSON.parse(engine.exportState());
    assert.deepEqual(exported.vessels.main.ingredientSources[0], source);
    assert.equal(engine.audit().healthy, true);
  }],
  ["whole, dried, and crushed Moonflower extract differently from the same lot", () => {
    const root = createLotPortion(moonflowerLot, "portion_form_root");
    const firstSplit = dividePortion(root, root.massG / 3, "portion_whole", "portion_form_remainder");
    const secondSplit = dividePortion(
      firstSplit.remainder,
      firstSplit.remainder.massG / 2,
      "portion_dried_base",
      "portion_crushed_base",
    );
    const dried = dryPortion(secondSplit.first, moonflower, data.compounds, {
      targetMoistureFraction: 0.12,
      lossRecordId: "loss_form_dried",
    }).portion;
    const crushed = crushPortion(secondSplit.remainder);
    const wholeTrial = extractionTrial(firstSplit.first, "clean_water");
    const driedTrial = extractionTrial(dried, "clean_water");
    const crushedTrial = extractionTrial(crushed, "clean_water");
    const wholeSource = wholeTrial.vessels.main.ingredientSources[0];
    const driedSource = driedTrial.vessels.main.ingredientSources[0];
    const crushedSource = crushedTrial.vessels.main.ingredientSources[0];
    assert.ok(driedSource.extractedTotalEu > wholeSource.extractedTotalEu * 1.5);
    assert.ok(crushedSource.extractedTotalEu > driedSource.extractedTotalEu * 1.3);
    assert.equal(wholeTrial.audit().healthy, true);
    assert.equal(driedTrial.audit().healthy, true);
    assert.equal(crushedTrial.audit().healthy, true);
  }],
  ["ingredient extraction responds to water, spirit, and oil character", () => {
    const base = createLotPortion(moonflowerLot, "portion_solvent_base");
    const crushed = crushPortion(base);
    const water = extractionTrial({ ...crushed, portionId: "portion_water" }, "clean_water");
    const spirit = extractionTrial({ ...crushed, portionId: "portion_spirit" }, "strong_grain_spirit");
    const oil = extractionTrial({ ...crushed, portionId: "portion_oil" }, "neutral_carrier_oil");
    const waterSource = water.vessels.main.ingredientSources[0];
    const spiritSource = spirit.vessels.main.ingredientSources[0];
    const oilSource = oil.vessels.main.ingredientSources[0];
    assert.ok(waterSource.extractedCompounds.lunal_salt > spiritSource.extractedCompounds.lunal_salt * 2);
    assert.ok(spiritSource.extractedCompounds.veiloside > waterSource.extractedCompounds.veiloside * 1.8);
    assert.ok(oilSource.extractedTotalEu < waterSource.extractedTotalEu * 0.25);
    assert.equal(water.audit().healthy, true);
    assert.equal(spirit.audit().healthy, true);
    assert.equal(oil.audit().healthy, true);
  }],
  ["controlled warmth and mixing accelerate generic extraction", () => {
    const base = createLotPortion(moonflowerLot, "portion_conditions_base");
    const still = new AlchemyEngine(data);
    const warm = new AlchemyEngine(data);
    still.reset("blank_lab");
    warm.reset("blank_lab");
    still.addSolventProduct("main", "clean_water", 60);
    warm.addSolventProduct("main", "clean_water", 60);
    still.addIngredientSource("main", { ...base, portionId: "portion_still" });
    warm.addIngredientSource("main", { ...base, portionId: "portion_warm" });
    warm.setTargetTemperature("main", 60);
    warm.setMixing("main", "gentle");
    advance(still, 60);
    advance(warm, 60);
    assert.ok(
      warm.vessels.main.ingredientSources[0].extractedTotalEu
        > still.vessels.main.ingredientSources[0].extractedTotalEu * 1.8,
    );
    assert.equal(still.audit().healthy, true);
    assert.equal(warm.audit().healthy, true);
  }],
  ["extraction and ordinary reactions advance during the same simulation", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventProduct("main", "clean_water", 60);
    engine.setTargetTemperature("main", 64);
    engine.setApparatus("main", "covered");
    engine.setMixing("main", "gentle");
    const portion = crushPortion(createLotPortion(moonflowerLot, "portion_overlap"));
    engine.addIngredientSource("main", portion);
    advance(engine, 180);
    const source = engine.vessels.main.ingredientSources[0];
    assert.ok(source.extractedCompounds.veiloside > 0.5);
    assert.ok(total(engine, "main", "veiline") > 0.2);
    assert.ok(source.reservoirCompounds.veiloside < portion.compounds.veiloside);
    assert.equal(engine.audit().healthy, true);
  }],
  ["gentle activation releases Veiline while preserving Somnine", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("gentle_activation");
    advance(engine, 180);
    assert.ok(total(engine, "main", "veiline") > 5);
    assert.ok(total(engine, "main", "somnine") > 5.5);
    assert.ok(total(engine, "main", "umbrol") < 0.05);
  }],
  ["open overheating creates both silent and visible breakdown products", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("open_overheat");
    const startingEthanol = engine.vessels.main.solvents.ethanol;
    advance(engine, 180);
    assert.ok(total(engine, "main", "somnalene") > 3);
    assert.ok(total(engine, "main", "umbrol") > 0.4);
    assert.ok(engine.vessels.main.solvents.ethanol < startingEthanol - 5);
  }],
  ["Argent Resin accelerates Oneirite without being consumed", () => {
    const uncatalyzed = makeOneiriteTrial(false);
    const catalyzed = makeOneiriteTrial(true);
    assert.ok(total(catalyzed, "main", "oneirite") > total(uncatalyzed, "main", "oneirite") * 1.2);
    assert.ok(total(catalyzed, "main", "argent_resin") > 0.75);
  }],
  ["shared Emberic Acid is divided across competing reactions", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("acid_competition");
    advance(engine, 180);
    assert.ok(total(engine, "main", "oneirite") > 1);
    assert.ok(total(engine, "main", "somnate") > 1);
    assert.ok(total(engine, "main", "emberic_acid") < 4);
  }],
  ["interface chemistry forms Aetherveil and creates an emulsion", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("aetherveil_interface");
    advance(engine, 100);
    assert.ok(total(engine, "main", "aetherveil") > 2);
    assert.ok(engine.vessels.main.emulsion > 0.8);
    engine.setMixing("main", "none");
    advance(engine, 170);
    assert.ok(engine.vessels.main.emulsion < 0.15);
  }],
  ["separatory funnel enriches oil-phase Aetherveil in a receiver", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("aetherveil_interface");
    advance(engine, 90);
    engine.setMixing("main", "none");
    advance(engine, 170);
    engine.separateLayer("main", "oil", "receiver_a");
    const source = engine.vessels.main.compounds.aetherveil;
    const receiver = engine.vessels.receiver_a.compounds.aetherveil;
    assert.ok(receiver.oil > source.oil * 5);
    assert.ok(engine.vessels.receiver_a.solvents.carrier_oil > 20);
  }],
  ["distillation transfers ethanol and Aetherol into the receiver", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("aetherol_distillation");
    advance(engine, 180);
    assert.ok(engine.vessels.receiver_a.solvents.ethanol > 5);
    assert.ok(total(engine, "receiver_a", "aetherol") > 3);
    assert.ok(total(engine, "main", "aetherol") < 3);
  }],
  ["Dreamglass forms as suspended then settled violet solid", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("dreamglass_crystallization");
    advance(engine, 180);
    const state = engine.vessels.main.compounds.dreamglass;
    assert.ok(state.solidSuspended + state.solidSettled > 4);
    assert.ok(state.solidSettled > state.solidSuspended);
  }],
  ["rectified spirit triggers Lunal Salt antisolvent crystallization", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("antisolvent_lunal");
    advance(engine, 30);
    assert.ok((engine.vessels.main.compounds.lunal_salt?.solidSettled || 0) < 0.05);
    engine.addSolventProduct("main", "rectified_spirit", 60);
    advance(engine, 120);
    const state = engine.vessels.main.compounds.lunal_salt;
    assert.ok(state.solidSuspended + state.solidSettled > 1.5);
  }],
  ["filtering transfers solids to filter cake without deleting matter", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("dreamglass_crystallization");
    advance(engine, 180);
    const before = engine.compoundTotal(engine.vessels.main, "dreamglass", true);
    const captured = engine.filter("main");
    const after = engine.compoundTotal(engine.vessels.main, "dreamglass", true);
    assert.ok(captured > 3);
    assert.ok(Math.abs(before - after) < 1e-8);
    assert.ok(engine.vessels.main.compounds.dreamglass.filterCake > 3);
  }],
  ["filtering moves ingredient matrices into an explicit cake without removing dissolved chemistry", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventProduct("main", "clean_water", 60);
    engine.setMixing("main", "gentle");
    engine.addIngredientSource("main", crushPortion(createLotPortion(
      moonflowerLot,
      "portion_matrix_filter",
    )));
    advance(engine, 30);
    const vessel = engine.vessels.main;
    const sourceBefore = structuredClone(vessel.ingredientSources[0]);
    const liquidBefore = Object.fromEntries(Object.entries(vessel.compounds).map(([compoundId, state]) => [
      compoundId,
      { polar: state.polar, oil: state.oil },
    ]));
    const matterBefore = Object.fromEntries(Object.keys(sourceBefore.reservoirCompounds).map((compoundId) => [
      compoundId,
      engine.matterCompoundTotal(vessel, compoundId, true),
    ]));
    engine.filter("main");
    assert.equal(vessel.ingredientSources.length, 0);
    assert.equal(vessel.ingredientFilterCake.length, 1);
    const cake = vessel.ingredientFilterCake[0];
    assert.equal(cake.sourceId, sourceBefore.sourceId);
    assert.equal(cake.disposition, "filter_cake");
    assert.deepEqual(cake.reservoirCompounds, sourceBefore.reservoirCompounds);
    for (const [compoundId, liquid] of Object.entries(liquidBefore)) {
      assert.equal(vessel.compounds[compoundId].polar, liquid.polar);
      assert.equal(vessel.compounds[compoundId].oil, liquid.oil);
    }
    for (const [compoundId, amount] of Object.entries(matterBefore)) {
      assert.ok(Math.abs(engine.matterCompoundTotal(vessel, compoundId, true) - amount) < 1e-9);
    }
    const exported = JSON.parse(engine.exportState());
    assert.deepEqual(exported.vessels.main.ingredientFilterCake[0], cake);
    assert.equal(engine.audit().healthy, true);
  }],
  ["early matrix filtration prevents a later catalyst extraction benefit", () => {
    function trial(filterEarly) {
      const engine = new AlchemyEngine(data);
      engine.reset("blank_lab");
      engine.addSolventComponent("main", "water", 48);
      engine.addSolventComponent("main", "ethanol", 28);
      engine.addCompound("main", "veiline", 7, "polar");
      engine.addCompound("main", "emberic_acid", 7, "polar");
      engine.setTargetTemperature("main", 65);
      engine.setApparatus("main", "covered");
      engine.setMixing("main", "gentle");
      const lot = {
        lot_id: filterEarly ? "lot_silver_early" : "lot_silver_retained",
        ingredient_id: "silver_moss",
        mass_g: 9,
        moisture_fraction: 0.25,
        actual_compounds: { argent_resin: 1.2, verdant_salt: 2.4 },
        resolved_attributes: { solvent_penetration: 1 },
        visible_traits: [],
      };
      const portion = crushPortion(createLotPortion(
        lot,
        filterEarly ? "portion_silver_early" : "portion_silver_retained",
      ));
      engine.addIngredientSource("main", portion);
      if (filterEarly) engine.filter("main");
      advance(engine, 90);
      return engine;
    }
    const early = trial(true);
    const retained = trial(false);
    assert.equal(total(early, "main", "argent_resin"), 0);
    assert.ok(total(retained, "main", "argent_resin") > 0.05);
    assert.ok(total(retained, "main", "oneirite") > total(early, "main", "oneirite") * 1.2);
    assert.equal(early.audit().healthy, true);
    assert.equal(retained.audit().healthy, true);
  }],
  ["clean containers have no mixture state and storage enforces typed slot limits", () => {
    let storage = Storage.createStorageState();
    const bottleA = Storage.createCleanContainer("container_bottle_a", "storage_bottle_50ml");
    const bottleB = Storage.createCleanContainer("container_bottle_b", "storage_bottle_50ml");
    const bottleC = Storage.createCleanContainer("container_bottle_c", "storage_bottle_50ml");
    const vial = Storage.createCleanContainer("container_vial_a", "test_vial_5ml");
    assert.equal(Object.hasOwn(bottleA, "mixtureState"), false);
    for (const container of [bottleA, bottleB, bottleC, vial]) storage = Storage.registerContainer(storage, container);
    storage = Storage.moveContainer(storage, bottleA.containerId, "cold_box");
    storage = Storage.moveContainer(storage, bottleB.containerId, "cold_box");
    assert.throws(() => Storage.moveContainer(storage, bottleC.containerId, "cold_box"), /No valid bottle slot/);
    assert.throws(() => Storage.moveContainer(storage, vial.containerId, "workbench", {
      slotClass: "bottle",
    }), /requires a vial slot/);
    assert.equal(Storage.validateStorageState(storage), true);
  }],
  ["filled containers own exact isolated vessel state and reject capacity overflow", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventComponent("main", "water", 20);
    engine.addSolventComponent("main", "ethanol", 10);
    engine.addCompound("main", "veiline", 2, "polar");
    const vesselState = structuredClone(engine.vessels.main);
    const bottle = Storage.createCleanContainer("container_exact_bottle", "storage_bottle_50ml");
    const filled = Storage.fillContainer(bottle, vesselState, Storage.DEFAULT_CONTAINER_TYPES, {
      name: "Exact violet extract",
      filledAt: "2026-08-24T20:00:00Z",
      provenanceId: "provenance_exact_fill",
    });
    assert.equal(filled.state, "filled");
    assert.deepEqual(filled.mixtureState, vesselState);
    engine.vessels.main.solvents.water += 1;
    assert.deepEqual(filled.mixtureState, vesselState);
    const vial = Storage.createCleanContainer("container_overflow_vial", "test_vial_5ml");
    assert.throws(() => Storage.fillContainer(vial, vesselState), /exceeds its 5 mL capacity/);
  }],
  ["bottling removes exact vessel ownership without breaking the matter audit", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventComponent("main", "water", 20);
    engine.addCompound("main", "veiline", 2, "polar");
    engine.addIngredientSource("main", createLotPortion(moonflowerLot, "portion_bottled_source"));
    const before = structuredClone(engine.vessels.main);
    const bottled = engine.takeVesselState("main");
    assert.deepEqual(bottled, before);
    assert.ok(engine.vesselMatterAmount(engine.vessels.main) < 1e-9);
    assert.equal(engine.vessels.main.ingredientSources.length, 0);
    assert.equal(engine.audit().healthy, true);
  }],
  ["full container transfer moves exact ownership and leaves the source clean", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventComponent("main", "water", 30);
    engine.addCompound("main", "somnine", 3, "polar");
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_transfer_source", "storage_bottle_50ml"));
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_transfer_target", "storage_flask_150ml"));
    storage = Storage.moveContainer(storage, "container_transfer_source", "open_shelf");
    storage = Storage.moveContainer(storage, "container_transfer_target", "open_shelf");
    storage = Storage.fillStoredContainer(storage, "container_transfer_source", engine.vessels.main, {
      name: "Transfer batch",
      filledAt: "2026-08-24T20:10:00Z",
    });
    const exactContents = structuredClone(storage.containers.container_transfer_source.mixtureState);
    storage = Storage.transferFilledContainer(storage, "container_transfer_source", "container_transfer_target");
    assert.equal(storage.containers.container_transfer_source.state, "clean");
    assert.equal(Object.hasOwn(storage.containers.container_transfer_source, "mixtureState"), false);
    assert.equal(storage.containers.container_transfer_target.state, "filled");
    assert.deepEqual(storage.containers.container_transfer_target.mixtureState, exactContents);
    assert.equal(Storage.validateStorageState(storage), true);
  }],
  ["discarding filled contents creates an exact loss record and reclaims a clean container", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventComponent("main", "water", 12);
    engine.addCompound("main", "umbrol", 1.5, "polar");
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_discard", "storage_bottle_50ml"));
    storage = Storage.fillStoredContainer(storage, "container_discard", engine.vessels.main);
    const discarded = structuredClone(storage.containers.container_discard.mixtureState);
    storage = Storage.discardStoredContents(storage, "container_discard", {
      lossRecordId: "loss_discard_container",
      discardedAt: "2026-08-24T20:20:00Z",
    });
    assert.equal(storage.containers.container_discard.state, "clean");
    assert.equal(Object.hasOwn(storage.containers.container_discard, "mixtureState"), false);
    assert.equal(storage.lossRecords.length, 1);
    assert.equal(storage.lossRecords[0].type, "discard_loss");
    assert.deepEqual(storage.lossRecords[0].mixtureState, discarded);
  }],
  ["versioned saves round-trip exact lots, losses, storage, and vessel state", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("blank_lab");
    engine.addSolventComponent("main", "water", 18);
    engine.addIngredientSource("main", createLotPortion(moonflowerLot, "portion_saved_source"));
    advance(engine, 15);
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_saved", "storage_bottle_50ml"));
    storage = Storage.moveContainer(storage, "container_saved", "dark_cabinet");
    storage = Storage.fillStoredContainer(storage, "container_saved", engine.vessels.main, {
      name: "Saved Moonflower",
      filledAt: "2026-08-24T21:00:00Z",
    });
    const drying = dryPortion(createLotPortion(moonflowerLot, "portion_saved_drying"), moonflower, data.compounds, {
      targetMoistureFraction: 0.12,
      lossRecordId: "loss_saved_drying",
    });
    const save = Save.createSave({
      storage,
      ingredientLots: [moonflowerLot],
      ingredientPortions: [drying.portion],
      processingLosses: [drying.lossRecord],
      settings: { developerMode: true },
    }, {
      saveId: "save_primary",
      gameVersion: "0.1.0",
      codexVersion: data.meta.codex_version,
      codexHash: "sha256:test_fixture",
      createdAt: "2026-08-24T18:00:00Z",
      savedAt: "2026-08-24T21:00:00Z",
      lastSimulatedAt: "2026-08-24T21:00:00Z",
    });
    const serialized = Save.serializeSave(save);
    assert.equal(Save.serializeSave(save), serialized);
    const firstLoad = Save.deserializeSave(serialized);
    const secondLoad = Save.deserializeSave(serialized);
    assert.deepEqual(firstLoad, secondLoad);
    assert.deepEqual(firstLoad.storage.containers.container_saved.mixtureState, engine.vessels.main);
    assert.deepEqual(firstLoad.ingredientLots[0].actual_compounds, moonflowerLot.actual_compounds);
    assert.equal(firstLoad.lastSimulatedAt, "2026-08-24T21:00:00Z");
    firstLoad.storage.containers.container_saved.mixtureState.solvents.water = 0;
    assert.notDeepEqual(firstLoad, secondLoad);
    assert.equal(secondLoad.storage.containers.container_saved.mixtureState.solvents.water > 0, true);
  }],
  ["save validation rejects incompatible versions and invalid container state", () => {
    const storage = Storage.createStorageState();
    const save = Save.createSave({ storage }, {
      saveId: "save_validation",
      gameVersion: "0.1.0",
      codexVersion: data.meta.codex_version,
      codexHash: "sha256:test_fixture",
      createdAt: "2026-08-24T18:00:00Z",
      savedAt: "2026-08-24T18:00:00Z",
      lastSimulatedAt: "2026-08-24T18:00:00Z",
    });
    assert.throws(() => Save.validateSave({ ...save, saveVersion: "99.0.0" }), /Unsupported save version/);
    assert.throws(() => Storage.validateMixtureState({
      solvents: {},
      compounds: { veiline: { polar: -1 } },
    }), /finite and nonnegative/);
    assert.throws(() => Storage.validateMixtureState({
      solvents: { water: Number.NaN },
      compounds: {},
    }), /finite and nonnegative/);
    const invalidStorage = structuredClone(storage);
    invalidStorage.containers.container_invalid = {
      ...Storage.createCleanContainer("container_invalid", "test_vial_5ml"),
      mixtureState: { solvents: {} },
    };
    assert.throws(() => Save.createSave({ storage: invalidStorage }, {
      saveId: "save_invalid",
      gameVersion: "0.1.0",
      codexVersion: data.meta.codex_version,
      codexHash: "sha256:test_fixture",
      createdAt: "2026-08-24T18:00:00Z",
      savedAt: "2026-08-24T18:00:00Z",
      lastSimulatedAt: "2026-08-24T18:00:00Z",
    }), /Clean containers cannot contain mixture state/);
  }],
  ["clear partial sampling transfers liquid while leaving settled and suspended solids behind", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("dreamglass_crystallization");
    advance(engine, 180);
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_sample_source", "storage_flask_150ml"));
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_sample_clear", "test_vial_5ml"));
    storage = Storage.fillStoredContainer(storage, "container_sample_source", engine.vessels.main);
    const before = structuredClone(storage.containers.container_sample_source.mixtureState);
    storage = Storage.transferPartialContents(storage, "container_sample_source", "container_sample_clear", 4, {
      sampleMode: "clear",
      transferRecordId: "transfer_clear_sample",
      transferredAt: "2026-08-24T21:10:00Z",
    });
    const source = storage.containers.container_sample_source.mixtureState;
    const sample = storage.containers.container_sample_clear.mixtureState;
    assert.ok(Math.abs(Storage.mixtureLiquidVolumeMl(sample) - 4) < 1e-9);
    assert.ok(Math.abs(
      Storage.mixtureLiquidVolumeMl(source) + Storage.mixtureLiquidVolumeMl(sample)
        - Storage.mixtureLiquidVolumeMl(before),
    ) < 1e-9);
    for (const [compoundId, stateBefore] of Object.entries(before.compounds)) {
      const sourceState = source.compounds[compoundId];
      const sampleState = sample.compounds[compoundId];
      assert.equal(sampleState.solidSuspended, 0);
      assert.equal(sampleState.solidSettled, 0);
      assert.equal(sourceState.solidSuspended, stateBefore.solidSuspended);
      assert.equal(sourceState.solidSettled, stateBefore.solidSettled);
      for (const key of ["polar", "oil", "solidSuspended", "solidSettled", "vapor", "filterCake"]) {
        assert.ok(Math.abs(sourceState[key] + sampleState[key] - stateBefore[key]) < 1e-9);
      }
    }
    assert.equal(storage.provenanceEvents[0].sampleMode, "clear");
  }],
  ["mixed partial sampling moves proportional solids only after explicit agitation", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("dreamglass_crystallization");
    advance(engine, 180);
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_mixed_source", "storage_flask_150ml"));
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_mixed_sample", "test_vial_5ml"));
    storage = Storage.fillStoredContainer(storage, "container_mixed_source", engine.vessels.main);
    assert.throws(() => Storage.transferPartialContents(
      storage,
      "container_mixed_source",
      "container_mixed_sample",
      4,
      { sampleMode: "mixed", transferRecordId: "transfer_without_agitation" },
    ), /explicit agitation/);
    const before = structuredClone(storage.containers.container_mixed_source.mixtureState);
    const fraction = 4 / Storage.mixtureLiquidVolumeMl(before);
    storage = Storage.transferPartialContents(storage, "container_mixed_source", "container_mixed_sample", 4, {
      sampleMode: "mixed",
      agitated: true,
      transferRecordId: "transfer_mixed_sample",
      transferredAt: "2026-08-24T21:15:00Z",
    });
    const source = storage.containers.container_mixed_source.mixtureState;
    const sample = storage.containers.container_mixed_sample.mixtureState;
    const dreamglassBefore = before.compounds.dreamglass.solidSuspended + before.compounds.dreamglass.solidSettled;
    assert.ok(Math.abs(sample.compounds.dreamglass.solidSuspended - dreamglassBefore * fraction) < 1e-9);
    assert.equal(sample.compounds.dreamglass.solidSettled, 0);
    assert.equal(source.compounds.dreamglass.solidSettled, 0);
    assert.ok(Math.abs(
      source.compounds.dreamglass.solidSuspended
        + sample.compounds.dreamglass.solidSuspended
        - dreamglassBefore,
    ) < 1e-9);
    assert.equal(storage.provenanceEvents[0].settledSolidsMoved, true);
  }],
  ["shelf, dark cabinet, and cold box produce distinct deterministic stored outcomes", () => {
    const mixture = makeStoredDreamMixture();
    let storage = Storage.createStorageState();
    for (const [containerId, locationId] of [
      ["container_shelf_trial", "open_shelf"],
      ["container_dark_trial", "dark_cabinet"],
      ["container_cold_trial", "cold_box"],
    ]) {
      storage = Storage.registerContainer(storage, Storage.createCleanContainer(containerId, "storage_bottle_50ml"));
      storage = Storage.moveContainer(storage, containerId, locationId);
      storage = Storage.fillStoredContainer(storage, containerId, mixture, { name: "Stored violet trial" });
    }
    const save = makeSave(storage);
    const first = Offline.advanceSave(save, data, "2026-08-24T20:02:00Z");
    const repeated = Offline.advanceSave(save, data, "2026-08-24T20:02:00Z");
    assert.deepEqual(repeated, first);
    const dreamglass = (containerId) => {
      const state = first.save.storage.containers[containerId].mixtureState.compounds.dreamglass;
      return (state?.solidSuspended || 0) + (state?.solidSettled || 0);
    };
    const outcomes = [dreamglass("container_shelf_trial"), dreamglass("container_dark_trial"), dreamglass("container_cold_trial")];
    assert.equal(new Set(outcomes.map((value) => value.toFixed(8))).size, 3);
    assert.equal(first.summary.advancedContainerCount, 3);
    const summaryText = JSON.stringify(first.summary);
    assert.equal(summaryText.includes("dreamglass"), false);
    assert.equal(summaryText.includes("oneirite"), false);
  }],
  ["offline stepping matches equivalent foreground engine stepping", () => {
    const mixture = makeStoredDreamMixture();
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_parity", "storage_bottle_50ml"));
    storage = Storage.moveContainer(storage, "container_parity", "open_shelf");
    storage = Storage.fillStoredContainer(storage, "container_parity", mixture);
    const save = makeSave(storage);
    const environment = Offline.passiveEnvironment(storage, storage.containers.container_parity, data);
    const foreground = new AlchemyEngine(data);
    foreground.reset("blank_lab");
    foreground.loadVesselState("main", mixture);
    foreground.vessels.main.apparatus = "covered";
    foreground.vessels.main.mixing = "none";
    foreground.vessels.main.targetTemperatureC = environment.targetTemperatureC;
    foreground.setEnvironmentModifiers("main", environment);
    foreground.rebaseLedger();
    advance(foreground, 45);
    const offline = Offline.advanceSave(save, data, "2026-08-24T20:00:45Z");
    const stored = offline.save.storage.containers.container_parity.mixtureState;
    assert.deepEqual(stored.solvents, foreground.vessels.main.solvents);
    assert.deepEqual(stored.compounds, foreground.vessels.main.compounds);
    assert.equal(stored.temperatureC, foreground.vessels.main.temperatureC);
    assert.equal(foreground.audit().healthy, true);
  }],
  ["offline advancement is capped, passive, provenance-recorded, and idempotent", () => {
    let storage = Storage.createStorageState();
    storage = Storage.registerContainer(storage, Storage.createCleanContainer("container_idempotent", "storage_bottle_50ml"));
    storage = Storage.moveContainer(storage, "container_idempotent", "cold_box");
    const activeMixture = makeStoredDreamMixture();
    activeMixture.mixing = "vigorous";
    activeMixture.apparatus = "distillation";
    activeMixture.targetTemperatureC = 98;
    storage = Storage.fillStoredContainer(storage, "container_idempotent", activeMixture);
    const save = makeSave(storage);
    const first = Offline.advanceSave(save, data, "2026-08-24T20:02:00Z", { maxElapsedSeconds: 30 });
    assert.equal(first.summary.requestedSeconds, 120);
    assert.equal(first.summary.appliedSeconds, 30);
    assert.equal(first.summary.capped, true);
    assert.equal(first.save.lastSimulatedAt, "2026-08-24T20:02:00Z");
    const stored = first.save.storage.containers.container_idempotent.mixtureState;
    assert.equal(stored.mixing, "none");
    assert.equal(stored.apparatus, "covered");
    assert.equal(stored.targetTemperatureC, 6);
    assert.equal(first.save.storage.provenanceEvents.length, 1);
    assert.equal(first.save.storage.provenanceEvents[0].type, "offline_advance");
    const second = Offline.advanceSave(first.save, data, "2026-08-24T20:02:00Z", { maxElapsedSeconds: 30 });
    assert.equal(second.summary.appliedSeconds, 0);
    assert.deepEqual(second.save, first.save);
  }],
  ["Calx liberates free Somnine and produces crystallizable Calxate", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("somnate_liberation");
    advance(engine, 180);
    assert.ok(total(engine, "main", "somnine") > 3.5);
    assert.ok(total(engine, "main", "calxate") > 3.5);
  }],

  ["refresh is observational and does not move matter", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("dreamglass_crystallization");
    advance(engine, 30);
    const matter = () => ({
      vessels: Object.fromEntries(Object.entries(engine.vessels).map(([vesselId, vessel]) => [vesselId, {
        solvents: structuredClone(vessel.solvents),
        compounds: Object.fromEntries(Object.entries(vessel.compounds).map(([id, state]) => [id, {
          polar: state.polar,
          oil: state.oil,
          solidSuspended: state.solidSuspended,
          solidSettled: state.solidSettled,
          vapor: state.vapor,
          filterCake: state.filterCake,
        }])),
        ingredientSources: structuredClone(vessel.ingredientSources),
        ingredientFilterCake: structuredClone(vessel.ingredientFilterCake),
      }])),
      ledger: structuredClone(engine.ledger),
    });
    const before = matter();
    for (let index = 0; index < 20; index += 1) engine.refresh();
    const after = matter();
    assert.deepEqual(after, before);
  }],
  ["reaction outcomes are invariant to Codex record order", () => {
    const reversedData = structuredClone(data);
    reversedData.reactions.reverse();
    const normal = new AlchemyEngine(data);
    const reversed = new AlchemyEngine(reversedData);
    normal.reset("acid_competition");
    reversed.reset("acid_competition");
    advance(normal, 180);
    advance(reversed, 180);
    for (const id of ["oneirite", "somnate", "emberic_acid", "veiline", "somnine"]) {
      assert.ok(Math.abs(total(normal, "main", id) - total(reversed, "main", id)) < 1e-8, `${id} changed with record order`);
    }
  }],
  ["reflux and open heating produce materially different solvent retention", () => {
    const open = new AlchemyEngine(data);
    const reflux = new AlchemyEngine(data);
    open.reset("open_overheat");
    reflux.reset("open_overheat");
    reflux.setApparatus("main", "reflux");
    advance(open, 180);
    advance(reflux, 180);
    const openVolume = open.totalLiquidVolume(open.vessels.main);
    const refluxVolume = reflux.totalLiquidVolume(reflux.vessels.main);
    assert.ok(refluxVolume > openVolume + 8);
    assert.ok(reflux.vessels.main.solvents.ethanol > open.vessels.main.solvents.ethanol + 5);
  }],
  ["the generic engine contains no named vertical-slice compound branches", () => {
    const fs = require("node:fs");
    const source = fs.readFileSync(require.resolve("../simulation.js"), "utf8");
    for (const id of ["somnine", "veiline", "oneirite", "aetherveil", "lunal_salt", "dreamglass", "emberic_acid", "moonflower", "emberroot", "silver_moss", "bloodroot"]) {
      assert.equal(source.includes(`"${id}"`), false, `${id} is hard-coded into the engine`);
    }
  }],
  ["the reaction-adjusted matter audit remains balanced", () => {
    const engine = new AlchemyEngine(data);
    engine.reset("aetherveil_interface");
    advance(engine, 100);
    engine.setMixing("main", "none");
    advance(engine, 100);
    engine.separateLayer("main", "oil", "receiver_a");
    engine.filter("main");
    advance(engine, 30);
    const audit = engine.audit();
    assert.equal(audit.healthy, true);
    assert.ok(audit.maxSolventError < 1e-5);
    assert.ok(audit.maxCompoundError < 1e-5);
  }],
  ["gravity transfer parity fixtures remain exact and matter-conserving", () => {
    for (const fixture of gravityTransferCases.cases) {
      const result = GravityTransfer.applyGravityTransfer(
        fixture.source,
        fixture.destination,
        fixture.request,
      );
      for (const componentId of ["water", "ethanol", "carrier_oil"]) {
        assertNear(result.source.solvents[componentId], fixture.expected.sourceSolvents[componentId], `${fixture.id} source ${componentId}`);
        assertNear(result.accepted.solvents[componentId], fixture.expected.acceptedSolvents[componentId], `${fixture.id} accepted ${componentId}`);
        assertNear(result.spilled.solvents[componentId], fixture.expected.spilledSolvents[componentId], `${fixture.id} spilled ${componentId}`);
        if (result.destination != null) {
          assertNear(result.destination.solvents[componentId], fixture.expected.destinationSolvents[componentId], `${fixture.id} destination ${componentId}`);
        }
        const before = fixture.source.solvents[componentId] + Number(fixture.destination?.solvents?.[componentId] || 0);
        const after = result.source.solvents[componentId]
          + Number(result.destination?.solvents?.[componentId] || 0)
          + result.spilled.solvents[componentId];
        assertNear(after, before, `${fixture.id} conserved ${componentId}`);
      }
      assertNear(result.acceptedVolumeMl, fixture.expected.acceptedVolumeMl, `${fixture.id} accepted volume`);
      assertNear(result.spilledVolumeMl, fixture.expected.spilledVolumeMl, `${fixture.id} spilled volume`);
      assertNear(result.destinationRemainingCapacityMl, fixture.expected.remainingCapacityMl, `${fixture.id} remaining capacity`);
      if (result.destination != null) {
        assertNear(result.destination.temperatureC, fixture.expected.destinationTemperatureC, `${fixture.id} temperature`);
        assertNear(result.destination.emulsion, fixture.expected.destinationEmulsion, `${fixture.id} emulsion`);
      }
      for (const check of fixture.expected.compoundChecks) {
        const owner = result[check.location];
        const actual = Number(owner?.compounds?.[check.compoundId]?.[check.state] || 0);
        assertNear(actual, check.value, `${fixture.id} ${check.location} ${check.compoundId}.${check.state}`);
      }
    }
  }],
  ["gravity transfer capacity allocation is independent of compound record order", () => {
    const fixture = gravityTransferCases.cases[0];
    const reversedSource = structuredClone(fixture.source);
    reversedSource.compounds = Object.fromEntries(Object.entries(reversedSource.compounds).reverse());
    const normal = GravityTransfer.applyGravityTransfer(fixture.source, fixture.destination, fixture.request);
    const reversed = GravityTransfer.applyGravityTransfer(reversedSource, fixture.destination, fixture.request);
    assert.deepEqual(reversed.source.solvents, normal.source.solvents);
    assert.deepEqual(reversed.destination.solvents, normal.destination.solvents);
    assert.deepEqual(reversed.accepted.solvents, normal.accepted.solvents);
    assert.deepEqual(reversed.spilled.solvents, normal.spilled.solvents);
  }],
  ["gravity transfer leaves retained matter and caller snapshots untouched", () => {
    const fixture = gravityTransferCases.cases[0];
    const sourceBefore = structuredClone(fixture.source);
    const destinationBefore = structuredClone(fixture.destination);
    const result = GravityTransfer.applyGravityTransfer(fixture.source, fixture.destination, fixture.request);
    assert.deepEqual(fixture.source, sourceBefore);
    assert.deepEqual(fixture.destination, destinationBefore);
    for (const compoundId of Object.keys(fixture.source.compounds)) {
      assert.equal(result.source.compounds[compoundId].solidSettled, fixture.source.compounds[compoundId].solidSettled);
      assert.equal(result.source.compounds[compoundId].vapor, fixture.source.compounds[compoundId].vapor);
      assert.equal(result.source.compounds[compoundId].filterCake, fixture.source.compounds[compoundId].filterCake);
    }
    assert.deepEqual(result.source.ingredientSources, fixture.source.ingredientSources);
    assert.deepEqual(result.source.ingredientFilterCake, fixture.source.ingredientFilterCake);
  }],
  ["gravity transfer rejects invalid requests before mutation", () => {
    const fixture = gravityTransferCases.cases[0];
    assert.throws(() => GravityTransfer.applyGravityTransfer(
      fixture.source,
      fixture.destination,
      { ...fixture.request, polarMl: -1 },
    ), /finite and nonnegative/);
    assert.throws(() => GravityTransfer.applyGravityTransfer(
      fixture.source,
      { ...fixture.destination, id: fixture.source.id },
      { ...fixture.request, destinationId: fixture.source.id },
    ), /different vessels/);
  }],
];

let passed = 0;
for (const [name, test] of tests) {
  try {
    test();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    console.error(`✗ ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}
console.log(`\n${passed}/${tests.length} tests passed.`);
