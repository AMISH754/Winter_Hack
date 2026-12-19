"""
Optional Strands Agents SDK (Python) reference service for Blanket Run.

IMPORTANT:
- Core donation, inventory, matching, and delivery workflows DO NOT depend on this file.
- Strands Agents does NOT run an LLM locally by itself; configure Amazon Bedrock
  (or another supported provider) before invoking this module.
- This agent has strictly READ-ONLY tools and receives PII-scrubbed aggregate context only.
- Never allow an agent to execute inventory mutations, allocations, or role changes directly.

Install (optional, only if deploying AI advisory on Bedrock):
    py -3.11 -m pip install strands-agents pydantic
"""

from __future__ import annotations

import json
from typing import Any
from strands import Agent, tool

ADVISOR_SYSTEM_PROMPT = """
You are the Blanket Run read-only logistics advisor.
You receive ONLY anonymized aggregate counts (categories, quantities, priorities, distances).
Rules:
1. Never claim you modified inventory, approved requests, or assigned volunteers.
2. Provide concise, practical winter-relief recommendations in valid JSON:
   {"summary": "...", "recommendations": [{"title": "...", "detail": "...", "priority": "Critical|High|Normal"}]}
3. Keep all advice grounded strictly in the provided tool output.
"""


def build_read_only_advisor(context: dict[str, Any]) -> Agent:
    @tool
    def get_supply_gap_summary() -> str:
        """Read-only: anonymized category-level supply and pending demand totals."""
        return json.dumps(context.get("supplyGaps", []))

    @tool
    def get_open_pickup_ranking() -> str:
        """Read-only: anonymized ranked open pickup routes (urgency & distance)."""
        return json.dumps(context.get("rankedOpenTasks", []))

    @tool
    def get_shelter_request_status_summary() -> str:
        """Read-only: counts of request statuses scoped to the authenticated user."""
        return json.dumps(context.get("requestStatusCounts", {}))

    return Agent(
        system_prompt=ADVISOR_SYSTEM_PROMPT,
        tools=[
            get_supply_gap_summary,
            get_open_pickup_ranking,
            get_shelter_request_status_summary,
        ],
    )
