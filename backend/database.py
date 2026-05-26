from __future__ import annotations

import json
from datetime import datetime
from typing import AsyncGenerator

from sqlalchemy import (
    Boolean, DateTime, Float, Integer, String, Text,
    select, func,
)
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from backend.config import get_settings

settings = get_settings()
engine = create_async_engine(settings.database_url, echo=False)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class JobModel(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    external_id: Mapped[str] = mapped_column(String(512), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(256))
    company: Mapped[str] = mapped_column(String(256), index=True)
    company_slug: Mapped[str] = mapped_column(String(128), index=True)
    location: Mapped[str] = mapped_column(String(256))
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    url: Mapped[str] = mapped_column(String(1024))
    salary: Mapped[str | None] = mapped_column(String(256), nullable=True)
    yoe_required: Mapped[str | None] = mapped_column(String(64), nullable=True)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    ats_platform: Mapped[str] = mapped_column(String(64))
    match_score: Mapped[float] = mapped_column(Float, default=0.0)
    match_reasons: Mapped[str] = mapped_column(Text, default="[]")
    status: Mapped[str] = mapped_column(String(32), default="new", index=True)  # new | saved | applied | rejected
    posted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    discovered_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "external_id": self.external_id,
            "title": self.title,
            "company": self.company,
            "company_slug": self.company_slug,
            "location": self.location,
            "lat": self.lat,
            "lng": self.lng,
            "url": self.url,
            "salary": self.salary,
            "yoe_required": self.yoe_required,
            "summary": self.summary,
            "ats_platform": self.ats_platform,
            "match_score": self.match_score,
            "match_reasons": json.loads(self.match_reasons or "[]"),
            "status": self.status,
            "posted_at": self.posted_at.isoformat() if self.posted_at else None,
            "discovered_at": self.discovered_at.isoformat(),
        }


class CompanyModel(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(256))
    ats_platform: Mapped[str] = mapped_column(String(64))
    city: Mapped[str] = mapped_column(String(128))
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    career_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    open_jobs: Mapped[int] = mapped_column(Integer, default=0)
    last_scanned: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "slug": self.slug,
            "name": self.name,
            "ats_platform": self.ats_platform,
            "city": self.city,
            "lat": self.lat,
            "lng": self.lng,
            "career_url": self.career_url,
            "open_jobs": self.open_jobs,
            "last_scanned": self.last_scanned.isoformat() if self.last_scanned else None,
        }


class AgentLogModel(Base):
    __tablename__ = "agent_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    agent_name: Mapped[str] = mapped_column(String(64), index=True)
    level: Mapped[str] = mapped_column(String(16))
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
