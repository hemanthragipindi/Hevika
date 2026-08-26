import secrets
import time
from typing import Dict, Optional, Tuple
import uuid

# In-memory ticket store mapping ticket string to (user_id, expires_at)
_TICKETS: Dict[str, Tuple[uuid.UUID, float]] = {}
TICKET_EXPIRATION_SECONDS = 30


class TicketService:
    @staticmethod
    def generate_ticket(user_id: uuid.UUID) -> str:
        """
        Generates a short-lived, single-purpose WebSocket ticket for the given user.
        """
        # Cleanup expired tickets periodically
        TicketService._cleanup_expired()

        ticket = secrets.token_urlsafe(32)
        expires_at = time.time() + TICKET_EXPIRATION_SECONDS
        _TICKETS[ticket] = (user_id, expires_at)
        return ticket

    @staticmethod
    def validate_and_consume_ticket(ticket: str) -> Optional[uuid.UUID]:
        """
        Validates the ticket. If valid, returns the user_id and consumes (removes) the ticket.
        Returns None if the ticket is invalid or expired.
        """
        if ticket not in _TICKETS:
            return None
        
        user_id, expires_at = _TICKETS[ticket]
        
        # Consume the ticket (single-use)
        del _TICKETS[ticket]
        
        # Check expiration
        if time.time() > expires_at:
            return None
            
        return user_id

    @staticmethod
    def _cleanup_expired():
        """
        Removes expired tickets from memory.
        """
        current_time = time.time()
        expired = [t for t, data in _TICKETS.items() if current_time > data[1]]
        for t in expired:
            del _TICKETS[t]
