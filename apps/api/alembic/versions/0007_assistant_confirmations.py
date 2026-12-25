"""Persist assistant output and explicit user confirmations."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0007_assistant_confirmations"
down_revision: str | None = "0006_original_dsa_catalog"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("assistant_messages", sa.Column("spoken_summary", sa.Text()))
    op.add_column(
        "assistant_messages",
        sa.Column("rich_details", postgresql.ARRAY(sa.Text()), nullable=False, server_default="{}"),
    )
    op.add_column("assistant_messages", sa.Column("confirmation_json", postgresql.JSONB()))
    op.add_column(
        "assistant_messages", sa.Column("confirmation_expires_at", sa.DateTime(timezone=True))
    )


def downgrade() -> None:
    for name in ("confirmation_expires_at", "confirmation_json", "rich_details", "spoken_summary"):
        op.drop_column("assistant_messages", name)
