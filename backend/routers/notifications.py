from fastapi import APIRouter

from schemas import NotificationTestRequest, NotificationTestResponse
from services import notification_service

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.post("/test-sms", response_model=NotificationTestResponse)
def test_sms(body: NotificationTestRequest):
    result = notification_service.send_sms_stub(body.to or "", body.message)
    return NotificationTestResponse(**result)


@router.post("/test-slack", response_model=NotificationTestResponse)
def test_slack(body: NotificationTestRequest):
    result = notification_service.send_slack_stub(body.message)
    return NotificationTestResponse(**result)
