import uuid
from sqlalchemy import select
from app.db.unit_of_work import UnitOfWork
from app.modules.support.model import SupportTicket, SupportMessage
from app.modules.support.schemas import CreateTicketRequest, SupportTicketResponse, TicketMessageResponse


class SupportService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def create_ticket(self, user_id: uuid.UUID, req: CreateTicketRequest) -> SupportTicketResponse:
        async with self.uow as uow:
            ticket = SupportTicket(
                user_id=user_id,
                subject=req.subject,
                status="OPEN",
                priority=req.priority,
                category=req.category,
            )
            uow.session.add(ticket)
            await uow.session.flush()  # get ticket.id

            msg = SupportMessage(
                ticket_id=ticket.id,
                sender_type="USER",
                sender_id=user_id,
                message=req.message,
            )
            uow.session.add(msg)
            await uow.session.flush()
            await uow.commit()
            await uow.session.refresh(ticket)
            await uow.session.refresh(msg)

            return SupportTicketResponse(
                id=ticket.id,
                subject=ticket.subject,
                status=ticket.status,
                priority=ticket.priority,
                category=getattr(ticket, 'category', None),
                created_at=ticket.created_at,
                messages=[TicketMessageResponse(
                    id=msg.id,
                    sender_type=msg.sender_type,
                    message=msg.message,
                    created_at=msg.created_at,
                )]
            )

    async def get_my_tickets(self, user_id: uuid.UUID) -> list[SupportTicketResponse]:
        async with self.uow as uow:
            stmt = select(SupportTicket).where(
                SupportTicket.user_id == user_id
            ).order_by(SupportTicket.created_at.desc())
            result = await uow.session.execute(stmt)
            tickets = result.scalars().all()
            out = []
            for t in tickets:
                msgs = []
                for m in t.messages:
                    msgs.append(TicketMessageResponse(
                        id=m.id,
                        sender_type=m.sender_type,
                        message=m.message,
                        created_at=m.created_at,
                    ))
                out.append(SupportTicketResponse(
                    id=t.id,
                    subject=t.subject,
                    status=t.status,
                    priority=t.priority,
                    category=getattr(t, 'category', None),
                    created_at=t.created_at,
                    messages=msgs,
                ))
            return out
