from fastapi import HTTPException
from sqlalchemy import (JSON, Column, ForeignKey, Integer, MetaData, String, Table,
                        create_engine, delete, event, insert, select, update)

from app.config import DATABASE_URL

engine = create_engine(DATABASE_URL)
metadata = MetaData()
projects = Table("projects", metadata,
                 Column("id", String, primary_key=True),
                 Column("workspace", String, nullable=False, index=True),
                 Column("revision", Integer, nullable=False),
                 Column("state", JSON, nullable=False))
snapshots = Table("snapshots", metadata,
                  Column("project_id", ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
                  Column("revision", Integer, primary_key=True),
                  Column("state", JSON, nullable=False))
STALE = "Project changed. Reload and retry with the latest revision."


if engine.dialect.name == "sqlite":
    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")


def owned(pid, workspace):
    return (projects.c.id == pid) & (projects.c.workspace == workspace)


def load(pid, workspace):
    with engine.connect() as conn:
        state = conn.scalar(select(projects.c.state).where(owned(pid, workspace)))
    if state is None:
        raise HTTPException(404, "Project not found.")
    return state


def save(state, workspace, expected=None):
    pid, revision = state["id"], state["revision"]
    with engine.begin() as conn:
        if expected is None:
            conn.execute(insert(projects).values(id=pid, workspace=workspace, revision=revision, state=state))
        else:
            result = conn.execute(update(projects).where(owned(pid, workspace), projects.c.revision == expected)
                                  .values(revision=revision, state=state))
            if result.rowcount != 1:
                raise HTTPException(409, STALE)
        conn.execute(insert(snapshots).values(project_id=pid, revision=revision, state=state))
    return state


def listing(workspace):
    with engine.connect() as conn:
        states = conn.scalars(select(projects.c.state).where(projects.c.workspace == workspace))
        rows = [dict(summary(p), id=p["id"], readiness=p["readiness"]["score"]) for p in states]
    return sorted(rows, key=lambda row: row["updated_at"], reverse=True)


def summary(state):
    return {key: state[key] for key in ("revision", "title", "updated_at")}


def history(pid, workspace, revision=None):
    load(pid, workspace)
    query = select(snapshots.c.state).join(projects).where(owned(pid, workspace))
    with engine.connect() as conn:
        if revision is None:
            return [summary(p) for p in conn.scalars(query.order_by(snapshots.c.revision.desc()))]
        state = conn.scalar(query.where(snapshots.c.revision == revision))
        if state is None:
            raise HTTPException(404, "Revision not found.")
        return state


def remove(pid, workspace):
    with engine.begin() as conn:
        if conn.execute(delete(projects).where(owned(pid, workspace))).rowcount != 1:
            raise HTTPException(404, "Project not found.")
