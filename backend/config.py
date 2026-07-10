from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Set DATABASE_URL=sqlite:///./flowcast.db for local dev without Docker/Postgres
    database_url: str = "sqlite:///./flowcast.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    default_account_id: str = "acct_main"
    balance_threshold_usd: float = 2000.0
    forecast_days: int = 90

    plaid_client_id: str = ""
    plaid_secret: str = ""
    plaid_env: str = "sandbox"
    plaid_country_codes: str = "CA"

    sendgrid_api_key: str = ""
    sendgrid_from_email: str = ""

    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""
    slack_webhook_url: str = ""

    class Config:
        env_file = ".env"

    @property
    def plaid_configured(self) -> bool:
        return bool(self.plaid_client_id and self.plaid_secret)

    @property
    def plaid_countries(self) -> list[str]:
        return [c.strip().upper() for c in self.plaid_country_codes.split(",") if c.strip()]

    @property
    def sendgrid_configured(self) -> bool:
        return bool(self.sendgrid_api_key and self.sendgrid_from_email)

    @property
    def twilio_configured(self) -> bool:
        return bool(self.twilio_account_sid and self.twilio_auth_token and self.twilio_from_number)

    @property
    def slack_configured(self) -> bool:
        return bool(self.slack_webhook_url)


settings = Settings()
