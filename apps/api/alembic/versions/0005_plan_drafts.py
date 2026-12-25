"""Store owned, expiring Studio drafts and idempotent save references."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0005_plan_drafts"
down_revision: str | None = "0004_roadmap_execution"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "plan_drafts",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("draft_version", sa.Integer(), nullable=False),
        sa.Column("draft_json", postgresql.JSONB(), nullable=False),
        sa.Column("history_json", postgresql.JSONB(), nullable=False),
        sa.Column("saved_plan_id", postgresql.UUID(as_uuid=True)),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "saved_plan_id"],
            ["plans.user_id", "plans.id"],
            name="fk_drafts_owned_saved_plan",
            deferrable=True,
            initially="DEFERRED",
        ),
        sa.CheckConstraint("draft_version > 0", name="ck_draft_version"),
    )
    op.create_index("ix_plan_drafts_owner", "plan_drafts", ["user_id", "expires_at"])


def downgrade() -> None:
    op.drop_table("plan_drafts")
