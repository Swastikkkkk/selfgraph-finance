#!/usr/bin/env bash
# One local HydraDB node (plaintext, dev token) for SelfGraph. Build graph-node first: see hydradb/build_from_source.sh.
cd "$(dirname "$0")"
export CLOUD_PROVIDER=local LOCAL_PATH="$PWD/.hydradb/store"
export GRAPH_NAMESPACE=default GRAPH_ID=default GRAPH_CELL_ID=cell-0 GRAPH_CELLS=cell-0
export GRAPH_NODE_ID=node-0 GRAPH_BOLT_NODE_ADDRESSES=node-0=127.0.0.1:7687
export GRAPH_ADVERTISED_BOLT_ADDR=127.0.0.1:7687
export GRAPH_DATA_CACHE_DIR="$PWD/.hydradb/cache"
export GRAPH_AUTH_TOKEN_FILE="$PWD/.hydradb/auth-token" GRAPH_ALLOW_PLAINTEXT=true
export RUST_MIN_STACK=33554432 GRAPH_USAGE_REPORT_ENABLED=false
mkdir -p .hydradb/store .hydradb/cache
[ -f .hydradb/auth-token ] || { printf '%s\n' local-development-token-32-bytes > .hydradb/auth-token; chmod 600 .hydradb/auth-token; }
exec "${HYDRADB_BIN:-hydradb-src/target/release/graph-node}"
