"""RAG (Retrieval-Augmented Generation) for Vietnamese food knowledge base."""

import json
from pathlib import Path
from typing import List, Dict

_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "vietnamese_dishes.json"
_dishes: List[Dict] = []


def _load_db() -> List[Dict]:
    global _dishes
    if not _dishes:
        with open(_DB_PATH, encoding="utf-8") as f:
            _dishes = json.load(f).get("dishes", [])
    return _dishes


def _normalize(text: str) -> str:
    return text.lower().strip()


def _score_dish(dish: Dict, query_words: List[str]) -> int:
    name = _normalize(dish.get("name", ""))
    name_en = _normalize(dish.get("name_en", ""))
    tags = " ".join(dish.get("tags", []))
    description = _normalize(dish.get("description", ""))
    ingredients = " ".join(dish.get("ingredients", []))
    searchable = _normalize(f"{name} {name_en} {tags} {description} {ingredients}")

    score = 0
    for word in query_words:
        if len(word) < 2:
            continue
        if word in name or word in name_en:
            score += 4  # Strong match: dish name
        elif word in tags:
            score += 3  # Good match: tags
        elif word in searchable:
            score += 1  # Weak match: description/ingredients
    return score


def retrieve_relevant_dishes(query: str, top_k: int = 2) -> List[Dict]:
    """Find the most relevant dishes for a given query string."""
    dishes = _load_db()
    words = [w for w in _normalize(query).split() if len(w) >= 2]
    if not words:
        return []

    scored = [(dish, _score_dish(dish, words)) for dish in dishes]
    scored.sort(key=lambda x: x[1], reverse=True)
    return [dish for dish, score in scored[:top_k] if score > 0]


def format_dishes_for_prompt(dishes: List[Dict]) -> str:
    """Format retrieved dishes as a knowledge-base block to inject into the prompt."""
    if not dishes:
        return ""

    parts = ["=== DỮ LIỆU TỪ KNOWLEDGE BASE GustoBots ==="]
    for dish in dishes:
        region = dish.get("region", "")
        parts.append(f"\n🍜 {dish['name']} ({region})")
        if dish.get("description"):
            parts.append(f"Mô tả: {dish['description']}")
        if dish.get("ingredients"):
            parts.append(f"Nguyên liệu: {', '.join(dish['ingredients'])}")
        if dish.get("instructions"):
            parts.append(f"Cách làm: {dish['instructions']}")
        if dish.get("serving_notes"):
            parts.append(f"Cách ăn: {dish['serving_notes']}")
    parts.append("\n=== HẾT DỮ LIỆU ===\n")
    return "\n".join(parts)
