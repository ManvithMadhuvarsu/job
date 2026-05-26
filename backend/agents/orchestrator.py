from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from typing import Callable

logger = logging.getLogger("orchestrator")

_main_loop: asyncio.AbstractEventLoop | None = None


def set_main_loop(loop: asyncio.AbstractEventLoop) -> None:
    global _main_loop
    _main_loop = loop


class AgentState:
    def __init__(self, name: str):
        self.name = name
        self.status: str = "idle"
        self.last_run: datetime | None = None
        self.last_error: str = ""
        self.runs: int = 0
        self.jobs_found: int = 0

    def to_dict(self) -> dict:
        return {
            "name": self.name,
            "status": self.status,
            "last_run": self.last_run.isoformat() if self.last_run else None,
            "last_error": self.last_error,
            "runs": self.runs,
            "jobs_found": self.jobs_found,
        }


class Orchestrator:
    def __init__(self):
        self.agents: dict[str, AgentState] = {
            "company_discovery": AgentState("company_discovery"),
            "job_searcher": AgentState("job_searcher"),
            "job_matcher": AgentState("job_matcher"),
            "linkedin_searcher": AgentState("linkedin_searcher"),
            "resume_tailor": AgentState("resume_tailor"),
        }
        self._tasks: list[asyncio.Task] = []
        self._running = False

    async def start(self) -> None:
        if self._running:
            return
        self._running = True
        set_main_loop(asyncio.get_running_loop())
        logger.info("Orchestrator starting — continuous async mode")

        from backend.agents.discovery import run_discovery
        from backend.agents.searcher import run_search
        from backend.agents.matcher import run_matching
        from backend.connectors.linkedin import run_linkedin_search

        # Seed companies immediately, then every 6h
        self._tasks.append(asyncio.create_task(
            self._loop("company_discovery", run_discovery, interval=21600, initial_delay=0)
        ))
        # Continuous ATS sweep — every 60 seconds
        self._tasks.append(asyncio.create_task(
            self._loop("job_searcher", run_search, interval=60, initial_delay=5)
        ))
        # Continuous matching — every 90 seconds
        self._tasks.append(asyncio.create_task(
            self._loop("job_matcher", run_matching, interval=90, initial_delay=30)
        ))
        # LinkedIn search — every 120 seconds
        self._tasks.append(asyncio.create_task(
            self._loop("linkedin_searcher", run_linkedin_search, interval=120, initial_delay=15)
        ))

        logger.info("All agent loops launched")

    async def stop(self) -> None:
        self._running = False
        for t in self._tasks:
            t.cancel()
        await asyncio.gather(*self._tasks, return_exceptions=True)
        self._tasks.clear()

    async def _loop(self, agent_name: str, fn: Callable, interval: int, initial_delay: int) -> None:
        """Infinite async loop — runs fn immediately (after initial_delay) then every interval seconds."""
        state = self.agents[agent_name]
        if initial_delay:
            await asyncio.sleep(initial_delay)

        while self._running:
            state.status = "running"
            state.last_run = datetime.utcnow()
            state.runs += 1
            await self._broadcast_status()
            try:
                result = await fn()
                state.status = "idle"
                state.last_error = ""
                if isinstance(result, dict):
                    state.jobs_found += result.get("found", result.get("new", 0))
                logger.info(f"Agent {agent_name} cycle done: {result}")
            except asyncio.CancelledError:
                return
            except Exception as e:
                state.status = "error"
                state.last_error = str(e)
                logger.exception(f"Agent {agent_name} error: {e}")
            await self._broadcast_status()
            await asyncio.sleep(interval)

    async def _broadcast_status(self) -> None:
        from backend.ws.manager import get_ws_manager
        payload = {"agents": {k: v.to_dict() for k, v in self.agents.items()}}
        try:
            await get_ws_manager().broadcast("agent:status", payload)
        except Exception:
            pass

    async def trigger_agent(self, agent_name: str) -> dict:
        from backend.agents.discovery import run_discovery
        from backend.agents.searcher import run_search
        from backend.agents.matcher import run_matching
        from backend.connectors.linkedin import run_linkedin_search

        dispatch: dict[str, Callable] = {
            "company_discovery": run_discovery,
            "job_searcher": run_search,
            "job_matcher": run_matching,
            "linkedin_searcher": run_linkedin_search,
        }
        if agent_name not in dispatch:
            return {"error": f"Unknown agent: {agent_name}"}

        state = self.agents[agent_name]
        if state.status == "running":
            return {"error": f"Agent {agent_name} already running"}

        asyncio.create_task(self._loop_once(agent_name, dispatch[agent_name]))
        return {"triggered": agent_name}

    async def _loop_once(self, agent_name: str, fn: Callable) -> None:
        state = self.agents[agent_name]
        state.status = "running"
        state.last_run = datetime.utcnow()
        state.runs += 1
        await self._broadcast_status()
        try:
            result = await fn()
            state.status = "idle"
            state.last_error = ""
            if isinstance(result, dict):
                state.jobs_found += result.get("found", result.get("new", 0))
        except Exception as e:
            state.status = "error"
            state.last_error = str(e)
            logger.exception(f"Manual trigger {agent_name} failed: {e}")
        await self._broadcast_status()

    def get_status(self) -> dict:
        return {"agents": {k: v.to_dict() for k, v in self.agents.items()}}


_orchestrator: Orchestrator | None = None


def get_orchestrator() -> Orchestrator:
    global _orchestrator
    if _orchestrator is None:
        _orchestrator = Orchestrator()
    return _orchestrator
