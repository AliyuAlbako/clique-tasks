
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.models import User, TaskList, Task
from app.schemas.task_list import (
    TaskListCreate,
    TaskListUpdate,
    TaskListResponse,
)

router = APIRouter()


@router.post(
    "/",
    response_model=TaskListResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_list(
    data: TaskListCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    name = data.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="List name cannot be empty",
        )

    task_list = TaskList(
        name=name,
        description=data.description,
        owner_id=current_user.id,
    )

    db.add(task_list)
    db.commit()
    db.refresh(task_list)

    return task_list


@router.get("/", response_model=list[TaskListResponse])
def get_my_lists(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lists = db.scalars(
        select(TaskList)
        .where(TaskList.owner_id == current_user.id)
        .order_by(TaskList.id.desc())
    ).all()

    results = []

    for task_list in lists:
        open_count = db.scalar(
            select(func.count(Task.id)).where(
                Task.list_id == task_list.id,
                Task.is_completed.is_(False),
            )
        )

        results.append({
            "id": task_list.id,
            "name": task_list.name,
            "description": task_list.description,
            "owner_id": task_list.owner_id,
            "open_task_count": open_count or 0,
        })

    return results


@router.get("/{list_id}", response_model=TaskListResponse)
def get_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task_list = db.scalar(
        select(TaskList).where(
            TaskList.id == list_id,
            TaskList.owner_id == current_user.id,
        )
    )

    if not task_list:
        raise HTTPException(status_code=404, detail="List not found")

    open_count = db.scalar(
        select(func.count(Task.id)).where(
            Task.list_id == task_list.id,
            Task.is_completed.is_(False),
        )
    )

    return {
        "id": task_list.id,
        "name": task_list.name,
        "description": task_list.description,
        "owner_id": task_list.owner_id,
        "open_task_count": open_count or 0,
    }


@router.patch("/{list_id}", response_model=TaskListResponse)
def update_list(
    list_id: int,
    data: TaskListUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task_list = db.scalar(
        select(TaskList).where(
            TaskList.id == list_id,
            TaskList.owner_id == current_user.id,
        )
    )

    if not task_list:
        raise HTTPException(status_code=404, detail="List not found")

    updates = data.model_dump(exclude_unset=True)

    if "name" in updates:
        name = updates["name"]

        if name is None or not name.strip():
            raise HTTPException(
                status_code=400,
                detail="List name cannot be empty",
            )

        updates["name"] = name.strip()

    for field, value in updates.items():
        setattr(task_list, field, value)

    db.commit()
    db.refresh(task_list)

    open_count = db.scalar(
        select(func.count(Task.id)).where(
            Task.list_id == task_list.id,
            Task.is_completed.is_(False),
        )
    )

    return {
        "id": task_list.id,
        "name": task_list.name,
        "description": task_list.description,
        "owner_id": task_list.owner_id,
        "open_task_count": open_count or 0,
    }


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task_list = db.scalar(
        select(TaskList).where(
            TaskList.id == list_id,
            TaskList.owner_id == current_user.id,
        )
    )

    if not task_list:
        raise HTTPException(status_code=404, detail="List not found")

    db.delete(task_list)
    db.commit()
