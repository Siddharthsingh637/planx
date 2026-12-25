"""Record ephemeral Gemini Live allowances without retaining token material."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0008_voice_grants"
down_revision: str | None = "0007_assistant_confirmations"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "voice_token_grants",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("model", sa.Text(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("new_session_expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reserved_minutes", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "new_session_expires_at <= expires_at AND reserved_minutes > 0",
            name="ck_voice_grant_bounds",
        ),
    )
    op.create_index("ix_voice_tokens_user_time", "voice_token_grants", ["user_id", "created_at"])


def downgrade() -> None:
    op.drop_table("voice_token_grants")
