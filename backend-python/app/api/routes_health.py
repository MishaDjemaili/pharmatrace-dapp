from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.services.blockchain_reader import BlockchainReader

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", summary="Health check")
def health_check() -> JSONResponse:
    settings = get_settings()
    reader = BlockchainReader(rpc_url=settings.blockchain_rpc_url)
    network_info = reader.get_network_info()

    return JSONResponse(
        status_code=200,
        content={
            "status": "ok",
            "service": settings.app_name,
            "environment": settings.environment,
            "version": settings.app_version,
            "network": network_info,
        },
    )
