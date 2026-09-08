import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, update

from app.db.session import get_db
from app.api.auth_deps import get_current_user
from app.modules.auth.model import User
from app.modules.notifications.model import Notification
from app.modules.notifications.schema import (
    NotificationResponse, 
    UnreadCountResponse, 
    WSTicketResponse
)
from app.modules.notifications.ticket_service import TicketService
from app.modules.notifications.ws_manager import manager

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.post("/ws-ticket", response_model=WSTicketResponse)
async def create_ws_ticket(current_user: User = Depends(get_current_user)):
    """
    Generates a single-use, short-lived ticket for authenticating the WebSocket connection.
    """
    ticket = TicketService.generate_ticket(current_user.id)
    return {"ticket": ticket}


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, ticket: str = Query(...)):
    """
    WebSocket endpoint for real-time notifications.
    Authenticates via the short-lived ticket provided in the query string.
    """
    user_id = TicketService.validate_and_consume_ticket(ticket)
    if not user_id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await manager.connect(websocket, user_id)
    try:
        while True:
            # We don't expect the client to send much data, but we need to keep the connection open
            # and listen to detect disconnects.
            data = await websocket.receive_text()
            # Could process incoming messages if needed, e.g., "ping"
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)


@router.get("", response_model=List[NotificationResponse])
async def get_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get paginated notification history for the current user.
    """
    offset = (page - 1) * page_size
    
    result = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    
    notifications = result.scalars().all()
    return notifications


@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get the total number of unread notifications.
    """
    result = await db.execute(
        select(func.count(Notification.id))
        .where(Notification.user_id == current_user.id, Notification.is_read == False)
    )
    count = result.scalar() or 0
    return {"count": count}


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Mark a specific notification as read.
    """
    result = await db.execute(
        select(Notification)
        .where(Notification.id == notification_id, Notification.user_id == current_user.id)
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    notification.is_read = True
    await db.commit()
    await db.refresh(notification)
    
    return notification


@router.post("/read-all")
async def mark_all_notifications_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Mark all notifications for the current user as read.
    """
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read == False)
        .values(is_read=True)
    )
    await db.commit()
    return {"status": "success"}


from app.modules.notifications.schema import PushTokenRequest, PushTokenResponse
from app.db.unit_of_work import UnitOfWork

@router.post("/push-tokens", response_model=PushTokenResponse)
async def register_push_token(
    request: PushTokenRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Register an FCM push token for the authenticated user.
    """
    async with UnitOfWork() as uow:
        token_record = await uow.push_tokens.register_token(
            user_id=current_user.id,
            token=request.token,
            platform=request.platform,
            device_name=request.device_name,
            device_id=request.device_id,
            app_version=request.app_version
        )
        # Convert to response schema
        response = PushTokenResponse.model_validate(token_record)
        return response


@router.delete("/push-tokens/{token}")
async def unregister_push_token(
    token: str,
    current_user: User = Depends(get_current_user),
):
    """
    Remove an FCM push token belonging to the authenticated user.
    """
    async with UnitOfWork() as uow:
        success = await uow.push_tokens.delete_token(
            token=token,
            user_id=current_user.id
        )
        if not success:
            raise HTTPException(status_code=404, detail="Token not found or not owned by user")
        
        return {"status": "success"}

from app.modules.notifications.fcm_service import FCMService

@router.post("/test-push")
async def test_push_notification(
    current_user: User = Depends(get_current_user),
):
    """
    DEVELOPMENT/TESTING ONLY: Manually trigger a test push notification to the authenticated user.
    This sends a notification specifically to the caller's registered device(s).
    """
    async with UnitOfWork() as uow:
        # Create a mock notification record first so it matches our architecture
        notification_id = uuid.uuid4()
        notification = Notification(
            id=notification_id,
            user_id=current_user.id,
            type="SYSTEM_TEST",
            title="Test Notification",
            message="This is a test push notification to verify FCM integration.",
            is_read=False,
            deduplication_key=f"test_push_{uuid.uuid4()}"
        )
        uow.session.add(notification)
        await uow.commit()

        # Send via FCM Service
        success = await FCMService.send_to_user(
            uow=uow,
            user_id=current_user.id,
            notification_id=str(notification_id),
            type="SYSTEM_TEST"
        )

        if not success:
            return {"status": "error", "message": "Failed to send FCM or no active tokens found."}
        
        return {"status": "success", "message": "Test push notification sent via FCM."}
