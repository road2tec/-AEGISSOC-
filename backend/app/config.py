"""Settings read from environment variables (or a .env file). No secrets have defaults."""
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"  # "production" hides internal error details
    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db: str = "aegissoc"

    jwt_secret: str = Field(default="", description="Required. Long random string.")
    jwt_expire_minutes: int = 480
    default_role: str = "viewer"  # role given to newly registered users: viewer | analyst

    ingest_token: str = ""  # shared secret for log collectors (X-Ingest-Token header)
    cors_origins: str = "http://localhost:5173"

    login_rate_limit: int = 10  # attempts per IP per minute on login/register

    models_dir: str = "models"
    window_minutes: int = 5
    detection_interval_seconds: int = 0  # 0 = background detection loop disabled
    work_hours_start: int = 8  # used for off_hours_flag (server local time)
    work_hours_end: int = 18

    anthropic_api_key: str = ""
    llm_model: str = "claude-opus-5-5"

    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    alert_email_from: str = ""
    alert_email_to: str = ""
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
