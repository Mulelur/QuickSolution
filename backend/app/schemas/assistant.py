from typing import List, Literal

from pydantic import BaseModel, Field


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class AIAssistantRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    # Recent conversation, sent by the client. The API itself is stateless, so
    # each browser keeps its own history (works on serverless and keeps
    # visitors' conversations separate).
    history: List[ChatTurn] = Field(default_factory=list, max_length=20)


class AIAssistantResponse(BaseModel):
    answer: str
    # True when the answer came from Gemini, False for the rule-based mock.
    matched: bool
    source: Literal["gemini", "mock"]
