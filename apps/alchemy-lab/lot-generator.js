(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyLotGenerator = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LOT_GENERATOR_VERSION = "0.1.0";
  const MODIFIER_ORDER = Object.freeze(["region", "season", "supplier", "grade", "lot_variation"]);

  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  function sha256(text) {
    const bytes = new TextEncoder().encode(String(text));
    const bitLength = bytes.length * 8;
    const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
    const message = new Uint8Array(paddedLength);
    message.set(bytes);
    message[bytes.length] = 0x80;
    const view = new DataView(message.buffer);
    view.setUint32(paddedLength - 8, Math.floor(bitLength / 2 ** 32), false);
    view.setUint32(paddedLength - 4, bitLength >>> 0, false);
    const constants = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const words = new Uint32Array(64);
    for (let offset = 0; offset < message.length; offset += 64) {
      for (let index = 0; index < 16; index += 1) words[index] = view.getUint32(offset + index * 4, false);
      for (let index = 16; index < 64; index += 1) {
        const w15 = words[index - 15];
        const w2 = words[index - 2];
        const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
        const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
        words[index] = (words[index - 16] + s0 + words[index - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = hash;
      for (let index = 0; index < 64; index += 1) {
        const s1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
        const choice = (e & f) ^ (~e & g);
        const temp1 = (h + s1 + choice + constants[index] + words[index]) >>> 0;
        const s0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
        const majority = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (s0 + majority) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0; d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      hash[0] = (hash[0] + a) >>> 0;
      hash[1] = (hash[1] + b) >>> 0;
      hash[2] = (hash[2] + c) >>> 0;
      hash[3] = (hash[3] + d) >>> 0;
      hash[4] = (hash[4] + e) >>> 0;
      hash[5] = (hash[5] + f) >>> 0;
      hash[6] = (hash[6] + g) >>> 0;
      hash[7] = (hash[7] + h) >>> 0;
    }
    return hash.map((value) => value.toString(16).padStart(8, "0")).join("");
  }

  function rounded(value) {
    return Number(Number(value).toFixed(8));
  }

  function unitDraw(seed, ...key) {
    const digest = sha256(JSON.stringify([LOT_GENERATOR_VERSION, seed, ...key]));
    return Number(BigInt(`0x${digest.slice(0, 16)}`)) / 2 ** 64;
  }

  function draw(range, seed, ...key) {
    const minimum = Number(range.minimum);
    const maximum = Number(range.maximum);
    if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum > maximum) {
      throw new Error(`Invalid lot range at ${key.join(".")}.`);
    }
    return minimum + (maximum - minimum) * unitDraw(seed, ...key);
  }

  function selectedProfiles(ingredient, selection) {
    const profiles = ingredient.variation_profiles || {};
    const requested = [
      ["region", "regions", selection.regionId],
      ["season", "seasons", selection.seasonId],
      ["supplier", "suppliers", selection.supplierId],
      ["grade", "grades", selection.gradeId],
    ];
    const result = requested.map(([kind, group, profileId]) => {
      if (!profiles[group]?.[profileId]) throw new Error(`${ingredient.name} has no ${kind} profile ${profileId}.`);
      return [kind, profileId, profiles[group][profileId]];
    });
    if (!profiles.lot_variation) throw new Error(`${ingredient.name} has no lot-variation profile.`);
    result.push(["lot_variation", "lot_variation", profiles.lot_variation]);
    return result;
  }

  function resolveLotBounds(ingredient, selection) {
    const selected = selectedProfiles(ingredient, selection);
    const compounds = Object.fromEntries((ingredient.baseline_compounds || []).map((item) => [
      item.compound_id,
      [Number(item.amount_eu_range.minimum), Number(item.amount_eu_range.maximum)],
    ]));
    const moisture = [Number(ingredient.baseline_moisture_fraction.minimum), Number(ingredient.baseline_moisture_fraction.maximum)];
    const mass = [Number(ingredient.matrix.base_mass_g_range.minimum), Number(ingredient.matrix.base_mass_g_range.maximum)];
    const price = [Number(ingredient.commercial.base_price), Number(ingredient.commercial.base_price)];
    for (const [, , profile] of selected) {
      for (const [compoundId, multiplier] of Object.entries(profile.compound_multipliers || {})) {
        compounds[compoundId][0] *= Number(multiplier.minimum);
        compounds[compoundId][1] *= Number(multiplier.maximum);
      }
      if (profile.moisture_fraction_add) {
        moisture[0] += Number(profile.moisture_fraction_add.minimum);
        moisture[1] += Number(profile.moisture_fraction_add.maximum);
      }
      if (profile.mass_multiplier) {
        mass[0] *= Number(profile.mass_multiplier.minimum);
        mass[1] *= Number(profile.mass_multiplier.maximum);
      }
      if (profile.price_multiplier) {
        price[0] *= Number(profile.price_multiplier.minimum);
        price[1] *= Number(profile.price_multiplier.maximum);
      }
    }
    const range = (values) => ({ minimum: rounded(values[0]), maximum: rounded(values[1]) });
    return {
      actual_compounds: Object.fromEntries(Object.keys(compounds).sort().map((id) => [id, range(compounds[id])])),
      moisture_fraction: range(moisture),
      mass_g: range(mass),
      unit_price: range(price),
    };
  }

  function generateLot(ingredient, selection) {
    const seed = Number(selection.seed);
    if (!Number.isSafeInteger(seed)) throw new Error("Lot seed must be a safe integer.");
    const ingredientId = ingredient?.id;
    if (!ingredientId) throw new Error("Ingredient definition requires an ID.");
    const selected = selectedProfiles(ingredient, selection);
    const compounds = {};
    for (const item of [...(ingredient.baseline_compounds || [])].sort((a, b) => a.compound_id.localeCompare(b.compound_id))) {
      compounds[item.compound_id] = draw(item.amount_eu_range, seed, ingredientId, "baseline", "compound", item.compound_id);
    }
    let moisture = draw(ingredient.baseline_moisture_fraction, seed, ingredientId, "baseline", "moisture_fraction");
    let mass = draw(ingredient.matrix.base_mass_g_range, seed, ingredientId, "baseline", "mass_g");
    const basePrice = Number(ingredient.commercial.base_price);
    let unitPrice = basePrice;
    const attributes = {};
    const visibleTraitIds = new Set(ingredient.baseline_visible_trait_ids || []);
    const appliedModifiers = [];
    for (const [kind, profileId, profile] of selected) {
      const resolved = { kind, profile_id: profileId };
      const compoundValues = {};
      for (const [compoundId, range] of Object.entries(profile.compound_multipliers || {}).sort(([a], [b]) => a.localeCompare(b))) {
        const value = draw(range, seed, ingredientId, kind, profileId, "compound_multiplier", compoundId);
        compounds[compoundId] *= value;
        compoundValues[compoundId] = rounded(value);
      }
      if (Object.keys(compoundValues).length) resolved.compound_multipliers = compoundValues;
      if (profile.moisture_fraction_add) {
        const value = draw(profile.moisture_fraction_add, seed, ingredientId, kind, profileId, "moisture_fraction_add");
        moisture += value;
        resolved.moisture_fraction_add = rounded(value);
      }
      if (profile.mass_multiplier) {
        const value = draw(profile.mass_multiplier, seed, ingredientId, kind, profileId, "mass_multiplier");
        mass *= value;
        resolved.mass_multiplier = rounded(value);
      }
      if (profile.price_multiplier) {
        const value = draw(profile.price_multiplier, seed, ingredientId, kind, profileId, "price_multiplier");
        unitPrice *= value;
        resolved.price_multiplier = rounded(value);
      }
      const attributeValues = {};
      for (const [attributeId, range] of Object.entries(profile.attribute_multipliers || {}).sort(([a], [b]) => a.localeCompare(b))) {
        const value = draw(range, seed, ingredientId, kind, profileId, "attribute_multiplier", attributeId);
        attributes[attributeId] = (attributes[attributeId] || 1) * value;
        attributeValues[attributeId] = rounded(value);
      }
      if (Object.keys(attributeValues).length) resolved.attribute_multipliers = attributeValues;
      const traits = [...(profile.visible_trait_ids || [])].sort();
      traits.forEach((id) => visibleTraitIds.add(id));
      if (traits.length) resolved.visible_trait_ids = traits;
      appliedModifiers.push(resolved);
    }
    if (moisture < 0 || moisture > 1 || mass <= 0 || unitPrice < 0 || Object.values(compounds).some((value) => value < 0)) {
      throw new Error("Resolved lot contains an invalid physical value.");
    }
    const observations = Object.fromEntries((ingredient.observations || []).map((item) => [item.id, item.text]));
    const context = {
      generator_version: LOT_GENERATOR_VERSION,
      grade_id: selection.gradeId,
      ingredient_id: ingredientId,
      region_id: selection.regionId,
      season_id: selection.seasonId,
      seed,
      supplier_id: selection.supplierId,
    };
    const lotDigest = sha256(JSON.stringify(context));
    return {
      lot_id: `lot_${ingredientId}_${lotDigest.slice(0, 16)}`,
      ingredient_id: ingredientId,
      seed,
      source: {
        region_id: selection.regionId,
        season_id: selection.seasonId,
        supplier_id: selection.supplierId,
        grade_id: selection.gradeId,
      },
      mass_g: rounded(mass),
      moisture_fraction: rounded(moisture),
      actual_compounds: Object.fromEntries(Object.keys(compounds).sort().map((id) => [id, rounded(compounds[id])])),
      resolved_attributes: Object.fromEntries(Object.keys(attributes).sort().map((id) => [id, rounded(attributes[id])])),
      visible_traits: [...visibleTraitIds].sort().map((id) => ({ id, text: observations[id] })),
      price_inputs: { base_price: rounded(basePrice), resolved_unit_price: rounded(unitPrice) },
      generation: {
        generator_version: LOT_GENERATOR_VERSION,
        modifier_order: [...MODIFIER_ORDER],
        applied_modifiers: appliedModifiers,
        legal_bounds: resolveLotBounds(ingredient, selection),
      },
    };
  }

  return { LOT_GENERATOR_VERSION, MODIFIER_ORDER, sha256, resolveLotBounds, generateLot };
});
