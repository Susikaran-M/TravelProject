from typing import Optional
from pydantic import BaseModel, Field

class GenerateRequest(BaseModel):
    city_id: Optional[str] = None
    start_lat: float = Field(..., ge=-90, le=90)
    start_lng: float = Field(..., ge=-180, le=180)
    has_custom_pin: bool = False
    start_date: str
    days: int = Field(default=2, ge=1, le=5)
    daily_time_cap_hours: float = Field(default=9.0, ge=2.0, le=14.0)
    total_budget_inr: Optional[int] = Field(default=None, ge=0)
    prompt: str = ""


class CityItem(BaseModel):
    city_id: str
    name: str
    state: str
    lat: float
    lng: float