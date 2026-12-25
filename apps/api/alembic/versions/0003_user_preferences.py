"""Persist profile preferences and an owner-checked active plan pointer."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0003_user_preferences"
down_revision: str | None = "0002_auth_sessions"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("active_plan_id", postgresql.UUID(as_uuid=True)))
    op.add_column(
        "users", sa.Column("tts_enabled", sa.Boolean(), nullable=False, server_default="true")
    )
    op.add_column(
        "users",
        sa.Column("speech_rate", sa.Float(precision=53), nullable=False, server_default="1.0"),
    )
    op.add_column("users", sa.Column("selected_voice_name", sa.Text()))
    op.create_check_constraint("ck_users_speech_rate", "users", "speech_rate BETWEEN 0.7 AND 1.5")
    op.create_unique_constraint("uq_plans_owner_id", "plans", ["user_id", "id"])
    op.create_foreign_key(
        "fk_users_owned_active_plan",
        "users",
        "plans",
        ["id", "active_plan_id"],
        ["user_id", "id"],
        deferrable=True,
        initially="DEFERRED",
    )


def downgrade() -> None:
    op.drop_constraint("fk_users_owned_active_plan", "users", type_="foreignkey")
    op.drop_constraint("uq_plans_owner_id", "plans", type_="unique")
    op.drop_constraint("ck_users_speech_rate", "users", type_="check")
    op.drop_column("users", "selected_voice_name")
    op.drop_column("users", "speech_rate")
    op.drop_column("users", "tts_enabled")
    op.drop_column("users", "active_plan_id")
