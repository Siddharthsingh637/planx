"""Add roadmap write versions and an append-only task event log."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0004_roadmap_execution"
down_revision: str | None = "0003_user_preferences"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "plans", sa.Column("row_version", sa.Integer(), nullable=False, server_default="1")
    )
    op.add_column("plans", sa.Column("archived_at", sa.DateTime(timezone=True)))
    op.execute("UPDATE plans SET archived_at = updated_at WHERE status = 'archived'")
    op.add_column("tasks", sa.Column("deleted_at", sa.DateTime(timezone=True)))
    op.create_unique_constraint("uq_phases_owner_plan_id", "phases", ["user_id", "plan_id", "id"])
    op.create_unique_constraint("uq_days_owner_plan_id", "plan_days", ["user_id", "plan_id", "id"])
    op.create_unique_constraint("uq_tasks_owner_plan_id", "tasks", ["user_id", "plan_id", "id"])
    op.create_unique_constraint("uq_plan_date", "plan_days", ["plan_id", "scheduled_date"])
    for name, table, target, columns, target_columns in (
        ("fk_phases_owned_plan", "phases", "plans", ["user_id", "plan_id"], ["user_id", "id"]),
        (
            "fk_days_owned_phase",
            "plan_days",
            "phases",
            ["user_id", "plan_id", "phase_id"],
            ["user_id", "plan_id", "id"],
        ),
        (
            "fk_tasks_owned_day",
            "tasks",
            "plan_days",
            ["user_id", "plan_id", "plan_day_id"],
            ["user_id", "plan_id", "id"],
        ),
        (
            "fk_tasks_owned_phase",
            "tasks",
            "phases",
            ["user_id", "plan_id", "phase_id"],
            ["user_id", "plan_id", "id"],
        ),
        (
            "fk_revisions_owned_plan",
            "plan_revisions",
            "plans",
            ["user_id", "plan_id"],
            ["user_id", "id"],
        ),
    ):
        op.create_foreign_key(name, table, target, columns, target_columns, ondelete="CASCADE")
    op.create_table(
        "task_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("plan_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("task_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("event_type", sa.Text(), nullable=False),
        sa.Column("from_status", sa.Text()),
        sa.Column("to_status", sa.Text()),
        sa.Column("from_date", sa.Date()),
        sa.Column("to_date", sa.Date()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "plan_id", "task_id"],
            ["tasks.user_id", "tasks.plan_id", "tasks.id"],
            name="fk_events_owned_task",
            ondelete="CASCADE",
        ),
        sa.CheckConstraint(
            "event_type IN ('done', 'status_changed', 'rescheduled')", name="ck_task_event_type"
        ),
    )
    for prefix in ("user", "plan", "task"):
        op.create_index(
            f"ix_task_events_{prefix}_time", "task_events", [f"{prefix}_id", "created_at"]
        )


def downgrade() -> None:
    op.drop_table("task_events")
    for name, table in (
        ("fk_revisions_owned_plan", "plan_revisions"),
        ("fk_tasks_owned_phase", "tasks"),
        ("fk_tasks_owned_day", "tasks"),
        ("fk_days_owned_phase", "plan_days"),
        ("fk_phases_owned_plan", "phases"),
    ):
        op.drop_constraint(name, table, type_="foreignkey")
    for name, table in (
        ("uq_plan_date", "plan_days"),
        ("uq_tasks_owner_plan_id", "tasks"),
        ("uq_days_owner_plan_id", "plan_days"),
        ("uq_phases_owner_plan_id", "phases"),
    ):
        op.drop_constraint(name, table, type_="unique")
    op.drop_column("tasks", "deleted_at")
    op.drop_column("plans", "archived_at")
    op.drop_column("plans", "row_version")
