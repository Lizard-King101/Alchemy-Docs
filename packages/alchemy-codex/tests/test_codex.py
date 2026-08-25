import copy
import hashlib
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from codex_lib import (
    analyze,
    build_all,
    debug_bundle,
    load_codex,
    runtime_bundle,
    source_manifest,
    validate_codex,
)
from lot_generator import MODIFIER_ORDER, generate_lot, normalized_lot_json, resolve_lot_bounds

class CodexTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.codex = load_codex()

    def test_expected_stage_two_counts(self):
        self.assertEqual(len(self.codex.compounds), 40)
        self.assertEqual(len(self.codex.reactions), 36)
        self.assertEqual(len(self.codex.ingredients), 4)

    def test_codex_validates(self):
        errors, _ = validate_codex(self.codex)
        self.assertEqual(errors, [])

    def test_no_orphans_or_unreachable_compounds(self):
        result = analyze(self.codex)
        self.assertEqual(result['orphans'], [])
        self.assertEqual(result['unreachable'], [])

    def test_compiler_is_deterministic(self):
        a = json.dumps(debug_bundle(self.codex), sort_keys=True, separators=(',', ':')).encode()
        b = json.dumps(debug_bundle(load_codex()), sort_keys=True, separators=(',', ':')).encode()
        self.assertEqual(hashlib.sha256(a).hexdigest(), hashlib.sha256(b).hexdigest())

    def test_standalone_graph_is_generated(self):
        build_all()
        standalone = ROOT / 'generated' / 'reaction-map-standalone.html'
        text = standalone.read_text(encoding='utf-8')
        self.assertIn('window.CODEX_GRAPH_DATA', text)
        self.assertIn('<style>', text)
        self.assertNotIn('src="reaction-map.js"', text)
        self.assertNotIn('href="reaction-map.css"', text)

    def test_unknown_compound_reference_fails(self):
        broken = copy.deepcopy(self.codex)
        broken.reactions[0]['reactants'][0]['compound_id'] = 'does_not_exist'
        errors, _ = validate_codex(broken)
        self.assertTrue(any('unknown compound does_not_exist' in e for e in errors))

    def test_emberic_acid_is_a_real_competition_point(self):
        consumers = [r['id'] for r in self.codex.reactions if any(p['compound_id']=='emberic_acid' for p in r['reactants'])]
        self.assertGreaterEqual(len(consumers), 4)

    def test_ingredient_bundles_are_full_in_debug_and_lean_at_runtime(self):
        debug = debug_bundle(self.codex)
        runtime = runtime_bundle(self.codex)
        self.assertEqual([i['id'] for i in debug['ingredients']], ['bloodroot', 'emberroot', 'moonflower', 'silver_moss'])
        self.assertIn('authoring_notes', debug['ingredients'][0])
        self.assertNotIn('authoring_notes', runtime['ingredients'][0])
        self.assertEqual(runtime['meta']['ingredient_schema_version'], '0.1.0')
        self.assertEqual(runtime['meta']['lot_generator_version'], '0.1.0')
        self.assertEqual(runtime['meta']['save_schema_version'], '0.1.0')
        self.assertEqual(runtime['meta']['offline_step_policy_version'], '0.1.0')

    def test_ingredient_source_files_are_manifested(self):
        paths = {entry['path'].replace('\\', '/') for entry in source_manifest(self.codex)['files']}
        self.assertEqual(
            {path for path in paths if path.startswith('data/ingredients/')},
            {
                'data/ingredients/bloodroot.yaml',
                'data/ingredients/emberroot.yaml',
                'data/ingredients/moonflower.yaml',
                'data/ingredients/silver_moss.yaml',
            },
        )

    def test_unknown_ingredient_compound_reference_fails(self):
        broken = copy.deepcopy(self.codex)
        broken.ingredients[0]['baseline_compounds'][0]['compound_id'] = 'does_not_exist'
        errors, _ = validate_codex(broken)
        self.assertTrue(any('ingredient bloodroot references unknown compound does_not_exist' in e for e in errors))

    def test_duplicate_ingredient_id_fails(self):
        broken = copy.deepcopy(self.codex)
        broken.ingredients.append(copy.deepcopy(broken.ingredients[0]))
        errors, _ = validate_codex(broken)
        self.assertTrue(any('duplicate ingredient IDs: bloodroot' in e for e in errors))

    def test_invalid_ingredient_ranges_fail(self):
        negative = copy.deepcopy(self.codex)
        negative.ingredients[0]['baseline_compounds'][0]['amount_eu_range']['minimum'] = -1
        errors, _ = validate_codex(negative)
        self.assertTrue(any('ingredient bloodroot' in e and 'minimum' in e for e in errors))

        reversed_range = copy.deepcopy(self.codex)
        amount_range = reversed_range.ingredients[0]['baseline_compounds'][0]['amount_eu_range']
        amount_range['minimum'], amount_range['maximum'] = 3, 2
        errors, _ = validate_codex(reversed_range)
        self.assertTrue(any('range minimum exceeds maximum' in e for e in errors))

    def _moonflower(self):
        return next(item for item in self.codex.ingredients if item['id'] == 'moonflower')

    def _moonflower_lot(self, seed=482913, season_id='wet'):
        return generate_lot(
            self._moonflower(),
            region_id='northern_marsh',
            season_id=season_id,
            supplier_id='old_marta',
            grade_id='common',
            seed=seed,
        )

    def test_lot_generation_is_deterministic_and_serializable(self):
        first = self._moonflower_lot()
        second = self._moonflower_lot()
        self.assertEqual(normalized_lot_json(first), normalized_lot_json(second))
        restored = json.loads(normalized_lot_json(first))
        self.assertEqual(restored['actual_compounds'], first['actual_compounds'])
        self.assertEqual(restored['generation']['generator_version'], '0.1.0')
        self.assertEqual(restored['generation']['modifier_order'], list(MODIFIER_ORDER))

    def test_different_lot_seed_changes_bounded_output(self):
        first = self._moonflower_lot(seed=482913)
        second = self._moonflower_lot(seed=482914)
        compared = ('actual_compounds', 'mass_g', 'moisture_fraction')
        self.assertTrue(any(first[key] != second[key] for key in compared))

    def test_wet_and_dry_moonflower_have_directional_differences(self):
        wet = self._moonflower_lot(season_id='wet')
        dry = self._moonflower_lot(season_id='dry')
        self.assertGreater(wet['moisture_fraction'], dry['moisture_fraction'])
        self.assertGreater(wet['actual_compounds']['veiloside'], dry['actual_compounds']['veiloside'])
        self.assertIn('wet_dark_petals', {trait['id'] for trait in wet['visible_traits']})
        self.assertIn('dry_brittle_petals', {trait['id'] for trait in dry['visible_traits']})

    def test_generated_lot_values_stay_inside_resolved_bounds(self):
        ingredient = self._moonflower()
        lot = self._moonflower_lot()
        bounds = resolve_lot_bounds(
            ingredient,
            region_id='northern_marsh',
            season_id='wet',
            supplier_id='old_marta',
            grade_id='common',
        )
        for compound_id, amount in lot['actual_compounds'].items():
            self.assertGreaterEqual(amount, bounds['actual_compounds'][compound_id]['minimum'])
            self.assertLessEqual(amount, bounds['actual_compounds'][compound_id]['maximum'])
            self.assertGreaterEqual(amount, 0)
        for field in ('mass_g', 'moisture_fraction'):
            self.assertGreaterEqual(lot[field], bounds[field]['minimum'])
            self.assertLessEqual(lot[field], bounds[field]['maximum'])

    def test_lot_generation_does_not_depend_on_definition_order(self):
        original = self._moonflower()
        reordered = copy.deepcopy(original)
        reordered['baseline_compounds'].reverse()
        reordered['observations'].reverse()
        profiles = reordered['variation_profiles']
        for group_name in ('regions', 'seasons', 'suppliers', 'grades'):
            profiles[group_name] = dict(reversed(list(profiles[group_name].items())))
            for profile in profiles[group_name].values():
                if 'compound_multipliers' in profile:
                    profile['compound_multipliers'] = dict(reversed(list(profile['compound_multipliers'].items())))
        self.assertEqual(
            normalized_lot_json(generate_lot(
                original, region_id='northern_marsh', season_id='wet',
                supplier_id='old_marta', grade_id='common', seed=482913,
            )),
            normalized_lot_json(generate_lot(
                reordered, region_id='northern_marsh', season_id='wet',
                supplier_id='old_marta', grade_id='common', seed=482913,
            )),
        )

    def test_generated_ingredient_outputs_exist(self):
        build_all()
        summary = ROOT / 'generated' / 'ingredient-summary.md'
        fixture = ROOT / 'generated' / 'fixtures' / 'moonflower_wet_common_seed_482913.json'
        self.assertIn('## Moonflower (`moonflower`)', summary.read_text(encoding='utf-8'))
        lot = json.loads(fixture.read_text(encoding='utf-8'))
        self.assertEqual(lot, self._moonflower_lot())

if __name__ == '__main__':
    unittest.main()
