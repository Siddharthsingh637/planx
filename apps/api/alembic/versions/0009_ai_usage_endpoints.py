"""Record the API endpoint for each AI accounting row."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0009_ai_usage_endpoints"
down_revision: str | None = "0008_voice_grants"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.rename_table("ai_usage_logs", "ai_usage")
    op.add_column(
        "ai_usage", sa.Column("endpoint", sa.Text(), nullable=False, server_default="legacy")
    )
    op.create_index(
        "ix_ai_usage_user_endpoint_time", "ai_usage", ["user_id", "endpoint", "created_at"]
    )


def downgrade() -> None:
    op.drop_index("ix_ai_usage_user_endpoint_time", table_name="ai_usage")
    op.drop_column("ai_usage", "endpoint")
    op.rename_table("ai_usage", "ai_usage_logs")
