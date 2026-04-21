from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="PharmaTrace Backend API", alias="APP_NAME")
    app_version: str = Field(default="0.1.0", alias="APP_VERSION")
    app_description: str = Field(
        default="FastAPI backend for the PharmaTrace hybrid DApp.",
        alias="APP_DESCRIPTION",
    )
    debug: bool = Field(default=True, alias="DEBUG")
    environment: Literal["development", "test", "production"] = Field(
        default="development",
        alias="ENVIRONMENT",
    )

    api_host: str = Field(default="0.0.0.0", alias="API_HOST")
    api_port: int = Field(default=8000, ge=1, le=65535, alias="API_PORT")
    api_prefix: str = Field(default="/api/v1", alias="API_PREFIX")

    cors_origins: list[str] = Field(default_factory=lambda: ["*"], alias="CORS_ORIGINS")
    cors_allow_credentials: bool = Field(default=True, alias="CORS_ALLOW_CREDENTIALS")
    cors_allow_methods: list[str] = Field(default_factory=lambda: ["*"], alias="CORS_ALLOW_METHODS")
    cors_allow_headers: list[str] = Field(default_factory=lambda: ["*"], alias="CORS_ALLOW_HEADERS")

    blockchain_rpc_url: str = Field(
        default="https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID",
        alias="BLOCKCHAIN_RPC_URL",
    )
    blockchain_chain_id: int = Field(default=11155111, alias="BLOCKCHAIN_CHAIN_ID")
    contract_address: str = Field(
        default="0x0000000000000000000000000000000000000000",
        alias="CONTRACT_ADDRESS",
    )
    contract_abi_path: str = Field(default="", alias="CONTRACT_ABI_PATH")

    database_url: str = Field(default="sqlite:///./pharmatrace.db", alias="DATABASE_URL")
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = Field(
        default="INFO",
        alias="LOG_LEVEL",
    )

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
