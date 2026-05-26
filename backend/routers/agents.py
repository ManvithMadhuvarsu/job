from __future__ import annotations

from fastapi import APIRouter
from backend.agents.orchestrator import get_orchestrator
from backend.ai.ollama_client import get_ollama

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.get("/status")
async def agent_status():
    orch = get_orchestrator()
    return orch.get_status()


@router.post("/trigger/{agent_name}")
async def trigger_agent(agent_name: str):
    orch = get_orchestrator()
    return await orch.trigger_agent(agent_name)


@router.get("/ollama")
async def ollama_status():
    ollama = get_ollama()
    return await ollama.status()
