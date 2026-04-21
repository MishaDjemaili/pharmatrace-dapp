from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.api.routes_health import router as health_router
from app.api.routes_products import router as products_router
from app.api.routes_tracking import router as tracking_router
from app.api.routes_audit import router as audit_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown hook.

    At this stage we keep startup lightweight. Later we can initialise the
    blockchain client, database engine, and background indexer here.
    """

    app.state.settings = settings
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=settings.app_description,
    debug=settings.debug,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=settings.cors_allow_methods,
    allow_headers=settings.cors_allow_headers,
)


@app.get("/", tags=["root"])
async def root() -> dict[str, str]:
    return {
        "message": "Welcome to the PharmaTrace backend API.",
        "docs": "/docs",
        "health": f"{settings.api_prefix}/health",
    }


app.include_router(health_router, prefix=settings.api_prefix, tags=["health"])
app.include_router(products_router, prefix=settings.api_prefix, tags=["products"])
app.include_router(tracking_router, prefix=settings.api_prefix, tags=["tracking"])
app.include_router(audit_router, prefix=settings.api_prefix, tags=["audit"])
