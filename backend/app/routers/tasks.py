
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.models import User, TaskList, Task
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse

router = APIRouter()


def get_owned_list(list_id: int, user_id: int, db: Session):
    task_list = db.scalar(
        select(TaskList).where(
            TaskList.id == list_id,
            TaskList.owner_id == user_id,
        )
    )

    if not task_list:
        raise HTTPException(status_code=404, detail="List not found")

    return task_list


def get_owned_task(task_id: int, user_id: int, db: Session):
    task = db.scalar(
        select(Task)
        .join(TaskList, Task.list_id == TaskList.id)
        .where(
            Task.id == task_id,
            TaskList.owner_id == user_id,
        )
    )

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return task


@router.post(
    "/lists/{list_id}/tasks",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    list_id: int,
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_list(list_id, current_user.id, db)

    title = data.title.strip()

    if not title:
        raise HTTPException(
            status_code=400,
            detail="Task title cannot be empty",
        )

    task = Task(
        title=title,
        description=data.description,
        list_id=list_id,
    )

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@router.get(
    "/lists/{list_id}/tasks",
    response_model=list[TaskResponse],
)
def get_list_tasks(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_list(list_id, current_user.id, db)

    tasks = db.scalars(
        select(Task)
        .where(Task.list_id == list_id)
        .order_by(Task.created_at.desc())
    ).all()

    return tasks


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = get_owned_task(task_id, current_user.id, db)

    updates = data.model_dump(exclude_unset=True)

    if "title" in updates:
        title = updates["title"]

        if title is None or not title.strip():
            raise HTTPException(
                status_code=400,
                detail="Task title cannot be empty",
            )

        updates["title"] = title.strip()

    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = get_owned_task(task_id, current_user.id, db)

    task.is_completed = True

    db.commit()
    db.refresh(task)

    return task


@router.patch("/{task_id}/reopen", response_model=TaskResponse)
def reopen_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = get_owned_task(task_id, current_user.id, db)

    task.is_completed = False

    db.commit()
    db.refresh(task)

    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = get_owned_task(task_id, current_user.id, db)

    db.delete(task)
    db.commit()
