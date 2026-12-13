"""Graph store selection. Every graph (the catalog and one per filing) is a SelfGraph namespace.

kuzu    (default): embedded, one Kuzu database per graph under --graphs. No server.
hydradb          : one HydraDB node over Bolt, one namespace per graph. Start a node first, e.g.
                   bash hydradb/build_from_source.sh && bash hydradb/run_node.sh (or HydraDB's image), then pass
                   --store hydradb --hydradb-uri bolt://127.0.0.1:7687 --hydradb-token-file .hydradb/auth-token
                   Each graph gets its own HydraDB tenant scope (database `default.scope1.<id>._`), so a filing's
                   lookups stay inside its own graph; --no-hydradb-scopes puts them all in one database.
--filing-store     : put the per-filing page graphs on a different store from the catalog, e.g.
                   --store hydradb --filing-store kuzu runs the routing graph on HydraDB.
"""
import base64
import os
import re
from pathlib import Path

from selfgraph import HydraDBStore, KuzuStore, SelfGraph


class IndexedHydraDBStore(HydraDBStore):
    """HydraDBStore that keeps multi-value lookups on HydraDB's property index.

    HydraDB 0.5 answers `n.prop IN [one value]` from its vertex-property index, but falls back to a full
    vertex scan for a list of several values. SelfGraph's evidence lookup on insert sends such lists, so
    every insert scanned all Evidence nodes of every namespace and the bulk load slowed to a stall.
    This splits the lookup into one indexed query per value, then merges, orders and pages the rows the
    same way the single query would.
    """

    async def match_nodes(self, ns, label, *, equals=None, any_of=None, order_by="id", skip=0, limit=1000, id_gt=None):
        multi = [k for k, v in (any_of or {}).items() if k != "id" and len(list(v)) > 1]
        if len(multi) != 1:
            return await super().match_nodes(ns, label, equals=equals, any_of=any_of, order_by=order_by,
                                              skip=skip, limit=limit, id_gt=id_gt)
        key = multi[0]
        rows, seen = [], set()
        for v in dict.fromkeys(any_of[key]):
            part, off = None, 0
            while part is None or len(part) == 1000:
                part = await super().match_nodes(ns, label, equals=equals, any_of={**any_of, key: [v]},
                                                 order_by=order_by, skip=off, limit=1000, id_gt=id_gt)
                off += len(part)
                for d in part:
                    if d.get("id") not in seen:
                        seen.add(d.get("id"))
                        rows.append(d)
        ob = "id" if order_by == "id" else order_by
        rows.sort(key=lambda d: (d.get(ob) is None, str(d.get(ob))))
        return rows[skip:skip + limit]


def add_store_args(ap):
    ap.add_argument("--store", choices=["kuzu", "hydradb"], default=os.environ.get("SF_STORE", "kuzu"))
    ap.add_argument("--filing-store", choices=["kuzu", "hydradb"], default=os.environ.get("SF_FILING_STORE"),
                    help="store for the per-filing page graphs (default: --store); the catalog always uses --store")
    ap.add_argument("--hydradb-uri", default=os.environ.get("HYDRADB_URI", "bolt://127.0.0.1:7687"))
    ap.add_argument("--hydradb-token-file", default=os.environ.get("HYDRADB_TOKEN_FILE", ".hydradb/auth-token"))
    ap.add_argument("--no-hydradb-scopes", dest="hydradb_scopes", action="store_false",
                    help="put every graph in HydraDB's default database instead of one tenant scope per graph")


def scoped_database(name: str, base: str = "default") -> str:
    """HydraDB's tenant scope for one graph: `{base}.scope1.{tenant}._`, the tenant id in URL-safe base64.
    Each scope is its own graph inside the node, so one filing's lookups never touch another filing's nodes."""
    tenant = base64.urlsafe_b64encode(name.encode()).decode().rstrip("=")
    return f"{base}.scope1.{tenant}._"


def open_graph(name: str, graphs: Path, a, level: str = "light") -> SelfGraph:
    store = (getattr(a, "filing_store", None) or a.store) if name.startswith("filing_") else a.store
    if store == "hydradb":
        token = Path(a.hydradb_token_file).read_text().strip()
        ns = re.sub(r"[^a-z0-9_]+", "_", name.lower())
        db = scoped_database(ns) if getattr(a, "hydradb_scopes", True) else "default"
        return SelfGraph(store=IndexedHydraDBStore(a.hydradb_uri, auth=("selfgraph", token), database=db),
                         namespace=ns, level=level)
    return SelfGraph(store=KuzuStore(str(graphs / name), max_db_size=1 << 32), level=level)
