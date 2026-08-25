#!/usr/bin/env python3
import json
from codex_lib import ROOT, graph_data, load_codex, mermaid_graph
codex=load_codex(); out=ROOT/'generated'; out.mkdir(exist_ok=True)
data=graph_data(codex)
(out/'reaction-map.mmd').write_text(mermaid_graph(codex),encoding='utf-8')
(out/'reaction-map-data.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
(out/'reaction-map-data.js').write_text('window.CODEX_GRAPH_DATA = '+json.dumps(data,ensure_ascii=False)+';\n',encoding='utf-8')
for name in ['reaction-map.html','reaction-map.js','reaction-map.css']:
    (out/name).write_bytes((ROOT/'viewer'/name).read_bytes())
print('Generated Mermaid and interactive graph outputs.')
