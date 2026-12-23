import json
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from .. import models, schemas
from ..database import get_db
from ..dependencies import get_current_user

router = APIRouter(prefix="/api", tags=["study"])

units_path = Path(__file__).resolve().parent.parent / "data" / "units.json"
units_data: list[dict] = json.loads(units_path.read_text(encoding="utf-8"))
units_by_id: dict[str, dict] = {u["id"]: u for u in units_data}
mobile_v1: dict[str, dict] = json.loads(units_path.with_name("mobile_v1.json").read_text(encoding="utf-8"))

details_path = Path(__file__).resolve().parent.parent / "data" / "unit_details.json"
details_by_id: dict[str, dict] = json.loads(details_path.read_text(encoding="utf-8"))

details_extra_path = Path(__file__).resolve().parent.parent / "data" / "unit_details_extra.json"
details_extra_by_id: dict[str, dict] = (
    json.loads(details_extra_path.read_text(encoding="utf-8")) if details_extra_path.exists() else {}
)

details_new_path = Path(__file__).resolve().parent.parent / "data" / "unit_details_new.json"
details_new_by_id: dict[str, dict] = (
    json.loads(details_new_path.read_text(encoding="utf-8")) if details_new_path.exists() else {}
)

curriculum_path = Path(__file__).resolve().parent.parent / "data" / "curriculum.json"
curriculum_raw: dict = (
    json.loads(curriculum_path.read_text(encoding="utf-8")) if curriculum_path.exists() else {"units": []}
)


@router.get("/units", response_model=list[schemas.UnitSummary])
def list_units(current_user: models.User = Depends(get_current_user)):
    if curriculum_raw.get("units"):
        lesson_ids: list[str] = []
        seen: set[str] = set()
        for raw_unit in list(curriculum_raw.get("units") or []):
            for lesson_id in list(raw_unit.get("lessons") or []):
                lesson_key = str(lesson_id)
                if lesson_key in units_by_id and lesson_key not in seen:
                    lesson_ids.append(lesson_key)
                    seen.add(lesson_key)
        return [{"id": units_by_id[i]["id"], "title": units_by_id[i]["title"]} for i in lesson_ids]

    return [{"id": u["id"], "title": u["title"]} for u in units_data]


@router.get("/curriculum", response_model=schemas.Curriculum)
def get_curriculum(current_user: models.User = Depends(get_current_user)):
    _ = current_user
    out_units: list[dict] = []
    for raw_unit in list(curriculum_raw.get("units") or []):
        unit_id = raw_unit.get("id")
        title = raw_unit.get("title")
        if not isinstance(unit_id, str) or not unit_id:
            continue
        if not isinstance(title, str) or not title:
            continue

        lessons: list[dict] = []
        for lesson_id in list(raw_unit.get("lessons") or []):
            lesson = units_by_id.get(str(lesson_id))
            if not lesson:
                continue
            lessons.append({"id": lesson["id"], "title": lesson["title"]})

        out_units.append(
            {
                "id": unit_id,
                "title": title,
                "description": raw_unit.get("description"),
                "lessons": lessons,
            }
        )

    return {"units": out_units}


@router.get("/units/{unit_id}", response_model=schemas.UnitDetail)
def get_unit(unit_id: str, current_user: models.User = Depends(get_current_user)):
    unit = units_by_id.get(unit_id)
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unit not found")

    learn = dict(unit.get("learn") or {})
    base = details_by_id.get(unit_id) or {}
    extra = details_extra_by_id.get(unit_id) or {}
    new = details_new_by_id.get(unit_id) or {}

    learn["details"] = [
        *list(base.get("details") or []),
        *list(extra.get("details") or []),
        *list(new.get("details") or []),
    ]
    learn["summary"] = [
        *list(base.get("summary") or []),
        *list(extra.get("summary") or []),
        *list(new.get("summary") or []),
    ]

    return {
        "id": unit["id"],
        "title": unit["title"],
        "learn": learn,
        "quiz": {"question": unit["quiz"]["question"], "choices": unit["quiz"]["choices"]},
    }


@router.post("/units/{unit_id}/answer", response_model=schemas.UnitAnswerResponse)
def submit_answer(
    unit_id: str,
    payload: schemas.UnitAnswerRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    unit = units_by_id.get(unit_id)
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unit not found")

    return _grade("original", unit_id, unit["quiz"], payload, current_user, db)


@router.post("/mobile/v1/units/{unit_id}/answer", response_model=schemas.UnitAnswerResponse)
def submit_mobile_answer(
    unit_id: str,
    payload: schemas.UnitAnswerRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quiz = mobile_v1.get(unit_id)
    if quiz is None:
        raise HTTPException(status_code=404, detail="Unit not found")
    return _grade("mobile.v1", unit_id, quiz, payload, current_user, db)


def _grade(course: str, unit_id: str, quiz: dict, payload: schemas.UnitAnswerRequest,
           current_user: models.User, db: Session):
    if payload.answer >= len(quiz["choices"]):
        raise HTTPException(status_code=422, detail="Invalid choice")

    insert = sqlite_insert if db.get_bind().dialect.name == "sqlite" else pg_insert
    correct = payload.answer == int(quiz["answer"])
    identity = {"user_id": current_user.id, "attempt_id": str(payload.attempt_id or uuid4())}
    attempt = models.QuizAttempt
    # The unique insert, aggregate increment and receipt are one transaction.
    claimed = db.execute(
        insert(attempt).values(**identity, unit_id=unit_id, course=course, answer=payload.answer, correct=correct)
        .on_conflict_do_nothing(index_elements=["user_id", "attempt_id"])
        .returning(attempt.attempt_id)
    ).scalar_one_or_none()
    if claimed is None:
        previous = db.get(attempt, identity)
        if (previous.course, previous.unit_id, previous.answer) != (course, unit_id, payload.answer):
            raise HTTPException(status_code=409, detail="Attempt ID already used for another answer")
        return schemas.UnitAnswerResponse(
            correct=previous.correct, progress=schemas.UnitProgressOut.model_validate(previous)
        )

    progress = models.UnitProgress
    row = db.execute(
        insert(progress).values(user_id=current_user.id, unit_id=unit_id, attempts=1,
                                correct_answers=int(correct), completed=correct)
        .on_conflict_do_update(
            index_elements=["user_id", "unit_id"],
            set_={
                "attempts": func.coalesce(progress.attempts, 0) + 1,
                "correct_answers": func.coalesce(progress.correct_answers, 0) + int(correct),
                "completed": True if correct else func.coalesce(progress.completed, False),
                "updated_at": func.now(),
            },
        ).returning(progress.unit_id, progress.attempts, progress.correct_answers, progress.completed)
    ).mappings().one()
    snapshot = schemas.UnitProgressOut.model_validate(row)
    db.query(attempt).filter_by(**identity).update(snapshot.model_dump(exclude={"unit_id"}))
    db.commit()
    return schemas.UnitAnswerResponse(correct=correct, progress=snapshot)


@router.get("/progress", response_model=list[schemas.UnitProgressOut])
def get_progress(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = db.query(models.UnitProgress).filter(models.UnitProgress.user_id == current_user.id).all()
    return [schemas.UnitProgressOut.model_validate(p) for p in items]
