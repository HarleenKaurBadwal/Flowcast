from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from config import settings
from database.connection import get_db
from schemas import ShareLinkCreateRequest, ShareLinkOut, SharedReportOut
from services import share_service

router = APIRouter(prefix="/share", tags=["share"])


@router.post("/links", response_model=ShareLinkOut)
def create_link(body: ShareLinkCreateRequest, db: Session = Depends(get_db)):
    account_id = body.account_id or settings.default_account_id
    return ShareLinkOut(**share_service.create_share_link(
        db,
        account_id,
        label=body.label,
        expires_days=body.expires_days,
    ))


@router.get("/{token}", response_model=SharedReportOut)
def get_shared(token: str, db: Session = Depends(get_db)):
    return SharedReportOut(**share_service.get_shared_report(db, token))
