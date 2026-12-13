"""Builds answer_v2_colab.ipynb from answer_v2.py."""
import json
from pathlib import Path
here = Path(__file__).parent
code = (here / 'answer_v2.py').read_text()
md = """# SelfGraph Finance: answer accuracy v2 (Colab)

1. **Runtime > Change runtime type > T4 GPU > Save.**
2. **Runtime > Run all.** The first cell asks you to choose `selfgraph-finance-bundle.zip` from your computer.
3. Keep this tab open. It takes about 1 to 1.5 hours. `answers_v2.json` downloads by itself at the end (the last cell downloads it again)."""
upload = """import os, zipfile
os.makedirs('/content/work', exist_ok=True)
if not os.path.exists('/content/work/bundle/candidates.json'):
    from google.colab import files
    up = files.upload()  # choose selfgraph-finance-bundle.zip
    name = next(n for n in up if n.endswith('.zip'))
    zipfile.ZipFile(name).extractall('/content/work/bundle')
print(sorted(os.listdir('/content/work/bundle')))"""
dl = """from google.colab import files
files.download('/content/work/answers_v2.json')"""
cell = lambda t, src: {'cell_type': t, 'metadata': {}, 'source': src.splitlines(True),
                       **({'execution_count': None, 'outputs': []} if t == 'code' else {})}
nb = {'nbformat': 4, 'nbformat_minor': 0,
      'metadata': {'colab': {'provenance': [], 'gpuType': 'T4'}, 'accelerator': 'GPU',
                   'kernelspec': {'name': 'python3', 'display_name': 'Python 3'}, 'language_info': {'name': 'python'}},
      'cells': [cell('markdown', md), cell('code', upload), cell('code', code), cell('code', dl)]}
(here / 'answer_v2_colab.ipynb').write_text(json.dumps(nb, indent=1))
print('wrote answer_v2_colab.ipynb')
