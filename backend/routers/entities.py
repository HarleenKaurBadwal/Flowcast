from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from schemas import EntitiesOut
from services import entity_service

router = APIRouter(tags=["entities"])


@router.get("/entities", response_model=EntitiesOut)
def list_entities(db: Session = Depends(get_db)):
    return EntitiesOut(entities=entity_service.list_entities(db))
