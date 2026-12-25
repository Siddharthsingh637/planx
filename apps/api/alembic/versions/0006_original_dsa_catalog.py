"""Seed PlanX-authored study topics in the shared DSA catalog."""

from collections.abc import Sequence
from uuid import NAMESPACE_URL, uuid5

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0006_original_dsa_catalog"
down_revision: str | None = "0005_plan_drafts"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TOPICS = (
    (
        "array-traversal",
        "Array traversal",
        "Sequences",
        "foundation",
        35,
        "Walk a sequence once and identify the state inspected at each position.",
    ),
    (
        "prefix-state",
        "Prefix totals and counts",
        "Sequences",
        "core",
        45,
        "Precompute a running summary and derive an interval answer from two endpoints.",
    ),
    (
        "window-invariants",
        "Window invariants",
        "Sequences",
        "core",
        50,
        "State what makes a window valid and prove how moving a boundary restores it.",
    ),
    (
        "binary-search-contract",
        "Binary search boundaries",
        "Searching",
        "core",
        45,
        "Choose an interval convention and show how every step shrinks it.",
    ),
    (
        "stack-state",
        "Stack state",
        "Linear structures",
        "foundation",
        35,
        "Model pending actions so the most recent item is processed first.",
    ),
    (
        "queue-traversal",
        "Queue-driven traversal",
        "Linear structures",
        "foundation",
        40,
        "Trace which vertices are enqueued and when each first becomes reachable.",
    ),
    (
        "tree-recursion",
        "Tree recursion",
        "Trees",
        "core",
        50,
        "Define the value each subtree returns and test the definition on an empty child.",
    ),
    (
        "graph-components",
        "Graph components",
        "Graphs",
        "core",
        55,
        "Build adjacency lists and visit each unseen component once.",
    ),
    (
        "path-cost",
        "Shortest path costs",
        "Graphs",
        "advanced",
        70,
        "Separate the tentative distance from the moment its value is settled.",
    ),
    (
        "dp-state",
        "Dynamic programming state",
        "Optimization",
        "core",
        60,
        "Name the minimum state that determines the remaining decisions and write the transition.",
    ),
    (
        "dp-order",
        "Dynamic programming evaluation order",
        "Optimization",
        "advanced",
        65,
        "Order the states so every dependency is ready before a transition runs.",
    ),
    (
        "heap-top-k",
        "Heap-based selection",
        "Linear structures",
        "core",
        45,
        "Keep a bounded heap and explain what its root tells you about the kept items.",
    ),
)


def upgrade() -> None:
    table = sa.table(
        "dsa_catalog_topics",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("slug"),
        sa.column("title"),
        sa.column("category"),
        sa.column("difficulty"),
        sa.column("sort_order"),
        sa.column("estimated_minutes"),
        sa.column("notes"),
    )
    for order, (slug, title, category, difficulty, minutes, notes) in enumerate(TOPICS, 1):
        op.execute(
            postgresql.insert(table)
            .values(
                id=uuid5(NAMESPACE_URL, f"https://planx.example/dsa/{slug}"),
                slug=slug,
                title=title,
                category=category,
                difficulty=difficulty,
                sort_order=order,
                estimated_minutes=minutes,
                notes=notes,
            )
            .on_conflict_do_nothing(index_elements=["slug"])
        )


def downgrade() -> None:
    for slug, *_ in TOPICS:
        value = uuid5(NAMESPACE_URL, f"https://planx.example/dsa/{slug}")
        op.execute(
            sa.text(f"UPDATE tasks SET catalog_topic_id = NULL WHERE catalog_topic_id = '{value}'")
        )
        op.execute(sa.text(f"DELETE FROM dsa_catalog_topics WHERE id = '{value}'"))
