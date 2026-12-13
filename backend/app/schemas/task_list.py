
from pydantic import BaseModel, Field, ConfigDict


class TaskListCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = None


class TaskListUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None


class TaskListResponse(BaseModel):
    id: int
    name: str
    description: str | None
    owner_id: int
    open_task_count: int = 0

    model_config = ConfigDict(from_attributes=True)
