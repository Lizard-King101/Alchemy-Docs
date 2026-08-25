from __future__ import annotations

import hashlib
import itertools
import json
from collections import Counter, defaultdict, deque
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

import yaml
from jsonschema import Draft202012Validator

from lot_generator import LOT_GENERATOR_VERSION, generate_lot, resolve_lot_bounds

ROOT = Path(__file__).resolve().parents[1]

class CodexError(RuntimeError):
    pass

@dataclass
class Codex:
    version: str
    ingredient_schema_version: str
    lot_generator_version: str
    save_schema_version: str
    offline_step_policy_version: str
    taxonomy: dict[str, Any]
    families: list[dict[str, Any]]
    effects: list[dict[str, Any]]
    processes: list[dict[str, Any]]
    apparatus: list[dict[str, Any]]
    solvents: dict[str, Any]
    compounds: list[dict[str, Any]]
    reactions: list[dict[str, Any]]
    experiments: list[dict[str, Any]]
    ingredients: list[dict[str, Any]]
    source_files: list[Path]


def _read_yaml(path: Path) -> Any:
    try:
        return yaml.safe_load(path.read_text(encoding='utf-8'))
    except Exception as exc:
        raise CodexError(f'Could not parse YAML {path.relative_to(ROOT)}: {exc}') from exc


def _load_wrapped(glob_pattern: str, key: str) -> tuple[list[dict[str, Any]], list[Path]]:
    records: list[dict[str, Any]] = []
    paths = sorted(ROOT.glob(glob_pattern))
    for path in paths:
        doc = _read_yaml(path) or {}
        value = doc.get(key)
        if not isinstance(value, list):
            raise CodexError(f'{path.relative_to(ROOT)} must contain a top-level {key}: list')
        records.extend(value)
    return records, paths


def load_codex() -> Codex:
    constants_path = ROOT / 'contract' / 'constants.yaml'
    taxonomy_path = ROOT / 'contract' / 'taxonomy.yaml'
    families_path = ROOT / 'data' / 'families.yaml'
    effects_path = ROOT / 'data' / 'effects.yaml'
    processes_path = ROOT / 'data' / 'processes.yaml'
    apparatus_path = ROOT / 'data' / 'apparatus.yaml'
    solvents_path = ROOT / 'data' / 'solvents.yaml'
    experiments_path = ROOT / 'data' / 'experiments' / 'topology-experiment-index.yaml'

    constants = _read_yaml(constants_path)
    taxonomy = _read_yaml(taxonomy_path)
    families = _read_yaml(families_path)['families']
    effects = _read_yaml(effects_path)['effects']
    processes = _read_yaml(processes_path)['processes']
    apparatus = _read_yaml(apparatus_path)['apparatus']
    solvents = _read_yaml(solvents_path)
    experiments_doc = _read_yaml(experiments_path)
    compounds, compound_paths = _load_wrapped('data/compounds/*.yaml', 'compounds')
    reactions, reaction_paths = _load_wrapped('data/reactions/*.yaml', 'reactions')
    ingredients, ingredient_paths = _load_wrapped('data/ingredients/*.yaml', 'ingredients')

    source_files = [constants_path,taxonomy_path,families_path,effects_path,processes_path,apparatus_path,solvents_path,experiments_path,*compound_paths,*reaction_paths,*ingredient_paths]
    return Codex(
        version=str(constants['codex_version']),
        ingredient_schema_version=str(constants['ingredient_schema_version']),
        lot_generator_version=str(constants['lot_generator_version']),
        save_schema_version=str(constants['save_schema_version']),
        offline_step_policy_version=str(constants['offline_step_policy_version']), taxonomy=taxonomy,
        families=families, effects=effects, processes=processes,
        apparatus=apparatus, solvents=solvents,
        compounds=compounds, reactions=reactions,
        experiments=experiments_doc.get('experiments', []), ingredients=ingredients,
        source_files=source_files,
    )


def _schema(name: str) -> dict[str, Any]:
    return json.loads((ROOT / 'schemas' / name).read_text(encoding='utf-8'))


def _validate_records(records: Iterable[dict[str, Any]], schema_name: str, label: str, errors: list[str]) -> None:
    validator = Draft202012Validator(_schema(schema_name))
    for record in records:
        rid = record.get('id', '<missing-id>')
        for err in sorted(validator.iter_errors(record), key=lambda e: list(e.path)):
            loc = '.'.join(str(x) for x in err.path) or '<root>'
            errors.append(f'{label} {rid} at {loc}: {err.message}')


def _duplicates(records: list[dict[str, Any]]) -> list[str]:
    counts = Counter(str(x.get('id')) for x in records)
    return sorted(k for k,v in counts.items() if v > 1)


def validate_codex(codex: Codex) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    _validate_records(codex.compounds, 'compound.schema.json', 'compound', errors)
    _validate_records(codex.reactions, 'reaction.schema.json', 'reaction', errors)
    _validate_records(codex.families, 'family.schema.json', 'family', errors)
    _validate_records(codex.effects, 'effect.schema.json', 'effect', errors)
    _validate_records(codex.processes, 'process.schema.json', 'process', errors)
    _validate_records(codex.apparatus, 'apparatus.schema.json', 'apparatus', errors)
    _validate_records(codex.ingredients, 'ingredient.schema.json', 'ingredient', errors)

    solvent_validator = Draft202012Validator(_schema('solvent.schema.json'))
    for err in sorted(solvent_validator.iter_errors(codex.solvents), key=lambda e: list(e.path)):
        errors.append(f'solvents at {".".join(str(x) for x in err.path) or "<root>"}: {err.message}')

    domains = {
        'compound': codex.compounds, 'reaction': codex.reactions, 'family': codex.families,
        'effect': codex.effects, 'process': codex.processes, 'apparatus': codex.apparatus,
        'ingredient': codex.ingredients,
    }
    for label, records in domains.items():
        dups = _duplicates(records)
        if dups: errors.append(f'duplicate {label} IDs: {", ".join(dups)}')

    compound_ids = {x['id'] for x in codex.compounds if 'id' in x}
    family_ids = {x['id'] for x in codex.families if 'id' in x}
    effect_ids = {x['id'] for x in codex.effects if 'id' in x}
    apparatus_ids = {x['id'] for x in codex.apparatus if 'id' in x}
    branch_ids = {x['id'] for x in codex.taxonomy.get('branches', [])}
    capabilities = {cap for a in codex.apparatus for cap in a.get('capabilities', [])}

    if codex.ingredient_schema_version != '0.1.0':
        errors.append(f'unsupported ingredient schema version {codex.ingredient_schema_version}')
    if codex.lot_generator_version != LOT_GENERATOR_VERSION:
        errors.append(
            f'lot generator version {codex.lot_generator_version} does not match implementation {LOT_GENERATOR_VERSION}'
        )
    if codex.save_schema_version != '0.1.0':
        errors.append(f'unsupported save schema version {codex.save_schema_version}')
    if codex.offline_step_policy_version != '0.1.0':
        errors.append(f'unsupported offline-step policy version {codex.offline_step_policy_version}')

    for effect in codex.effects:
        for opposing in effect.get('opposing_effect_ids', []):
            if opposing not in effect_ids:
                errors.append(f'effect {effect["id"]} references unknown opposing effect {opposing}')

    for process in codex.processes:
        if process.get('required_capability') not in capabilities:
            errors.append(f'process {process["id"]} requires capability {process.get("required_capability")} provided by no apparatus')

    for compound in codex.compounds:
        cid = compound.get('id','<missing-id>')
        if compound.get('family_id') not in family_ids:
            errors.append(f'compound {cid} references unknown family {compound.get("family_id")}')
        for branch in compound.get('branch_ids', []):
            if branch not in branch_ids:
                errors.append(f'compound {cid} references unknown branch {branch}')
        for effect_id in compound.get('effects', {}):
            if effect_id not in effect_ids:
                errors.append(f'compound {cid} references unknown effect {effect_id}')
        for aid in compound.get('progression',{}).get('required_apparatus_ids',[]):
            if aid not in apparatus_ids:
                errors.append(f'compound {cid} requires unknown apparatus {aid}')
        affinity = compound.get('phase_affinity',{})
        if all(float(affinity.get(k,0)) >= .80 for k in ('water','ethanol','oil')):
            warnings.append(f'compound {cid} has high affinity for every solvent component; separation value may be weak')
        knowledge = compound.get('knowledge',{})
        if not knowledge.get('observable_traits') and not knowledge.get('instrument_traits'):
            warnings.append(f'compound {cid} has no observation or instrument clue')
        for phase_name, profile in compound.get('solubility',{}).items():
            curve = profile.get('temperature_curve',[])
            temps = [p['temperature_c'] for p in curve]
            if temps != sorted(temps) or len(temps) != len(set(temps)):
                errors.append(f'compound {cid} {phase_name} solubility temperatures must be strictly increasing')
            crystal = profile.get('crystallization')
            if crystal and crystal.get('enabled'):
                seeded = crystal.get('seeded_nucleation_ratio', 1)
                spontaneous = crystal.get('spontaneous_nucleation_ratio', 1)
                if seeded > spontaneous:
                    errors.append(f'compound {cid} seeded nucleation ratio exceeds spontaneous ratio')

    for reaction in codex.reactions:
        rid = reaction.get('id','<missing-id>')
        if reaction.get('branch_id') not in branch_ids:
            errors.append(f'reaction {rid} references unknown branch {reaction.get("branch_id")}')
        for side in ('reactants','products'):
            for part in reaction.get(side,[]):
                ref = part.get('compound_id')
                if ref not in compound_ids:
                    errors.append(f'reaction {rid} {side[:-1]} references unknown compound {ref}')
        for item in reaction.get('catalysts',[]):
            if item.get('compound_id') not in compound_ids:
                errors.append(f'reaction {rid} catalyst references unknown compound {item.get("compound_id")}')
        for item in reaction.get('inhibitors',[]):
            if item.get('compound_id') not in compound_ids:
                errors.append(f'reaction {rid} inhibitor references unknown compound {item.get("compound_id")}')
        for aid in reaction.get('progression',{}).get('required_apparatus_ids',[]):
            if aid not in apparatus_ids:
                errors.append(f'reaction {rid} requires unknown apparatus {aid}')
        tr = reaction.get('conditions',{}).get('temperature_c',{})
        minimum, optimum, maximum = tr.get('minimum'), tr.get('optimum'), tr.get('maximum')
        if minimum is not None and optimum is not None and minimum > optimum:
            errors.append(f'reaction {rid} has minimum temperature above optimum')
        if maximum is not None and optimum is not None and optimum > maximum:
            errors.append(f'reaction {rid} has optimum temperature above maximum')
        if not reaction.get('presentation',{}).get('observation'):
            warnings.append(f'reaction {rid} has no player-observable clue')

    def check_ranges(value: Any, path: str) -> None:
        if isinstance(value, dict):
            if set(value) == {'minimum', 'maximum'}:
                minimum, maximum = value.get('minimum'), value.get('maximum')
                if isinstance(minimum, (int, float)) and isinstance(maximum, (int, float)) and minimum > maximum:
                    errors.append(f'{path} range minimum exceeds maximum')
            for key, child in value.items():
                check_ranges(child, f'{path}.{key}')
        elif isinstance(value, list):
            for index, child in enumerate(value):
                check_ranges(child, f'{path}.{index}')

    ingredient_validator = Draft202012Validator(_schema('ingredient.schema.json'))
    for ingredient in codex.ingredients:
        iid = ingredient.get('id', '<missing-id>')
        # Structural errors were already recorded above. Skip dependent semantic
        # checks for malformed records so validation reports errors instead of
        # crashing on missing or incorrectly typed fields.
        if any(ingredient_validator.iter_errors(ingredient)):
            continue
        check_ranges(ingredient, f'ingredient {iid}')
        baseline_ids = [item.get('compound_id') for item in ingredient.get('baseline_compounds', [])]
        duplicate_compounds = sorted(k for k,v in Counter(baseline_ids).items() if v > 1)
        if duplicate_compounds:
            errors.append(f'ingredient {iid} has duplicate baseline compounds: {", ".join(duplicate_compounds)}')
        for compound_id in baseline_ids:
            if compound_id not in compound_ids:
                errors.append(f'ingredient {iid} references unknown compound {compound_id}')

        matrix = ingredient.get('matrix', {})
        if matrix.get('heat_softening_c', 0) > matrix.get('heat_rupture_c', 0):
            errors.append(f'ingredient {iid} matrix heat softening exceeds rupture temperature')

        observations = ingredient.get('observations', [])
        observation_ids = [item.get('id') for item in observations]
        duplicate_observations = sorted(k for k,v in Counter(observation_ids).items() if v > 1)
        if duplicate_observations:
            errors.append(f'ingredient {iid} has duplicate observation IDs: {", ".join(duplicate_observations)}')
        known_observations = set(observation_ids)
        referenced_traits = set(ingredient.get('baseline_visible_trait_ids', []))
        profiles = ingredient.get('variation_profiles', {})
        baseline_set = set(baseline_ids)
        for group_name in ('regions', 'seasons', 'suppliers', 'grades'):
            for profile_id, profile in profiles.get(group_name, {}).items():
                referenced_traits.update(profile.get('visible_trait_ids', []))
                unknown = set(profile.get('compound_multipliers', {})) - baseline_set
                if unknown:
                    errors.append(
                        f'ingredient {iid} {group_name} profile {profile_id} modifies non-baseline compounds: {sorted(unknown)}'
                    )
        lot_variation = profiles.get('lot_variation', {})
        referenced_traits.update(lot_variation.get('visible_trait_ids', []))
        unknown = set(lot_variation.get('compound_multipliers', {})) - baseline_set
        if unknown:
            errors.append(f'ingredient {iid} lot variation modifies non-baseline compounds: {sorted(unknown)}')
        unknown_traits = sorted(referenced_traits - known_observations)
        if unknown_traits:
            errors.append(f'ingredient {iid} references unknown visible traits: {", ".join(unknown_traits)}')

        region_ids = set(profiles.get('regions', {}))
        unknown_regions = sorted(set(ingredient.get('lore', {}).get('source_regions', [])) - region_ids)
        if unknown_regions:
            errors.append(f'ingredient {iid} lore references missing region profiles: {", ".join(unknown_regions)}')

        profile_groups = [profiles.get(name, {}) for name in ('regions', 'seasons', 'suppliers', 'grades')]
        if all(profile_groups):
            for region_id, season_id, supplier_id, grade_id in itertools.product(
                *(sorted(group) for group in profile_groups)
            ):
                try:
                    bounds = resolve_lot_bounds(
                        ingredient, region_id=region_id, season_id=season_id,
                        supplier_id=supplier_id, grade_id=grade_id,
                    )
                except ValueError as exc:
                    errors.append(f'ingredient {iid} cannot resolve lot bounds: {exc}')
                    break
                moisture = bounds['moisture_fraction']
                if moisture['minimum'] < 0 or moisture['maximum'] > 1:
                    errors.append(
                        f'ingredient {iid} profiles can resolve moisture outside 0..1 '
                        f'({region_id}, {season_id}, {supplier_id}, {grade_id})'
                    )

    component_ids = {c['id'] for c in codex.solvents.get('components',[])}
    for product in codex.solvents.get('products',[]):
        unknown = set(product.get('components',{})) - component_ids
        if unknown: errors.append(f'solvent product {product["id"]} references unknown components: {sorted(unknown)}')
        total = sum(float(v) for v in product.get('components',{}).values())
        if abs(total - 1.0) > 1e-9:
            errors.append(f'solvent product {product["id"]} component fractions sum to {total}, expected 1.0')

    return sorted(set(errors)), sorted(set(warnings))


def topology(codex: Codex) -> dict[str, Any]:
    incoming: dict[str, list[str]] = defaultdict(list)
    outgoing: dict[str, list[str]] = defaultdict(list)
    catalyzes: dict[str, list[str]] = defaultdict(list)
    inhibits: dict[str, list[str]] = defaultdict(list)
    for r in codex.reactions:
        for p in r['reactants']: outgoing[p['compound_id']].append(r['id'])
        for p in r['products']: incoming[p['compound_id']].append(r['id'])
        for p in r.get('catalysts',[]): catalyzes[p['compound_id']].append(r['id'])
        for p in r.get('inhibitors',[]): inhibits[p['compound_id']].append(r['id'])
    return {k:{cid:sorted(v) for cid,v in mapping.items()} for k,mapping in {
        'incoming':incoming,'outgoing':outgoing,'catalyzes':catalyzes,'inhibits':inhibits
    }.items()}


def analyze(codex: Codex) -> dict[str, Any]:
    topo = topology(codex)
    compounds = {c['id']:c for c in codex.compounds}
    reactions = {r['id']:r for r in codex.reactions}
    orphans = []
    dead_ends = []
    sources = []
    for cid,c in compounds.items():
        inc = topo['incoming'].get(cid,[])
        out = topo['outgoing'].get(cid,[])
        cat = topo['catalyzes'].get(cid,[])
        inh = topo['inhibits'].get(cid,[])
        if not (inc or out or cat or inh): orphans.append(cid)
        if c['role'] in {'source','reagent','catalyst'}: sources.append(cid)
        if inc and not out and not cat and c['role'] not in {'waste','product','precipitate'}:
            dead_ends.append(cid)

    reachable = set(sources)
    changed = True
    while changed:
        changed = False
        for r in codex.reactions:
            if all(p['compound_id'] in reachable for p in r['reactants']):
                for p in r['products']:
                    if p['compound_id'] not in reachable:
                        reachable.add(p['compound_id']); changed = True
    unreachable = sorted(set(compounds) - reachable)

    # Directed compound graph for cycle reporting.
    graph: dict[str,set[str]] = defaultdict(set)
    for r in codex.reactions:
        for a in r['reactants']:
            for b in r['products']:
                graph[a['compound_id']].add(b['compound_id'])
    cycles: list[list[str]] = []
    stack: list[str] = []
    state: dict[str,int] = defaultdict(int)
    def dfs(node: str):
        state[node] = 1; stack.append(node)
        for nxt in sorted(graph.get(node,())):
            if state[nxt] == 0: dfs(nxt)
            elif state[nxt] == 1:
                try:
                    idx = stack.index(nxt)
                    cyc = stack[idx:] + [nxt]
                    key = tuple(cyc)
                    if len(cyc) <= 8 and not any(set(c)==set(cyc) for c in cycles): cycles.append(cyc)
                except ValueError: pass
        stack.pop(); state[node] = 2
    for cid in sorted(compounds):
        if state[cid] == 0: dfs(cid)

    reactant_use = Counter()
    for r in codex.reactions:
        for p in r['reactants']: reactant_use[p['compound_id']] += 1
    competition = sorted(((cid,n) for cid,n in reactant_use.items() if n >= 3), key=lambda x:(-x[1],x[0]))

    temp_bands = Counter()
    for r in codex.reactions:
        opt = r.get('conditions',{}).get('temperature_c',{}).get('optimum')
        if opt is None: continue
        band = f'{int(opt//10)*10:02d}-{int(opt//10)*10+9:02d} C'
        temp_bands[band] += 1

    return {
        'counts': {
            'compounds':len(codex.compounds),'reactions':len(codex.reactions),
            'families':len(codex.families),'effects':len(codex.effects),
            'processes':len(codex.processes),'apparatus':len(codex.apparatus),
            'solvent_components':len(codex.solvents.get('components',[])),
            'solvent_products':len(codex.solvents.get('products',[])),
            'ingredients':len(codex.ingredients),
        },
        'orphans':sorted(orphans),'dead_ends':sorted(dead_ends),'unreachable':unreachable,
        'cycles':cycles,'competition':competition,
        'by_branch_compounds':dict(sorted(Counter(b for c in codex.compounds for b in c.get('branch_ids',[])).items())),
        'by_branch_reactions':dict(sorted(Counter(r['branch_id'] for r in codex.reactions).items())),
        'by_tier_compounds':dict(sorted(Counter(c['progression']['minimum_tier'] for c in codex.compounds).items())),
        'by_tier_reactions':dict(sorted(Counter(r['progression']['minimum_tier'] for r in codex.reactions).items())),
        'by_kind':dict(sorted(Counter(r['kind'] for r in codex.reactions).items())),
        'temperature_bands':dict(sorted(temp_bands.items())),
        'topology':topo,
    }


def _sorted_record(record: dict[str, Any]) -> dict[str, Any]:
    # Preserve semantic field order in source; deterministic record order is the essential runtime contract.
    return record


def debug_bundle(codex: Codex) -> dict[str, Any]:
    analysis = analyze(codex)
    topo = analysis.pop('topology')
    return {
        'meta': {'codex_version':codex.version,'schema_version':codex.version,
                 'ingredient_schema_version':codex.ingredient_schema_version,
                 'lot_generator_version':codex.lot_generator_version,
                 'save_schema_version':codex.save_schema_version,
                 'offline_step_policy_version':codex.offline_step_policy_version,'deterministic':True,
                 'maturity_note':'Stage 2 topology. Numeric behavior is provisional unless a record says simulated or higher.'},
        'taxonomy':codex.taxonomy,
        'families':sorted(codex.families,key=lambda x:x['id']),
        'effects':sorted(codex.effects,key=lambda x:x['id']),
        'processes':sorted(codex.processes,key=lambda x:x['id']),
        'apparatus':sorted(codex.apparatus,key=lambda x:x['id']),
        'solvents':codex.solvents,
        'compounds':sorted(codex.compounds,key=lambda x:x['id']),
        'reactions':sorted(codex.reactions,key=lambda x:x['id']),
        'experiments':sorted(codex.experiments,key=lambda x:x['id']),
        'ingredients':sorted(codex.ingredients,key=lambda x:x['id']),
        'topology':topo,
        'analysis':analysis,
    }


def runtime_bundle(codex: Codex) -> dict[str, Any]:
    def slim_compound(c):
        keys = ['id','family_id','role','maturity','branch_ids','tags','phase_affinity','physical','acidity','stability','solubility','effects','progression']
        return {k:c[k] for k in keys if k in c}
    def slim_reaction(r):
        keys = ['id','kind','maturity','branch_id','reactants','products','locus','conditions','kinetics','catalysts','inhibitors','reversible','progression']
        return {k:r[k] for k in keys if k in r}
    def slim_ingredient(ingredient):
        keys = [
            'schema_version','id','name','maturity','progression_tier','lore','matrix',
            'baseline_compounds','baseline_moisture_fraction','forms','variation_profiles',
            'baseline_visible_trait_ids','observations','commercial',
        ]
        result = {k:ingredient[k] for k in keys if k in ingredient}
        result['baseline_compounds'] = sorted(
            result.get('baseline_compounds', []), key=lambda item:item['compound_id']
        )
        profiles = result.get('variation_profiles', {})
        result['variation_profiles'] = {
            group: ({key:profiles[group][key] for key in sorted(profiles[group])}
                    if group != 'lot_variation' else profiles[group])
            for group in ('regions','seasons','suppliers','grades','lot_variation')
            if group in profiles
        }
        result['observations'] = sorted(result.get('observations', []), key=lambda item:item['id'])
        return result
    return {
        'meta': {'codex_version':codex.version,'schema_version':codex.version,
                 'ingredient_schema_version':codex.ingredient_schema_version,
                 'lot_generator_version':codex.lot_generator_version,
                 'save_schema_version':codex.save_schema_version,
                 'offline_step_policy_version':codex.offline_step_policy_version,'deterministic':True},
        'solvents':codex.solvents,
        'apparatus':sorted(codex.apparatus,key=lambda x:x['id']),
        'processes':sorted(codex.processes,key=lambda x:x['id']),
        'compounds':[slim_compound(c) for c in sorted(codex.compounds,key=lambda x:x['id'])],
        'reactions':[slim_reaction(r) for r in sorted(codex.reactions,key=lambda x:x['id'])],
        'ingredients':[slim_ingredient(i) for i in sorted(codex.ingredients,key=lambda x:x['id'])],
    }


def write_json(path: Path, value: Any) -> None:
    path.write_text(json.dumps(value,indent=2,sort_keys=False,ensure_ascii=False)+'\n',encoding='utf-8')


def source_manifest(codex: Codex) -> dict[str, Any]:
    entries=[]
    for path in sorted(codex.source_files):
        raw=path.read_bytes()
        entries.append({'path':str(path.relative_to(ROOT)),'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
    digest=hashlib.sha256(''.join(x['sha256'] for x in entries).encode()).hexdigest()
    return {'codex_version':codex.version,'source_digest':digest,'files':entries}


def ingredient_summary(codex: Codex) -> str:
    lines = [
        '# Alchemy Codex Ingredient Summary', '',
        'This file is generated from ingredient YAML. Authoritative definitions remain under `data/ingredients/`.', '',
        f'**Ingredient schema:** {codex.ingredient_schema_version}  ',
        f'**Lot generator:** {codex.lot_generator_version}  ',
        f'**Ingredients:** {len(codex.ingredients)}', '',
    ]
    for ingredient in sorted(codex.ingredients, key=lambda item:item['name']):
        notes = ingredient['authoring_notes']
        matrix = ingredient['matrix']
        lines += [
            f'## {ingredient["name"]} (`{ingredient["id"]}`)', '',
            f'**Maturity:** {ingredient["maturity"]}  ',
            f'**Progression tier:** {ingredient["progression_tier"]}  ',
            f'**Matrix:** {matrix["type"]} (`{matrix["id"]}`)', '',
            ingredient['lore']['short'], '',
            '### Baseline compounds', '',
        ]
        for item in sorted(ingredient['baseline_compounds'], key=lambda value:value['compound_id']):
            amount = item['amount_eu_range']
            lines.append(f'- `{item["compound_id"]}`: {amount["minimum"]}–{amount["maximum"]} eu')
        lines += ['', '### Variation profiles', '']
        for group_name in ('regions', 'seasons', 'suppliers', 'grades'):
            profile_ids = ', '.join(f'`{key}`' for key in sorted(ingredient['variation_profiles'][group_name]))
            lines.append(f'- {group_name.title()}: {profile_ids}')
        lines += [
            '', '### Design intent', '',
            f'**Intended lesson/route:** {notes["intended_route"]}', '',
            f'**Fair trap:** {notes["fair_trap"]}', '',
            '**Clues:**', '',
            *[f'- {value}' for value in notes['clues']],
            '', '**Alternate products:**', '',
            *[f'- {value}' for value in notes['alternate_products']],
            '', '**Trap solutions:**', '',
            *[f'- {value}' for value in notes['trap_solutions']], '',
        ]
    return '\n'.join(lines)


def audit_markdown(codex: Codex, errors: list[str], warnings: list[str]) -> str:
    a=analyze(codex); lines=[]
    lines += ['# Alchemy Codex Topology Audit','',f'**Codex version:** {codex.version}',
              '**Maturity:** Stage 2 connected topology; numeric rates are provisional.','']
    lines += ['## Exit-gate summary','']
    lines += [f'- Compounds: **{a["counts"]["compounds"]}**',f'- Reactions: **{a["counts"]["reactions"]}**',
              f'- Ingredients: **{a["counts"]["ingredients"]}**',
              f'- Orphan compounds: **{len(a["orphans"])}**',f'- Unreachable compounds: **{len(a["unreachable"])}**',
              f'- Structural/semantic errors: **{len(errors)}**',f'- Design warnings: **{len(warnings)}**','']
    if errors:
        lines += ['## Errors','']+[f'- {x}' for x in errors]+['']
    else:
        lines += ['## Errors','','None. The Codex compiles cleanly.','']
    lines += ['## Design warnings','']
    lines += [f'- {x}' for x in warnings] if warnings else ['None.']
    lines += ['','## Compound distribution by branch','']
    lines += [f'- `{k}`: {v}' for k,v in a['by_branch_compounds'].items()]
    lines += ['','## Reaction distribution by branch','']
    lines += [f'- `{k}`: {v}' for k,v in a['by_branch_reactions'].items()]
    lines += ['','## Reaction kinds','']
    lines += [f'- `{k}`: {v}' for k,v in a['by_kind'].items()]
    lines += ['','## Shared-reactant competition points','']
    lines += [f'- `{cid}` is consumed by {n} reactions.' for cid,n in a['competition']] or ['None.']
    lines += ['','## Temperature-optimum distribution','']
    lines += [f'- {k}: {v} reactions' for k,v in a['temperature_bands'].items()]
    lines += ['','## Intentional cycles','']
    if a['cycles']:
        lines += [f'- {" → ".join(c)}' for c in a['cycles']]
        lines += ['','These cycles are expected for reversible form-swapping and complex release. They remain explicit rather than being hidden engine behavior.']
    else: lines += ['None detected.']
    lines += ['','## Orphans and reachability','']
    lines += [f'- Orphans: {", ".join(a["orphans"]) or "none"}',f'- Unreachable from source/reagent/catalyst records: {", ".join(a["unreachable"]) or "none"}']
    lines += ['','## Stage 2 interpretation','',
              'The graph is structurally connected and supports pathway competition, reversible form changes, catalysts, hidden degradation, oil-interface reactions, crystallization-capable products, precipitation, and terminal waste streams.',
              '', 'Passing this audit does **not** mean rates are balanced. Stage 4 will parameterize and simulate the dream/sleep/oil/crystal vertical slice before other branches are tuned.','']
    return '\n'.join(lines)


def topology_summary(codex: Codex) -> str:
    a=analyze(codex); topo=a['topology']; reactions={r['id']:r for r in codex.reactions}
    lines=['# Alchemy Codex Topology v0.2','',
           'This is the generated human-readable summary of the Stage 2 network. YAML remains the source of truth.','']
    for branch in codex.taxonomy['branches']:
        bid=branch['id']; lines += [f'## {branch["name"]}','',branch['description'],'']
        branch_compounds=[c for c in codex.compounds if bid in c.get('branch_ids',[]) and c['branch_ids'][0]==bid]
        for c in sorted(branch_compounds,key=lambda x:(x['progression']['minimum_tier'],x['name'])):
            cid=c['id']; lines += [f'### {c["name"]} (`{cid}`)','',
                f'**Family:** {c["family_id"]}  \n**Role:** {c["role"]}  \n**Tier:** {c["progression"]["minimum_tier"]}  \n**Maturity:** {c["maturity"]}','',c['description'],'']
            inc=topo['incoming'].get(cid,[]); out=topo['outgoing'].get(cid,[]); cat=topo['catalyzes'].get(cid,[])
            if inc: lines += ['**Produced by:** '+', '.join(f'`{x}`' for x in inc),'']
            if out: lines += ['**Consumed by:** '+', '.join(f'`{x}`' for x in out),'']
            if cat: lines += ['**Catalyzes:** '+', '.join(f'`{x}`' for x in cat),'']
    return '\n'.join(lines)+'\n'


def mermaid_graph(codex: Codex) -> str:
    lines=['flowchart LR']
    branch_classes={b['id']:f'b{i}' for i,b in enumerate(codex.taxonomy['branches'])}
    for c in sorted(codex.compounds,key=lambda x:x['id']):
        label=c['name'].replace('"','\\"')
        lines.append(f'  c_{c["id"]}(["{label}"]):::{branch_classes[c["branch_ids"][0]]}')
    for r in sorted(codex.reactions,key=lambda x:x['id']):
        lines.append(f'  r_{r["id"]}{{"{r["name"]}"}}:::reaction')
        for p in r['reactants']: lines.append(f'  c_{p["compound_id"]} --> r_{r["id"]}')
        for p in r['products']: lines.append(f'  r_{r["id"]} --> c_{p["compound_id"]}')
        for p in r.get('catalysts',[]): lines.append(f'  c_{p["compound_id"]} -. catalyst .-> r_{r["id"]}')
    for i,b in enumerate(codex.taxonomy['branches']):
        lines.append(f'  classDef b{i} fill:{b["color"]},stroke:#222,color:#fff')
    lines.append('  classDef reaction fill:#151922,stroke:#a9b2c3,color:#fff')
    return '\n'.join(lines)+'\n'


def graph_data(codex: Codex) -> dict[str, Any]:
    topo=topology(codex)
    return {
        'meta':{'version':codex.version},'branches':codex.taxonomy['branches'],
        'compounds':[{**{k:c[k] for k in ['id','name','family_id','role','maturity','branch_ids','description','effects','phase_affinity','physical','progression']},
                      'incoming':topo['incoming'].get(c['id'],[]),'outgoing':topo['outgoing'].get(c['id'],[]),'catalyzes':topo['catalyzes'].get(c['id'],[])}
                     for c in sorted(codex.compounds,key=lambda x:x['id'])],
        'reactions':[{k:r[k] for k in ['id','name','kind','maturity','branch_id','description','reactants','products','locus','conditions','catalysts','presentation','progression'] if k in r}
                     for r in sorted(codex.reactions,key=lambda x:x['id'])],
    }


def build_all() -> tuple[Codex,list[str],list[str]]:
    codex=load_codex(); errors,warnings=validate_codex(codex)
    if errors:
        raise CodexError('Validation failed:\n'+'\n'.join(f'- {e}' for e in errors))
    out=ROOT/'generated'; out.mkdir(exist_ok=True)
    write_json(out/'chemistry.debug.json',debug_bundle(codex))
    write_json(out/'chemistry.runtime.json',runtime_bundle(codex))
    write_json(out/'build-manifest.json',source_manifest(codex))
    (out/'ingredient-summary.md').write_text(ingredient_summary(codex),encoding='utf-8')
    (out/'chemistry-audit.md').write_text(audit_markdown(codex,errors,warnings),encoding='utf-8')
    (out/'topology-summary.md').write_text(topology_summary(codex),encoding='utf-8')
    (out/'reaction-map.mmd').write_text(mermaid_graph(codex),encoding='utf-8')
    write_json(out/'reaction-map-data.json',graph_data(codex))
    fixtures = out/'fixtures'; fixtures.mkdir(exist_ok=True)
    moonflower = next(item for item in codex.ingredients if item['id'] == 'moonflower')
    write_json(
        fixtures/'moonflower_wet_common_seed_482913.json',
        generate_lot(
            moonflower, region_id='northern_marsh', season_id='wet',
            supplier_id='old_marta', grade_id='common', seed=482913,
        ),
    )
    # Data-as-JS allows local file opening without fetch/CORS.
    (out/'reaction-map-data.js').write_text('window.CODEX_GRAPH_DATA = '+json.dumps(graph_data(codex),ensure_ascii=False)+';\n',encoding='utf-8')
    for name in ['reaction-map.html','reaction-map.js','reaction-map.css']:
        (out/name).write_bytes((ROOT/'viewer'/name).read_bytes())

    # Standalone build keeps the graph directly shareable as one file while the
    # split build remains easier to edit and inspect in the repository.
    html=(ROOT/'viewer'/'reaction-map.html').read_text(encoding='utf-8')
    css=(ROOT/'viewer'/'reaction-map.css').read_text(encoding='utf-8')
    js=(ROOT/'viewer'/'reaction-map.js').read_text(encoding='utf-8')
    data_js='window.CODEX_GRAPH_DATA = '+json.dumps(graph_data(codex),ensure_ascii=False).replace('</script>', '<' + '\\/' + 'script>')+';'
    html=html.replace('<link rel="stylesheet" href="reaction-map.css">',f'<style>\n{css}\n</style>')
    html=html.replace('<script src="reaction-map-data.js"></script>',f'<script>\n{data_js}\n</script>')
    html=html.replace('<script src="reaction-map.js"></script>',f'<script>\n{js}\n</script>')
    (out/'reaction-map-standalone.html').write_text(html,encoding='utf-8')
    return codex,errors,warnings
