from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.core.config import settings

# Create the async engine
engine = create_async_engine(
    settings.async_database_url,
    echo=settings.DB_ECHO,  # Configurable via env (False in production)
    future=True,
    pool_pre_ping=True,   # Validates connections before use (checkout-time check)
    pool_recycle=300,     # Recycle connections every 5 min (before PG kills idle ones)
    pool_timeout=30,      # Raise after 30s if no connection available
    pool_size=10,
    max_overflow=20,
    connect_args={
        # psycopg3 TCP keepalives — detect dead connections at socket level,
        # preventing "server closed the connection unexpectedly" in long test runs
        "keepalives": 1,
        "keepalives_idle": 30,
        "keepalives_interval": 5,
        "keepalives_count": 3,
    },
)

# Async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

async def get_db():
    """
    Dependency to yield database sessions.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
