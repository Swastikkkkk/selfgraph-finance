"""Graph store selection. Every graph (the catalog and one per filing) is a SelfGraph namespace.

kuzu    (default): embedded, one Kuzu database per graph under --graphs. No server.
hydradb          : one HydraDB node over Bolt, one namespace per graph. Start a node first, e.g.
                   docker run ... ghcr.io/hydra-db/hydradb:latest  (see HydraDB's README), then pass
                   --store hydradb --hydradb-uri bolt://127.0.0.1:7687 --hydradb-token-file .hydradb/auth-token
"""
import os
import re
from pathlib import Path

from selfgraph import HydraDBStore, KuzuStore, SelfGraph


def add_store_args(ap):
    ap.add_argument("--store", choices=["kuzu", "hydradb"], default=os.environ.get("SF_STORE", "kuzu"))
    ap.add_argument("--hydradb-uri", default=os.environ.get("HYDRADB_URI", "bolt://127.0.0.1:7687"))
    ap.add_argument("--hydradb-token-file", default=os.environ.get("HYDRADB_TOKEN_FILE", ".hydradb/auth-token"))


def open_graph(name: str, graphs: Path, a, level: str = "light") -> SelfGraph:
    if a.store == "hydradb":
        token = Path(a.hydradb_token_file).read_text().strip()
        ns = re.sub(r"[^a-z0-9_]+", "_", name.lower())
        return SelfGraph(store=HydraDBStore(a.hydradb_uri, auth=("selfgraph", token)), namespace=ns, level=level)
    return SelfGraph(store=KuzuStore(str(graphs / name), max_db_size=1 << 32), level=level)
