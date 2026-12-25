"""Use the public schema name for the original DSA topic catalog."""

from collections.abc import Sequence

from alembic import op

revision: str = "0010_catalog_table_name"
down_revision: str | None = "0009_ai_usage_endpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.rename_table("dsa_catalog_topics", "dsa_topics")


def downgrade() -> None:
    op.rename_table("dsa_topics", "dsa_catalog_topics")
