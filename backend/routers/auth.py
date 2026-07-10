from typing import Optional

from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from config import settings
from database.connection import get_db
from schemas import AuthLoginRequest, AuthResponse, AuthSessionOut
from services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register(body: AuthLoginRequest, db: Session = Depends(get_db)):
    return AuthResponse(**auth_service.create_session(
        db,
        email=body.email,
        name=body.name,
        business=body.business,
        account_id=body.account_id,
    ))


@router.post("/login", response_model=AuthResponse)
def login(body: AuthLoginRequest, db: Session = Depends(get_db)):
    """Lightweight login — creates a browser session from profile fields."""
    return AuthResponse(**auth_service.create_session(
        db,
        email=body.email,
        name=body.name,
        business=body.business,
        account_id=body.account_id,
    ))


@router.post("/logout")
def logout(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    if authorization and authorization.lower().startswith("bearer "):
        auth_service.logout_session(db, authorization[7:].strip())
    return {"ok": True}


@router.get("/me", response_model=AuthSessionOut)
def get_me(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    user = auth_service.resolve_session(db, token)
    if user:
        return AuthSessionOut(**user, authenticated=True)
    return AuthSessionOut(
        id="user_demo",
        email="owner@example.com",
        name="Business Owner",
        business="Your Business",
        account_id=settings.default_account_id,
        authenticated=False,
    )
