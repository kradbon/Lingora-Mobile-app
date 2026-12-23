from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..dependencies import get_current_user
from ..security import create_access_token, get_password_hash, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _issue_token(db: Session, user: models.User) -> schemas.TokenResponse:
    token = create_access_token(db, subject=user.id, email=user.email)
    return schemas.TokenResponse(token=token, user=schemas.UserPublic.model_validate(user))


@router.post("/register", response_model=schemas.TokenResponse)
def register(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = models.User(
        name=payload.name,
        email=payload.email,
        hashed_password=get_password_hash(payload.password),
    )
    db.add(user)
    db.flush()
    return _issue_token(db, user)


@router.post("/login-mobile", response_model=schemas.TokenResponse)
def login_mobile(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not user.is_active or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    return _issue_token(db, user)


@router.post("/login", response_model=schemas.TokenResponse)
def login(payload: schemas.UserLogin, db: Session = Depends(get_db)):
    return login_mobile(payload=payload, db=db)


@router.get("/me", response_model=schemas.UserPublic)
def me(current_user: models.User = Depends(get_current_user)):
    return schemas.UserPublic.model_validate(current_user)


@router.post("/logout", dependencies=[Depends(get_current_user)])
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    db.query(models.LoginSession).filter_by(session_id=request.state.session_id).delete()
    db.commit()
    response.delete_cookie("lingora_token")
    return {"detail": "Logged out"}
