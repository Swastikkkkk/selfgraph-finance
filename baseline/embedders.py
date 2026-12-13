"""Pluggable embedders. Default for the real run is a sentence-transformers model
(free, local). WordLlama is a tiny bundled fallback for machines without Hugging Face access."""
import numpy as np


def get_embedder(spec: str):
    if spec == "wordllama":
        import os, wordllama
        from wordllama import WordLlama
        wl = WordLlama.load(cache_dir=os.path.dirname(wordllama.__file__), disable_download=True)
        return lambda texts: _norm(np.asarray(wl.embed(texts), dtype=np.float32))
    if spec.startswith("st:"):
        from sentence_transformers import SentenceTransformer
        name = spec[3:]
        m = SentenceTransformer(name)
        qprefix = "Represent this sentence for searching relevant passages: " if "bge" in name else ""

        def emb(texts, is_query=False):
            if is_query and qprefix:
                texts = [qprefix + t for t in texts]
            return m.encode(texts, batch_size=64, normalize_embeddings=True, show_progress_bar=True).astype(np.float32)
        emb.supports_query = True
        return emb
    raise ValueError(f"unknown embedder {spec}")


def _norm(x):
    return x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-9)
