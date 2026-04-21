from dataclasses import dataclass


@dataclass
class DatabaseConfig:
    url: str


def get_database_config(url: str) -> DatabaseConfig:
    return DatabaseConfig(url=url)
