"""Knowledge base for retrieval: ATT&CK techniques, playbooks and IOCs as JSON files in knowledge_base/.
Retrieval is a simple keyword-overlap ranking; add documents by editing the JSON files."""
import json
import os
import re
from functools import lru_cache

KB_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "knowledge_base")


def _load(name: str) -> list:
    path = os.path.join(KB_DIR, name)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@lru_cache
def attack() -> list[dict]:
    return _load("attack.json")


@lru_cache
def playbooks() -> list[dict]:
    return _load("playbooks.json")


@lru_cache
def iocs() -> set[str]:
    return {str(x).strip() for x in _load("iocs.json")}


def _words(s: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", s.lower().replace("_", " ")))


def retrieve(query: str, k: int = 3) -> list[dict]:
    q = _words(query)
    docs = attack() + playbooks()
    ranked = sorted(docs, key=lambda d: -len(q & _words(d["title"] + " " + d["text"])))
    return [d for d in ranked[:k] if q & _words(d["title"] + " " + d["text"])]
