"""Add case-insensitive account identity and absolute session expiry."""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_auth_sessions"
down_revision: str | None = "0001_initial_roadmap_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_index("uq_users_email_normalized", "users", [sa.text("lower(email)")], unique=True)
    op.create_index("ix_oauth_accounts_user_id", "oauth_accounts", ["user_id"])
    op.add_column(
        "sessions", sa.Column("absolute_expires_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.execute(
        "UPDATE sessions SET absolute_expires_at = created_at + INTERVAL '7 days', "
        "expires_at = LEAST(expires_at, created_at + INTERVAL '7 days')"
    )
    op.alter_column("sessions", "absolute_expires_at", nullable=False)
    op.create_check_constraint(
        "ck_sessions_expiry",
        "sessions",
        "expires_at >= created_at AND expires_at <= absolute_expires_at "
        "AND absolute_expires_at > created_at",
    )
    op.create_index("ix_sessions_user_expiry", "sessions", ["user_id", "expires_at"])
    op.create_index("ix_sessions_expiry", "sessions", ["expires_at"])


def downgrade() -> None:
    op.drop_index("ix_sessions_expiry", table_name="sessions")
    op.drop_index("ix_sessions_user_expiry", table_name="sessions")
    op.drop_constraint("ck_sessions_expiry", "sessions", type_="check")
    op.drop_column("sessions", "absolute_expires_at")
    op.drop_index("ix_oauth_accounts_user_id", table_name="oauth_accounts")
    op.drop_index("uq_users_email_normalized", table_name="users")
