"use strict";

const assert = require("node:assert/strict");
const { AlchemySimulation } = require("./simulation.js");

function amount(snapshot, id) {
  const row = snapshot.compounds.find((entry) => entry.id === id);
  return row ? row.dissolved + row.suspended : 0;
}

function warm(sim, target, seconds, stirring = true) {
  sim.setTargetTemperature(target);
  sim.setStirring(stirring);
  sim.tick(seconds);
  return sim.getSnapshot();
}

(function gentleMoonflowerReleasesVeiline() {
  const sim = new AlchemySimulation();
  sim.addIngredient("moonflower", true);
  const snap = warm(sim, 65, 120);
  assert.ok(amount(snap, "veiline") > 0.5, "gentle heat should release Veiline");
  assert.ok(amount(snap, "somnine") > amount(snap, "somnalene"), "gentle heat should preserve more Somnine than Somnalene");
})();

(function highHeatDamagesMoonflower() {
  const gentle = new AlchemySimulation();
  gentle.addIngredient("moonflower", true);
  const gentleSnap = warm(gentle, 65, 160);

  const hot = new AlchemySimulation();
  hot.addIngredient("moonflower", true);
  const hotSnap = warm(hot, 104, 160);

  assert.ok(amount(hotSnap, "somnalene") > amount(gentleSnap, "somnalene") + 1, "high heat should create much more Somnalene");
  assert.ok(amount(hotSnap, "umbrol") > amount(gentleSnap, "umbrol") + 0.3, "high heat should create Umbrol");
  assert.ok(hotSnap.effects.sedation < gentleSnap.effects.sedation, "high heat should reduce sedation");
})();

(function argentCatalystImprovesLowTemperatureOneirite() {
  const plain = new AlchemySimulation();
  plain.addIngredient("moonflower", true);
  plain.addIngredient("emberroot", true);
  const plainSnap = warm(plain, 65, 150);

  const catalyzed = new AlchemySimulation();
  catalyzed.addIngredient("moonflower", true);
  catalyzed.addIngredient("emberroot", true);
  catalyzed.addIngredient("silver_moss", true);
  const catalyzedSnap = warm(catalyzed, 65, 150);

  assert.ok(amount(catalyzedSnap, "oneirite") > amount(plainSnap, "oneirite") * 1.35, "Argent Resin should increase Oneirite formation");
})();

(function silverMossDetoxifiesBloodroot() {
  const raw = new AlchemySimulation();
  raw.addIngredient("bloodroot", true);
  const rawSnap = warm(raw, 55, 140);

  const treated = new AlchemySimulation();
  treated.addIngredient("bloodroot", true);
  treated.addIngredient("silver_moss", true);
  const treatedSnap = warm(treated, 55, 140);

  assert.ok(amount(treatedSnap, "mordrine") < amount(rawSnap, "mordrine") * 0.65, "Verdant Salt should reduce Mordrine");
  assert.ok(amount(treatedSnap, "mordate") > 0.5, "detoxification should create Mordate precipitate");
  assert.ok(treatedSnap.effects.toxicity < rawSnap.effects.toxicity, "treated Bloodroot should be less toxic");
})();

(function filteringCatalystChangesLaterReaction() {
  const retained = new AlchemySimulation();
  retained.addIngredient("silver_moss", true);
  warm(retained, 60, 70);
  retained.addIngredient("moonflower", true);
  retained.addIngredient("emberroot", true);
  const retainedSnap = warm(retained, 65, 100);

  const removed = new AlchemySimulation();
  removed.addIngredient("silver_moss", true);
  warm(removed, 60, 70);
  removed.filter();
  removed.addIngredient("moonflower", true);
  removed.addIngredient("emberroot", true);
  const removedSnap = warm(removed, 65, 100);

  assert.ok(
    amount(retainedSnap, "oneirite") > amount(removedSnap, "oneirite") * 1.25,
    "filtering suspended Argent Resin before later ingredients should reduce Oneirite formation",
  );
})();

(function filteringRemovesSolidsAndSuspension() {
  const sim = new AlchemySimulation();
  sim.addIngredient("silver_moss", true);
  warm(sim, 50, 80);
  const before = sim.getSnapshot();
  assert.ok(before.visual.suspendedMass > 0, "Silver Moss should create suspended resin in water");
  sim.filter();
  const after = sim.getSnapshot();
  assert.equal(after.solids.length, 0, "filtering should remove solids");
  assert.equal(after.visual.suspendedMass, 0, "filtering should remove suspended material");
})();

console.log("All alchemy simulation tests passed.");
