from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from schemas import GenerateRequest, CityItem

# In-memory store (acts like a Singleton bean holding your loaded AI artifacts)
ml_store = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- STARTUP (runs once when server boots) ---
    print("Loading POI dataset, embeddings, and Ball-Tree...")
    ml_store["cities"] = [
        {"city_id": "chennai", "name": "Chennai", "state": "Tamil Nadu", "lat": 13.052, "lng": 80.25},
        {"city_id": "coimbatore", "name": "Coimbatore", "state": "Tamil Nadu", "lat": 11.0168, "lng": 76.9558},
    ]
    yield
    # --- SHUTDOWN (cleanup) ---
    ml_store.clear()


app = FastAPI(title="RouteCraft AI Inference Service", lifespan=lifespan)


@app.get("/health")
def health_check():
    return {"status": "ok", "cities_loaded": len(ml_store["cities"])}


@app.get("/infer/cities", response_model=list[CityItem])
def get_cities():
    return ml_store["cities"]


@app.post("/infer/generate")
def generate_itinerary(req: GenerateRequest):
    if not req.prompt.strip() and not req.city_id:
        raise HTTPException(status_code=400, detail="Provide either a city_id or a prompt.")

    # Dummy response for now — next we plug your 4-stage pipeline right here
    return {
        "received_prompt": req.prompt,
        "days_requested": req.days,
        "origin": {"lat": req.start_lat, "lng": req.start_lng},
        "transparency_alerts": [],
        "days": [],
        "nearby_candidates": [],
    }