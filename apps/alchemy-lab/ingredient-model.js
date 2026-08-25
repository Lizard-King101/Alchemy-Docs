(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AlchemyIngredientModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EPS = 1e-9;
  const PREPARATION_FORMS = Object.freeze(["whole", "dried", "crushed"]);

  function finiteNonnegative(value, label) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 0) throw new Error(`${label} must be finite and nonnegative.`);
    return numeric;
  }

  function requireId(value, label) {
    const id = String(value || "");
    if (!/^[a-z][a-z0-9_]*$/.test(id)) throw new Error(`${label} must be a lowercase snake-case ID.`);
    return id;
  }

  function cloneCompounds(compounds, scale = 1) {
    return Object.fromEntries(
      Object.entries(compounds || {})
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([compoundId, amount]) => [
          requireId(compoundId, "Compound ID"),
          finiteNonnegative(amount, `Compound ${compoundId}`) * scale,
        ]),
    );
  }

  function clonePortion(portion) {
    return {
      portionId: portion.portionId,
      lotId: portion.lotId,
      ingredientId: portion.ingredientId,
      massG: portion.massG,
      moistureFraction: portion.moistureFraction,
      compounds: cloneCompounds(portion.compounds),
      preparationForm: portion.preparationForm,
      resolvedAttributes: { ...(portion.resolvedAttributes || {}) },
      visibleTraits: (portion.visibleTraits || []).map((trait) => ({ ...trait })),
      preparationHistory: (portion.preparationHistory || []).map((event) => ({ ...event })),
    };
  }

  function compoundDefinitionsById(compounds) {
    if (Array.isArray(compounds)) {
      return Object.fromEntries(compounds.map((compound) => [compound.id, compound]));
    }
    if (compounds && typeof compounds === "object") return compounds;
    throw new Error("Compound definitions are required for drying.");
  }

  function createLotPortion(lot, portionId, options = {}) {
    if (!lot || typeof lot !== "object") throw new Error("A generated ingredient lot is required.");
    const lotId = requireId(lot.lot_id || lot.lotId, "Lot ID");
    const ingredientId = requireId(lot.ingredient_id || lot.ingredientId, "Ingredient ID");
    const id = requireId(portionId, "Portion ID");
    const massG = finiteNonnegative(lot.mass_g ?? lot.massG, "Lot mass");
    if (massG <= EPS) throw new Error("Lot mass must be positive.");
    const moistureFraction = Number(lot.moisture_fraction ?? lot.moistureFraction);
    if (!Number.isFinite(moistureFraction) || moistureFraction < 0 || moistureFraction > 1) {
      throw new Error("Lot moisture fraction must be within 0..1.");
    }
    const preparationForm = options.preparationForm || "whole";
    if (!PREPARATION_FORMS.includes(preparationForm)) throw new Error(`Unsupported preparation form: ${preparationForm}`);
    return {
      portionId: id,
      lotId,
      ingredientId,
      massG,
      moistureFraction,
      compounds: cloneCompounds(lot.actual_compounds || lot.actualCompounds),
      preparationForm,
      resolvedAttributes: { ...(lot.resolved_attributes || lot.resolvedAttributes || {}) },
      visibleTraits: (lot.visible_traits || lot.visibleTraits || []).map((trait) => ({ ...trait })),
      preparationHistory: [{ type: "created_from_lot", lotId }],
    };
  }

  function dividePortion(portion, firstMassG, firstPortionId, remainderPortionId) {
    const source = clonePortion(portion);
    const firstId = requireId(firstPortionId, "First portion ID");
    const remainderId = requireId(remainderPortionId, "Remainder portion ID");
    if (new Set([source.portionId, firstId, remainderId]).size !== 3) {
      throw new Error("Divided portions require new, unique instance IDs.");
    }
    const requestedMass = finiteNonnegative(firstMassG, "Requested portion mass");
    if (requestedMass <= EPS || requestedMass >= source.massG - EPS) {
      throw new Error("Division mass must leave two positive portions.");
    }
    const firstFraction = requestedMass / source.massG;
    const makeChild = (portionId, fraction) => ({
      ...clonePortion(source),
      portionId,
      massG: source.massG * fraction,
      compounds: cloneCompounds(source.compounds, fraction),
      preparationHistory: [
        ...source.preparationHistory.map((event) => ({ ...event })),
        { type: "divided", parentPortionId: source.portionId, massFraction: fraction },
      ],
    });
    return {
      first: makeChild(firstId, firstFraction),
      remainder: makeChild(remainderId, 1 - firstFraction),
    };
  }

  function dryPortion(portion, ingredient, compounds, options = {}) {
    const source = clonePortion(portion);
    if (!ingredient || ingredient.id !== source.ingredientId) {
      throw new Error("Drying requires the matching ingredient definition.");
    }
    if (source.preparationForm !== "whole") {
      throw new Error(`Only whole portions can be dried; received ${source.preparationForm}.`);
    }
    const driedForm = ingredient.forms?.dried;
    if (!driedForm) throw new Error(`Ingredient ${ingredient.id} does not support drying.`);
    const targetMoistureFraction = Number(options.targetMoistureFraction ?? 0.12);
    if (!Number.isFinite(targetMoistureFraction)
      || targetMoistureFraction < 0
      || targetMoistureFraction >= source.moistureFraction) {
      throw new Error("Target moisture must be finite, nonnegative, and below the current moisture fraction.");
    }
    const lossRecordId = requireId(options.lossRecordId, "Drying loss record ID");
    const definitions = compoundDefinitionsById(compounds);
    const dryMatterMassG = source.massG * (1 - source.moistureFraction);
    const driedMassG = dryMatterMassG / Math.max(EPS, 1 - targetMoistureFraction);
    const moistureMassLostG = source.massG - driedMassG;
    const initialMoistureMassG = source.massG * source.moistureFraction;
    const dryingProgress = clamp01(moistureMassLostG / Math.max(EPS, initialMoistureMassG));
    const baseRetention = clamp01(Number(driedForm.volatile_retention_multiplier ?? 1));
    const retainedCompounds = {};
    const lostCompounds = {};

    for (const [compoundId, amount] of Object.entries(source.compounds).sort(([left], [right]) => left.localeCompare(right))) {
      const definition = definitions[compoundId];
      if (!definition) throw new Error(`Missing compound definition for ${compoundId}.`);
      const volatility = clamp01(Number(definition.physical?.volatility ?? 0));
      const lossFraction = clamp01(dryingProgress * (1 - baseRetention) * (0.25 + 0.75 * volatility));
      const lost = amount * lossFraction;
      retainedCompounds[compoundId] = amount - lost;
      lostCompounds[compoundId] = lost;
    }

    const driedPortion = {
      ...source,
      massG: driedMassG,
      moistureFraction: targetMoistureFraction,
      compounds: retainedCompounds,
      preparationForm: "dried",
      preparationHistory: [
        ...source.preparationHistory,
        {
          type: "dried",
          fromMoistureFraction: source.moistureFraction,
          toMoistureFraction: targetMoistureFraction,
          lossRecordId,
        },
      ],
    };
    return {
      portion: driedPortion,
      lossRecord: {
        id: lossRecordId,
        type: "drying_loss",
        process: "drying",
        sourcePortionId: source.portionId,
        moistureMassLostG,
        compounds: lostCompounds,
        fromMoistureFraction: source.moistureFraction,
        toMoistureFraction: targetMoistureFraction,
      },
    };
  }

  function crushPortion(portion) {
    const source = clonePortion(portion);
    if (source.preparationForm !== "whole") {
      throw new Error(`Only whole portions can be crushed; received ${source.preparationForm}.`);
    }
    source.preparationForm = "crushed";
    source.preparationHistory.push({
      type: "crushed",
      fromPreparationForm: "whole",
    });
    return source;
  }

  function clamp01(value) {
    return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  }

  function setPreparationForm(portion, preparationForm) {
    if (!PREPARATION_FORMS.includes(preparationForm)) throw new Error(`Unsupported preparation form: ${preparationForm}`);
    const source = clonePortion(portion);
    if (source.preparationForm === preparationForm) return source;
    if (preparationForm === "crushed") return crushPortion(source);
    if (preparationForm === "dried") {
      throw new Error("Drying requires dryPortion so moisture and compound losses are recorded explicitly.");
    }
    throw new Error(`Preparation cannot be reversed from ${source.preparationForm} to ${preparationForm}.`);
  }

  function portionCompoundTotal(portion) {
    return Object.values(portion.compounds || {}).reduce(
      (total, amount) => total + finiteNonnegative(amount, "Portion compound amount"),
      0,
    );
  }

  return {
    PREPARATION_FORMS,
    createLotPortion,
    dividePortion,
    dryPortion,
    crushPortion,
    setPreparationForm,
    portionCompoundTotal,
  };
});
