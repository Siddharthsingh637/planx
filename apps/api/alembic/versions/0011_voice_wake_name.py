"""Save each learner's optional voice assistant name."""

import sqlalchemy as sa

from alembic import op

revision = "0011_voice_wake_name"
down_revision = "0010_catalog_table_name"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("wake_name", sa.String(32), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "wake_name")
