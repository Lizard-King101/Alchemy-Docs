# Alchemy Codex Topology v0.2

This is the generated human-readable summary of the Stage 2 network. YAML remains the source of truth.

## Dream & Sleep

Sedation, dreaming, veil chemistry, lucid products, and silent thermal failures.

### Somnine (`somnine`)

**Family:** alkaloid  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A pale sedative alkaloid that works well at gentle temperatures but quietly denatures when overheated.

**Produced by:** `liberate_somnine`

**Consumed by:** `denature_somnine`, `form_somnate`

### Veiloside (`veiloside`)

**Family:** glycoside  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A yellow, mostly inactive veil precursor that releases Veiline only in a sufficiently water-rich heated phase.

**Consumed by:** `hydrolyze_veiloside`

### Argent Resin (`argent_resin`)

**Family:** resin  
**Role:** catalyst  
**Tier:** 1  
**Maturity:** connected

A silver catalytic resin that lowers the effective barrier for veil and interface reactions without being consumed.

**Consumed by:** `oxidize_argent_resin`

**Catalyzes:** `form_aetherveil`, `form_oneirite`

### Emberic Acid (`emberic_acid`)

**Family:** organic_acid  
**Role:** reagent  
**Tier:** 1  
**Maturity:** connected

A warm orange acid that competes across sedative, dream, and stimulant pathways and can be neutralized by Calx.

**Consumed by:** `form_oneirite`, `form_somnate`, `form_vigilate`, `neutralize_emberic_acid`

**Catalyzes:** `remobilize_mordate`

### Oneirite (`oneirite`)

**Family:** veil_compound  
**Role:** active  
**Tier:** 1  
**Maturity:** connected

A vivid lucid-dream compound produced when Veiline captures Emberic Acid inside the polar phase.

**Produced by:** `dissolve_dreamglass`, `form_oneirite`

**Consumed by:** `degrade_oneirite`, `form_dreamglass`

### Somnalene (`somnalene`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A weak, nauseating denaturation product whose color remains dangerously similar to Somnine.

**Produced by:** `denature_somnine`

### Umbrol (`umbrol`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A dark indigo veil breakdown product that preserves vivid visions while replacing control with confusion and toxicity.

**Produced by:** `break_aetherveil`, `degrade_oneirite`, `degrade_veiline`

### Veiline (`veiline`)

**Family:** veil_compound  
**Role:** intermediate  
**Tier:** 1  
**Maturity:** connected

A violet dream-active intermediate released from Veiloside and redirected by acids, catalysts, oil contact, or heat.

**Produced by:** `hydrolyze_veiloside`

**Consumed by:** `degrade_veiline`, `form_aetherveil`, `form_oneirite`

### Dreamglass (`dreamglass`)

**Family:** crystalline_product  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

A stable violet crystalline complex of Oneirite and Lunal Salt, suited to long-duration dream preparations.

**Produced by:** `form_dreamglass`

**Consumed by:** `dissolve_dreamglass`

### Lunal Salt (`lunal_salt`)

**Family:** mineral_salt  
**Role:** reagent  
**Tier:** 2  
**Maturity:** connected

A pale mineral salt whose hot-water solubility collapses during cooling or strong-spirit addition.

**Produced by:** `dissolve_dreamglass`

**Consumed by:** `form_dreamglass`

### Somnate (`somnate`)

**Family:** complex  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

The water-favoring Emberic salt of Somnine, with faster onset and shorter duration than the free alkaloid.

**Produced by:** `form_somnate`

**Consumed by:** `liberate_somnine`

### Aetherol (`aetherol`)

**Family:** volatile_essence  
**Role:** source  
**Tier:** 3  
**Maturity:** connected

A highly volatile cyan essence that favors spirit and oil and can carry veil chemistry across a liquid interface.

**Produced by:** `break_aetherveil`

**Consumed by:** `form_aetherveil`

### Aetherveil (`aetherveil`)

**Family:** veil_compound  
**Role:** active  
**Tier:** 3  
**Maturity:** connected

An oil-favoring, volatile veil product with rapid dream onset and a narrow stability window.

**Produced by:** `form_aetherveil`

**Consumed by:** `break_aetherveil`

## Healing & Preservation

Water activation, restorative actives, stabilizing salts, and oil-bound delivery.

### Vitae Glycoside (`vitae_glycoside`)

**Family:** glycoside  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A muted green restorative precursor that releases Vitaene through water-assisted heating.

**Consumed by:** `hydrolyze_vitae_glycoside`

### Bitter Ash (`bitter_ash`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A brown scorched residue produced by destroyed restorative or cooling actives.

**Produced by:** `degrade_frostaline`, `scorch_vitaene`

### Vitaene (`vitaene`)

**Family:** vital_compound  
**Role:** active  
**Tier:** 1  
**Maturity:** connected

A vivid restorative active that can be stabilized in water or deliberately transferred into oil as an ester.

**Produced by:** `hydrolyze_vitae_glycoside`, `hydrolyze_viteryl_ester`, `release_vitaene_from_vitacline`

**Consumed by:** `form_vitacline`, `form_viteryl_ester`, `scorch_vitaene`

### Azure Salt (`azure_salt`)

**Family:** mineral_salt  
**Role:** reagent  
**Tier:** 2  
**Maturity:** connected

A pale blue stabilizing salt used to form durable restorative and cooling complexes.

**Produced by:** `degrade_frostaline`, `release_mentharin_from_frostaline`, `release_vitaene_from_vitacline`

**Consumed by:** `form_frostaline`, `form_vitacline`

### Vitacline (`vitacline`)

**Family:** complex  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

A blue-green Vitaene complex with reduced immediate potency but much greater storage stability.

**Produced by:** `form_vitacline`

**Consumed by:** `release_vitaene_from_vitacline`

### Brume Resin (`brume_resin`)

**Family:** resin  
**Role:** catalyst  
**Tier:** 3  
**Maturity:** connected

An opalescent emulsifying resin that dramatically increases oil-polar contact and makes later funnel separation difficult.

**Consumed by:** `char_brume_resin`

**Catalyzes:** `form_aetherveil`, `form_viteryl_ester`

### Oleic Resin (`oleic_resin`)

**Family:** resin  
**Role:** reagent  
**Tier:** 3  
**Maturity:** connected

A golden reactive carrier resin that binds Vitaene into an oil-soluble slow-delivery ester.

**Produced by:** `hydrolyze_viteryl_ester`

**Consumed by:** `char_oleic_resin`, `form_viteryl_ester`

### Viteryl Ester (`viteryl_ester`)

**Family:** ester  
**Role:** product  
**Tier:** 3  
**Maturity:** connected

An oil-soluble restorative ester with slow onset, long duration, and excellent topical delivery.

**Produced by:** `form_viteryl_ester`

**Consumed by:** `hydrolyze_viteryl_ester`

## Stimulation & Volatiles

Stimulants, warming essences, cooling volatiles, oxidation, and fraction-sensitive products.

### Mentharin (`mentharin`)

**Family:** volatile_essence  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A cyan cooling essence with strong anti-nausea activity and high volatility.

**Produced by:** `release_mentharin_from_frostaline`

**Consumed by:** `form_frostaline`

### Pyrrhol (`pyrrhol`)

**Family:** volatile_essence  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A warm orange volatile essence that aids circulation but forms Acrylene under hot oxygen-rich mixing.

**Consumed by:** `char_pyrrhol`, `form_acrylene`

### Vigilene (`vigilene`)

**Family:** alkaloid  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A robust yellow stimulant that can remain free, form a fast salt, or oxidize with warming essence into Acrylene.

**Produced by:** `liberate_vigilene`

**Consumed by:** `form_acrylene`, `form_vigilate`

### Acrylene (`acrylene`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 2  
**Maturity:** connected

A harsh amber oxidation product that overstimulates without providing useful endurance.

**Produced by:** `degrade_vigilate`, `form_acrylene`

### Frostaline (`frostaline`)

**Family:** crystalline_product  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

A pale crystalline complex of Mentharin and Azure Salt that trades rapid cooling for stability and duration.

**Produced by:** `form_frostaline`

**Consumed by:** `degrade_frostaline`, `release_mentharin_from_frostaline`

### Vigilate (`vigilate`)

**Family:** complex  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

The water-favoring Emberic salt of Vigilene, prized for fast onset but prone to jitters and oxidative failure.

**Produced by:** `form_vigilate`

**Consumed by:** `degrade_vigilate`, `liberate_vigilene`

## Analgesia & Toxins

Pain relief, acid/base form swapping, toxin precipitation, and hidden hazardous breakdown.

### Dolorine (`dolorine`)

**Family:** alkaloid  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A nearly colorless oil-favoring analgesic with slow onset and long duration.

**Produced by:** `liberate_dolorine`

**Consumed by:** `degrade_dolorine`, `form_dolorate`

### Mordrine (`mordrine`)

**Family:** alkaloid  
**Role:** source  
**Tier:** 0  
**Maturity:** connected

A potent, nearly colorless toxin that follows spirit and oil unless bound into insoluble Mordate.

**Produced by:** `remobilize_mordate`

**Consumed by:** `precipitate_mordate`

### Nocylene (`nocylene`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A visually quiet Dolorine breakdown product that reduces analgesia while increasing nausea and toxicity.

**Produced by:** `degrade_dolorine`

### Thornic Acid (`thornic_acid`)

**Family:** organic_acid  
**Role:** reagent  
**Tier:** 1  
**Maturity:** connected

A rose-tinted acid used for fast analgesic salts and as a mild esterification catalyst.

**Consumed by:** `form_dolorate`, `neutralize_thornic_acid`

**Catalyzes:** `form_viteryl_ester`

### Calx (`calx`)

**Family:** mineral_salt  
**Role:** reagent  
**Tier:** 2  
**Maturity:** connected

A basic white mineral reagent that liberates free alkaloids from acid salts and neutralizes spare acids.

**Consumed by:** `liberate_dolorine`, `liberate_somnine`, `liberate_vigilene`, `neutralize_emberic_acid`, `neutralize_thornic_acid`

**Catalyzes:** `hydrolyze_viteryl_ester`

### Dolorate (`dolorate`)

**Family:** complex  
**Role:** product  
**Tier:** 2  
**Maturity:** connected

The polar Thornic salt of Dolorine, with rapid onset and reduced duration.

**Produced by:** `form_dolorate`

**Consumed by:** `liberate_dolorine`

### Mordate (`mordate`)

**Family:** precipitate  
**Role:** precipitate  
**Tier:** 2  
**Maturity:** connected

A pale insoluble toxin-binding product that is mostly inert but can remobilize under strong acidity.

**Produced by:** `precipitate_mordate`

**Consumed by:** `remobilize_mordate`

### Verdant Salt (`verdant_salt`)

**Family:** mineral_salt  
**Role:** reagent  
**Tier:** 2  
**Maturity:** connected

A water-favoring green salt that converts Mordrine into filterable Mordate.

**Produced by:** `remobilize_mordate`

**Consumed by:** `precipitate_mordate`

## Shared Reagents & Wastes

Catalysts, acids, bases, mineral salts, common byproducts, and terminal waste streams.

### Saccharum (`saccharum`)

**Family:** inert_byproduct  
**Role:** product  
**Tier:** 0  
**Maturity:** connected

A clear sugar-like hydrolysis byproduct that can concentrate and caramelize under harsh heating.

**Produced by:** `hydrolyze_veiloside`, `hydrolyze_vitae_glycoside`

**Consumed by:** `caramelize_saccharum`

### Caramelum (`caramelum`)

**Family:** inert_byproduct  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A brown concentrated sugar product that changes taste and color without necessarily destroying the desired active.

**Produced by:** `caramelize_saccharum`

### Grey Resin (`grey_resin`)

**Family:** degradation_product  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

An inactive oxidized form of Argent Resin that settles as dull grey particulate.

**Produced by:** `oxidize_argent_resin`

### Resin Tar (`resin_tar`)

**Family:** inert_byproduct  
**Role:** waste  
**Tier:** 1  
**Maturity:** connected

A dark insoluble char produced by overheated resins and volatile oils.

**Produced by:** `char_brume_resin`, `char_oleic_resin`, `char_pyrrhol`

### Calxate (`calxate`)

**Family:** inert_byproduct  
**Role:** waste  
**Tier:** 2  
**Maturity:** connected

A mostly inert neutralization salt produced when Calx captures free or bound organic acid.

**Produced by:** `liberate_dolorine`, `liberate_somnine`, `liberate_vigilene`, `neutralize_emberic_acid`, `neutralize_thornic_acid`

