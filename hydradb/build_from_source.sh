#!/usr/bin/env bash
# Build HydraDB's graph-node from its public source (Ubuntu 24.04). Used when the container image is unavailable.
set -euo pipefail
cd "$(dirname "$0")"
sudo apt-get install -y build-essential clang libclang-dev cmake pkg-config libcypher-parser-dev libgraphblas-dev
[ -d hydradb-src ] || git clone --depth 1 https://github.com/hydra-db/hydradb.git hydradb-src
[ -f lagraph/lib/liblagraph.a ] || bash hydradb-src/scripts/install_lagraph.sh "$PWD/lagraph"
(cd hydradb-src && LAGRAPH_LIB_DIR="$PWD/../lagraph/lib" cargo build --release --locked --features server-runtime --bin graph-node)
echo "built hydradb/hydradb-src/target/release/graph-node"
