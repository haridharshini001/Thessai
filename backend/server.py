from fastapi import FastAPI, APIRouter, HTTPException
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import math
import random
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone
# --- Mock emergentintegrations if missing ---
try:
    # pyrefly: ignore [missing-import]
    from emergentintegrations.llm.chat import LlmChat, UserMessage
except ImportError:
    import logging
    logging.warning("emergentintegrations package not found. Using mock for LlmChat.")
    class UserMessage:
        def __init__(self, text: str):
            self.text = text
    class LlmChat:
        def __init__(self, *args, **kwargs):
            pass
        def with_model(self, *args, **kwargs):
            pass
        async def send_message(self, *args, **kwargs):
            return "AI chat is currently unavailable (missing emergentintegrations package)."


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_available = False
db = None

try:
    client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
    db = client[os.environ.get('DB_NAME', 'theesai_db')]
    db_available = True
    logging.info("Connected to MongoDB")
except Exception as e:
    logging.warning(f"Could not connect to MongoDB: {e}. Running without database persistence.")

MOCK_ORGANIZATIONS_DB = {
    "gt_holidays": {
        "id": "gt_holidays",
        "name": "GT Holidays",
        "logo": "https://img.logo.com/gt.png",
        "description": "Leading travel planner with premium custom itineraries.",
        "email": "info@gtholidays.com",
        "phone": "+91 44 2434 5678",
        "city": "Chennai",
        "country": "India",
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    },
    "abc_travels": {
        "id": "abc_travels",
        "name": "ABC Travels",
        "logo": "https://img.logo.com/abc.png",
        "description": "Customized family tours and holiday booking management.",
        "email": "booking@abctravels.com",
        "phone": "+91 22 2847 1234",
        "city": "Mumbai",
        "country": "India",
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
}

MOCK_USERS_DB = {
    "skaiquanttechnologies@gmail.com": {
        "id": "user_sa2",
        "email": "skaiquanttechnologies@gmail.com",
        "password": "Admin@987",
        "role": "superadmin",
        "display_name": "Skaiquant Admin",
        "status": "active",
        "onboarding_completed": True
    },
    "gtadmin@gmail.com": {
        "id": "user_gt1",
        "email": "gtadmin@gmail.com",
        "password": "Admin@123",
        "role": "admin",
        "organization_id": "gt_holidays",
        "display_name": "GT Holidays Admin",
        "status": "active",
        "onboarding_completed": True
    },
    "testuser@gmail.com": {
        "id": "user_traveler1",
        "email": "testuser@gmail.com",
        "password": "User@123",
        "role": "user",
        "display_name": "Test Traveler",
        "status": "active",
        "onboarding_completed": True
    }
}

async def seed_mongo_data():
    if not db_available:
        return
    try:
        # Seed Organizations
        for org_id, org_data in MOCK_ORGANIZATIONS_DB.items():
            existing = await db.packages_organizations.find_one({"id": org_id})
            if not existing:
                await db.packages_organizations.insert_one(org_data)
        
        # Seed Users
        for email, usr_data in MOCK_USERS_DB.items():
            existing = await db.users.find_one({"email": email})
            if not existing:
                doc = dict(usr_data)
                doc["email"] = email
                await db.users.insert_one(doc)
    except Exception as e:
        logging.error(f"Failed to seed MongoDB default data: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Modern FastAPI lifespan handler (replaces deprecated on_event)."""
    global db_available
    # ── Startup ──
    from admin_api import init_admin_router
    if db_available:
        try:
            await client.admin.command('ping')
            logging.info("Successfully pinged MongoDB. Database is active.")
            init_admin_router(db, True, MOCK_USERS_DB, MOCK_ORGANIZATIONS_DB)
            await seed_mongo_data()
            logging.info("Admin router initialized with live DB and default schemas seeded.")
        except Exception as e:
            db_available = False
            init_admin_router(None, False, MOCK_USERS_DB, MOCK_ORGANIZATIONS_DB)
            logging.warning(f"Failed to ping MongoDB: {e}. Running without database persistence.")
    else:
        init_admin_router(None, False, MOCK_USERS_DB, MOCK_ORGANIZATIONS_DB)
    yield
    # ── Shutdown ──
    if db_available:
        client.close()
        logging.info("MongoDB connection closed.")

app = FastAPI(lifespan=lifespan)

# --- ADD THIS IMMEDIATELY AFTER ---
from starlette.middleware.cors import CORSMiddleware

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Import Admin Router (no circular dependency - uses init pattern) ---
from admin_api import superadmin_router, init_admin_router
app.include_router(superadmin_router, prefix="/api/superadmin", tags=["superadmin"])

api_router = APIRouter(prefix="/api")

# --- Pydantic Models ---
class RouteCompareRequest(BaseModel):
    origin: str
    destination: str
    vehicle_type: str = "car"
    user_email: Optional[str] = None

class MultiDestRequest(BaseModel):
    origin: str
    destinations: List[str]
    vehicle_type: str = "car"

FUEL_COST_PER_KM = {
    "car": 7.5,
    "bus": 2.5,
    "train": 1.5,
    "motorcycle": 3.0,
    "flight": 12.0,
    "van": 8.0,
}

class FacilitySearchRequest(BaseModel):
    lat: float
    lng: float
    radius_km: int = 10
    categories: Optional[List[str]] = None

class CarbonCalcRequest(BaseModel):
    vehicle_type: str
    distance_km: float
    passengers: int = 1
    user_email: Optional[str] = None
    mileage: Optional[float] = None

class BudgetSuggestionRequest(BaseModel):
    budget: float
    origin: str
    mode: str = "car"
    budget_type: str = "balanced" # budget, expensive, balanced
    currency: str = "INR"

class ChatRequest(BaseModel):
    session_id: str
    message: str
    user_email: Optional[str] = None
    user_name: Optional[str] = None

class WeatherRequest(BaseModel):
    lat: float
    lng: float
    location_name: Optional[str] = None

class RouteAnalysisRequest(BaseModel):
    origin: str
    destination: str
    distance_km: float
    duration_min: int
    vehicle_type: str = "car"
    user_email: Optional[str] = None

class RegisterRequest(BaseModel):
    email: str
    password: str
    role: str = "user"  # "user" or "admin"
    
class LoginRequest(BaseModel):
    email: str
    password: str
    expected_role: Optional[str] = None

class ResetPasswordRequest(BaseModel):
    email: str
    new_password: str

# ─── Hardcoded Admin Credentials ────────────────────────────────────────────
# Add or remove admin emails here. Only these can access /admin/login.
ALLOWED_ADMINS = {
    "skaiquanttechnologies@gmail.com": {"password": "Admin@987", "role": "superadmin"},   # skaiquant superadmin
}
# ─────────────────────────────────────────────────────────────────────────────

class ProfileRequest(BaseModel):
    email: str
    display_name: str
    phone: str = ""
    location: str = ""
    bio: str = ""
    gender: str = ""
    age: str = ""
    profession: str = ""
    travel_preferences: str = ""
    emergency_contact: str = ""
    preferred_language: str = "English"
    voice_gender: str = "Female"
    frequently_visited: str = ""
    onboarding_completed: Optional[bool] = False
    city: Optional[str] = ""
    state: Optional[str] = ""
    country: Optional[str] = "India"
    preferred_travel_modes: Optional[List[str]] = []
    travel_style: Optional[str] = ""
    favourite_trip_types: Optional[List[str]] = []
    eco_preference: Optional[str] = ""

# --- City Coordinates Lookup ---
# TODO: Replace with Google Places API / Geocoding API for real coordinates
CITY_COORDS = {
    "mumbai": {"name": "Mumbai", "lat": 19.076, "lng": 72.877},
    "delhi": {"name": "Delhi", "lat": 28.613, "lng": 77.209},
    "new delhi": {"name": "New Delhi", "lat": 28.613, "lng": 77.209},
    "bangalore": {"name": "Bangalore", "lat": 12.971, "lng": 77.594},
    "bengaluru": {"name": "Bangalore", "lat": 12.971, "lng": 77.594},
    "goa": {"name": "Goa", "lat": 15.299, "lng": 74.124},
    "jaipur": {"name": "Jaipur", "lat": 26.912, "lng": 75.787},
    "chennai": {"name": "Chennai", "lat": 13.082, "lng": 80.270},
    "hyderabad": {"name": "Hyderabad", "lat": 17.385, "lng": 78.486},
    "pune": {"name": "Pune", "lat": 18.520, "lng": 73.856},
    "kolkata": {"name": "Kolkata", "lat": 22.572, "lng": 88.363},
    "ahmedabad": {"name": "Ahmedabad", "lat": 23.022, "lng": 72.571},
    "lucknow": {"name": "Lucknow", "lat": 26.846, "lng": 80.946},
    "kochi": {"name": "Kochi", "lat": 9.931, "lng": 76.267},
    "udaipur": {"name": "Udaipur", "lat": 24.585, "lng": 73.712},
    "manali": {"name": "Manali", "lat": 32.239, "lng": 77.188},
    "shimla": {"name": "Shimla", "lat": 31.104, "lng": 77.171},
    "agra": {"name": "Agra", "lat": 27.176, "lng": 78.008},
    "varanasi": {"name": "Varanasi", "lat": 25.317, "lng": 83.010},
    "mysore": {"name": "Mysore", "lat": 12.295, "lng": 76.639},
    "mysuru": {"name": "Mysore", "lat": 12.295, "lng": 76.639},
    "pondicherry": {"name": "Pondicherry", "lat": 11.934, "lng": 79.829},
    "ooty": {"name": "Ooty", "lat": 11.410, "lng": 76.693},
    "darjeeling": {"name": "Darjeeling", "lat": 27.041, "lng": 88.263},
    "rishikesh": {"name": "Rishikesh", "lat": 30.086, "lng": 78.267},
    "amritsar": {"name": "Amritsar", "lat": 31.633, "lng": 74.872},
    "jodhpur": {"name": "Jodhpur", "lat": 26.238, "lng": 73.024},
    "coorg": {"name": "Coorg", "lat": 12.336, "lng": 75.806},
    "munnar": {"name": "Munnar", "lat": 10.088, "lng": 77.059},
    "kerala": {"name": "Kerala", "lat": 10.850, "lng": 76.271},
    "salem": {"name": "Salem", "lat": 11.664, "lng": 78.146},
    "london": {"name": "London", "lat": 51.507, "lng": -0.127},
    "paris": {"name": "Paris", "lat": 48.856, "lng": 2.352},
    "new york": {"name": "New York", "lat": 40.712, "lng": -74.006},
    "tokyo": {"name": "Tokyo", "lat": 35.689, "lng": 139.691},
    "singapore": {"name": "Singapore", "lat": 1.352, "lng": 103.819},
    "dubai": {"name": "Dubai", "lat": 25.204, "lng": 55.270},
    "bangkok": {"name": "Bangkok", "lat": 13.756, "lng": 100.501},
    "bali": {"name": "Bali", "lat": -8.409, "lng": 115.188},
}

def get_city_coords(name: str):
    key = name.lower().strip()
    if key in CITY_COORDS:
        return CITY_COORDS[key]
    return {"name": name.title(), "lat": 20.593 + random.uniform(-5, 5), "lng": 78.962 + random.uniform(-5, 5)}

def haversine(lat1, lon1, lat2, lon2):
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return R * 2 * math.asin(math.sqrt(a))

# Emission factors (kg CO2 per km)
EMISSION_FACTORS = {
    "car": 0.21, "suv": 0.28, "bus": 0.089, "train": 0.041,
    "flight": 0.255, "motorcycle": 0.103, "ev": 0.053, "bicycle": 0.0, "walk": 0.0, "van": 0.25,
}

FUEL_COST_PER_KM = {
    "car": 6.5, "suv": 9.0, "bus": 3.5, "train": 1.5,
    "flight": 8.0, "motorcycle": 3.0, "ev": 2.0, "bicycle": 0.0, "walk": 0.0, "van": 8.0,
}

def generate_waypoints(origin, dest, num_points=6, offset=0.0):
    waypoints = [[origin[0], origin[1]]]
    for i in range(1, num_points):
        t = i / num_points
        lat = origin[0] + t * (dest[0] - origin[0]) + offset * math.sin(t * math.pi) * random.uniform(0.5, 1.5)
        lng = origin[1] + t * (dest[1] - origin[1]) + offset * math.cos(t * math.pi) * random.uniform(0.5, 1.5)
        waypoints.append([round(lat, 4), round(lng, 4)])
    waypoints.append([dest[0], dest[1]])
    return waypoints

# TODO: Replace with Google Directions API / OSRM for real route data
def generate_mock_routes(origin_name, dest_name, vehicle_type="car"):
    origin = get_city_coords(origin_name)
    dest = get_city_coords(dest_name)
    straight_dist = haversine(origin["lat"], origin["lng"], dest["lat"], dest["lng"])

    templates = [
        {"name": "Highway Express", "dist_mult": 1.2, "time_mult": 1.0, "toll": True, "scenic": False, "traffic": "moderate"},
        {"name": "Scenic Route", "dist_mult": 1.5, "time_mult": 1.4, "toll": False, "scenic": True, "traffic": "light"},
        {"name": "Toll-Free Route", "dist_mult": 1.35, "time_mult": 1.2, "toll": False, "scenic": False, "traffic": "moderate"},
    ]
    colors = ["#0D9488", "#F59E0B", "#6366F1"]
    routes = []

    for i, t in enumerate(templates):
        dist = round(straight_dist * t["dist_mult"], 1)
        avg_speed = {"car": 60, "suv": 55, "motorcycle": 50, "bus": 45, "ev": 55, "train": 80, "flight": 700}.get(vehicle_type, 60)
        duration = round((dist / avg_speed) * 60 * t["time_mult"])
        fuel_cost = round(dist * FUEL_COST_PER_KM.get(vehicle_type, 6.5))
        toll_cost = round(dist * 2.5) if t["toll"] else 0
        carbon = round(dist * EMISSION_FACTORS.get(vehicle_type, 0.21), 2)
        offset = [0.0, 0.4, -0.3][i]
        waypoints = generate_waypoints([origin["lat"], origin["lng"]], [dest["lat"], dest["lng"]], 6, offset)

        advantages_map = {
            "Highway Express": ["Fastest route", "Well-maintained roads", "Rest stops available"],
            "Scenic Route": ["Beautiful scenery", "No toll charges", "Less traffic"],
            "Toll-Free Route": ["No toll charges", "Moderate traffic", "Multiple food stops"],
        }
        disadvantages_map = {
            "Highway Express": ["Toll charges apply", "Can be congested on weekends"],
            "Scenic Route": ["Longer travel time", "Winding roads", "Limited fuel stations"],
            "Toll-Free Route": ["Slightly longer", "Road quality varies"],
        }

        routes.append({
            "id": f"route_{i + 1}",
            "name": f"Via {t['name']}",
            "distance_km": dist,
            "duration_min": duration,
            "fuel_cost": fuel_cost,
            "toll_cost": toll_cost,
            "total_cost": fuel_cost + toll_cost,
            "carbon_kg": carbon,
            "traffic": t["traffic"],
            "is_scenic": t["scenic"],
            "has_toll": t["toll"],
            "advantages": advantages_map[t["name"]],
            "disadvantages": disadvantages_map[t["name"]],
            "waypoints": waypoints,
            "color": colors[i],
            "vehicle_type": vehicle_type,
        })

    return {
        "origin": {"name": origin["name"], "lat": origin["lat"], "lng": origin["lng"]},
        "destination": {"name": dest["name"], "lat": dest["lat"], "lng": dest["lng"]},
        "routes": routes,
    }

# TODO: Replace with OpenWeather API for real weather data
def generate_mock_weather(lat, lng, location_name=""):
    conditions = ["Clear Sky", "Partly Cloudy", "Scattered Clouds", "Light Rain", "Sunny", "Overcast"]
    risk_map = {"Clear Sky": "low", "Partly Cloudy": "low", "Scattered Clouds": "low", "Light Rain": "moderate", "Sunny": "low", "Overcast": "low"}
    condition = random.choice(conditions)
    return {
        "location": location_name or f"({lat:.2f}, {lng:.2f})",
        "temperature": round(random.uniform(18, 38), 1),
        "feels_like": round(random.uniform(20, 40), 1),
        "condition": condition,
        "humidity": random.randint(30, 90),
        "wind_speed": round(random.uniform(5, 25), 1),
        "wind_direction": random.choice(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
        "visibility_km": round(random.uniform(5, 20), 1),
        "risk_level": risk_map.get(condition, "low"),
        "alerts": [],
        "forecast": [
            {
                "day": f"Day {i + 1}",
                "temp_high": round(random.uniform(25, 40), 1),
                "temp_low": round(random.uniform(15, 25), 1),
                "condition": random.choice(conditions),
                "rain_chance": random.randint(0, 60),
            }
            for i in range(5)
        ],
    }

# TODO: Replace with Google Places API for real POI data
FACILITY_TEMPLATES = {
    "restaurant": ["Highway Spice Kitchen", "Desi Dhaba", "Quick Bites Express", "Road Trip Cafe", "Green Leaf Restaurant", "Punjabi Tadka"],
    "hotel": ["Rest Easy Lodge", "Highway Star Hotel", "Budget Inn", "Comfort Stay", "Road Runner Motel"],
    "hospital": ["City General Hospital", "24x7 Medical Center", "Life Care Hospital", "Emergency Hub"],
    "fuel": ["Indian Oil Pump", "HP Fuel Station", "Bharat Petroleum", "Shell Fuel Stop"],
    "ev_charging": ["Tata EV Charge Point", "ChargeZone Station", "EV Power Hub", "Ather Grid"],
    "restroom": ["Clean Stop Restroom", "Highway Washroom", "Rest Area Facility"],
    "entertainment": ["Fun Zone Arcade", "Adventure Park", "Bowling Alley"],
    "park": ["Green Valley Park", "Lakeside Garden", "Nature Walk Trail", "Hilltop Point"],
    "shopping": ["Highway Mall", "Local Market Hub", "Souvenir Shop", "Artisan Store"],
    "clinic": ["24/7 Health Clinic", "Quick Care Clinic", "Family Health Center"],
}

def generate_mock_facilities(lat, lng, radius_km=10, categories=None):
    if categories is None:
        categories = list(FACILITY_TEMPLATES.keys())
    facilities = []
    for cat in categories:
        if cat not in FACILITY_TEMPLATES:
            continue
        names = FACILITY_TEMPLATES[cat]
        for _ in range(random.randint(2, 4)):
            offset_lat = random.uniform(-radius_km / 111, radius_km / 111)
            offset_lng = random.uniform(-radius_km / 111, radius_km / 111)
            fac_lat = round(lat + offset_lat, 5)
            fac_lng = round(lng + offset_lng, 5)
            dist = haversine(lat, lng, fac_lat, fac_lng)
            facilities.append({
                "id": str(uuid.uuid4())[:8],
                "name": f"{random.choice(names)} #{random.randint(1, 99)}",
                "category": cat,
                "lat": fac_lat,
                "lng": fac_lng,
                "rating": round(random.uniform(3.0, 5.0), 1),
                "distance_km": round(dist, 1),
                "is_open": random.choice([True, True, True, False]),
                "price_level": random.choice(["$", "$$", "$$$"]),
            })
    return sorted(facilities, key=lambda x: x["distance_km"])

def generate_budget_destinations(budget, origin_name, mode="car", budget_type="balanced"):
    origin = get_city_coords(origin_name)
    destinations = [
        {"name": "Goa", "lat": 15.299, "lng": 74.124, "base_cost": 15000, "highlight": "Beach paradise with vibrant nightlife", "image": "goa", "popularity": 95, "types": ["beach", "nightlife", "seafood"], "address": "North & South Goa, India", "description": "Goa is a state on the southwestern coast of India within the region known as the Konkan. It is famous for its beaches, ranging from popular stretches at Baga and Palolem to those in laid-back fishing villages such as Agonda. Goa also has a unique blend of Indian and Portuguese cultures, visible in its architecture, cuisine, and lifestyle."},
        {"name": "Udaipur", "lat": 24.585, "lng": 73.712, "base_cost": 20000, "highlight": "City of Lakes & royal palaces", "image": "udaipur", "popularity": 88, "types": ["lakes", "royal", "romantic"], "address": "Rajasthan, India", "description": "Udaipur, formerly the capital of the Mewar Kingdom, is a city in the western Indian state of Rajasthan. Founded by Maharana Udai Singh II in 1559, it’s set around a series of artificial lakes and is known for its lavish royal residences. City Palace, overlooking Lake Pichola, is a monumental complex of 11 palaces, courtyards and gardens, famed for its intricate peacock mosaics."},
        {"name": "Jaipur", "lat": 26.912, "lng": 75.787, "base_cost": 12000, "highlight": "Pink City with rich heritage", "image": "jaipur", "popularity": 92, "types": ["heritage", "culture", "shopping"], "address": "Rajasthan, India", "description": "Jaipur is the capital of India’s Rajasthan state. It evokes the royal family that once ruled the region and that, in 1727, founded what is now called the Old City, or “Pink City” for its trademark building color. At the center of its stately street grid stands the opulent, colonnaded City Palace complex. With gardens, courtyards and museums, part of it is still a royal residence."},
        {"name": "Manali", "lat": 32.239, "lng": 77.188, "base_cost": 25000, "highlight": "Snow-capped mountains & adventure", "image": "manali", "popularity": 90, "types": ["mountains", "adventure", "snow"], "address": "Himachal Pradesh, India", "description": "Manali is a high-altitude Himalayan resort town in India’s northern Himachal Pradesh state. It has a reputation as a backpacking center and honeymoon destination. Set on the Beas River, it’s a gateway for skiing in the Solang Valley and trekking in Parvati Valley. It's also a jumping-off point for paragliding, rafting and mountaineering in the Pir Panjal mountains."},
        {"name": "Pondicherry", "lat": 11.934, "lng": 79.829, "base_cost": 18000, "highlight": "French Riviera of India", "image": "pondicherry", "popularity": 85, "types": ["french-quarter", "beach", "spiritual"], "address": "Puducherry, India", "description": "Pondicherry (or Puducherry), a French colonial settlement in India until 1954, is now a Union Territory town bounded by the southeastern Tamil Nadu state. Its French legacy is preserved in its French Quarter, with tree-lined streets, mustard-colored colonial villas and chic boutiques. A seaside promenade runs along the Bay of Bengal and passes several statues, including a 4m-high Gandhi Memorial."},
        {"name": "Rishikesh", "lat": 30.086, "lng": 78.267, "base_cost": 10000, "highlight": "Yoga & adventure capital", "image": "rishikesh", "popularity": 82, "types": ["yoga", "rafting", "spiritual"], "address": "Uttarakhand, India", "description": "Rishikesh is a city in India’s northern state of Uttarakhand, in the Himalayan foothills beside the Ganges River. The river is considered holy, and the city is renowned as a center for studying yoga and meditation. Temples and ashrams (centers for spiritual studies) line the eastern bank around Swarg Ashram, a traffic-free, alcohol-free and vegetarian enclave upstream from Rishikesh town."},
        {"name": "Ooty", "lat": 11.410, "lng": 76.693, "base_cost": 14000, "highlight": "Queen of Hill Stations", "image": "ooty", "popularity": 80, "types": ["hills", "tea-gardens", "lake"], "address": "Tamil Nadu, India", "description": "Ooty (short for Udhagamandalam) is a resort town in the Western Ghats mountains, in southern India's Tamil Nadu state. Founded by the British as a summer resort, it retains a working steam railway. Other reminders of its colonial past include Stone House, a 19th-century residence, and the circa-1829 St. Stephen’s Church. Its 55-acre Government Botanical Garden lies on the slopes of Doddabetta Peak."},
        {"name": "Darjeeling", "lat": 27.041, "lng": 88.263, "base_cost": 22000, "highlight": "Tea gardens & Himalayan views", "image": "darjeeling", "popularity": 78, "types": ["tea", "himalayas", "toy-train"], "address": "West Bengal, India", "description": "Darjeeling is a town in India’s West Bengal state, in the Himalayan foothills. Once a summer resort for the British Raj elite, it remains the terminus of the narrow-gauge Darjeeling Himalayan Railway, or “Toy Train,” completed in 1881. It's famed for the distinctive black tea grown on plantations that dot its surrounding slopes. Its backdrop is Mt. Kanchenjunga, among the world’s highest peaks."},
        {"name": "Mysore", "lat": 12.295, "lng": 76.639, "base_cost": 11000, "highlight": "Royal heritage & sandalwood city", "image": "mysore", "popularity": 84, "types": ["palace", "heritage", "yoga"], "address": "Karnataka, India", "description": "Mysore (or Mysuru), a city in India's southwestern Karnataka state, was the capital of the Kingdom of Mysore from 1399 to 1947. At its center is the opulent Mysore Palace, seat of the former ruling Wodeyar dynasty. The palace blends Hindu, Islamic, Gothic and Rajput styles. Mysore is also home to the centuries-old Devaraja Market, filled with spices, silk and sandalwood."},
        {"name": "Shimla", "lat": 31.104, "lng": 77.171, "base_cost": 16000, "highlight": "Colonial hill station charm", "image": "shimla", "popularity": 87, "types": ["colonial", "hills", "snow"], "address": "Himachal Pradesh, India", "description": "Shimla is the capital of the northern Indian state of Himachal Pradesh, in the Himalayan foothills. Once the summer capital of British India, it remains the terminus of the narrow-gauge Kalka-Shimla Railway, completed in 1903. It’s also known for the handicraft shops that line The Ridge, a popular pedestrian avenue, as well as the Lakkar Bazar, a market specializing in wooden toys and crafts."},
        {"name": "Varanasi", "lat": 25.317, "lng": 83.010, "base_cost": 8000, "highlight": "Spiritual heart of India", "image": "varanasi", "popularity": 94, "types": ["spiritual", "ghats", "culture"], "address": "Uttar Pradesh, India", "description": "Varanasi is a city in the northern Indian state of Uttar Pradesh dating to the 11th century B.C. Regarded as the spiritual capital of India, the city draws Hindu pilgrims who bathe in the Ganges River’s sacred waters and perform funeral rites. Along the city's winding streets are some 2,000 temples, including Kashi Vishwanath, the “Golden Temple,” dedicated to the Hindu god Shiva."},
        {"name": "Agra", "lat": 27.176, "lng": 78.008, "base_cost": 9000, "highlight": "Home of the Taj Mahal", "image": "agra", "popularity": 98, "types": ["wonder-of-world", "heritage", "history"], "address": "Uttar Pradesh, India", "description": "Agra is a city in northern India’s Uttar Pradesh state. It's home to the iconic Taj Mahal, a mausoleum built for the Mughal ruler Shah Jahan’s wife, Mumtaz Mahal (who died in childbirth in 1631). The imposing main building features a massive dome and intricately carved white marble inlaid with precious stones. This is set behind a reflecting pool inside a courtyard defined by 4 minarets."},
        {"name": "Munnar", "lat": 10.088, "lng": 77.059, "base_cost": 16000, "highlight": "Emerald tea plantations", "image": "munnar", "popularity": 81, "types": ["tea", "hills", "nature"], "address": "Kerala, India", "description": "Munnar is a town in the Western Ghats mountain range in India’s Kerala state. A former resort for the British Raj elite, it's surrounded by rolling hills dotted with tea plantations established in the late 19th century. Eravikulam National Park, a habitat for the endangered mountain goat Nilgiri tahr, is home to the Lakkam Waterfalls, hiking trails and 2,695m-tall Anamudi Peak."},
        {"name": "Coorg", "lat": 12.336, "lng": 75.806, "base_cost": 13000, "highlight": "Coffee country & misty hills", "image": "coorg", "popularity": 79, "types": ["coffee", "waterfalls", "hills"], "address": "Karnataka, India", "description": "Kodagu is a rural district in the southwest Indian state of Karnataka. In the area’s north, Madikeri Fort features 2 life-size elephant statues. Nearby, the Hindu Omkareshwara Temple is a mix of Gothic and Islamic styles. To the northwest, the cascading Abbey Falls are surrounded by spice plantations. The region is also known for its coffee production and lush, misty landscape."},
    ]
    
    results = []
    for dest in destinations:
        dist = haversine(origin["lat"], origin["lng"], dest["lat"], dest["lng"])
        road_dist = round(dist * 1.3)
        
        # 1. Estimate travel cost based on transport mode
        cost_per_km = FUEL_COST_PER_KM.get(mode, 6.5)
        travel_cost = round(road_dist * cost_per_km)
        
        # 2. Estimate local expenses based on budget type
        expense_mult = {"budget": 0.7, "balanced": 1.0, "expensive": 1.8}.get(budget_type, 1.0)
        hotel_cost = round(random.uniform(1500, 4000) * expense_mult)
        food_cost = round(random.uniform(1000, 2500) * expense_mult)
        entry_fees = round(random.uniform(500, 1500))
        
        local_expenses = hotel_cost + food_cost + entry_fees
        total_estimated_cost = travel_cost + local_expenses + dest["base_cost"]
        
        # 3. Compute remaining budget
        remaining = budget - total_estimated_cost
        
        # 4. Classify destination
        status = "Within budget"
        if remaining < 0:
            if abs(remaining) < budget * 0.2:
                status = "Slightly expensive"
            else:
                status = "Over budget"
        
        # 5. Travel time calculation
        avg_speed = {"car": 60, "bus": 45, "motorcycle": 50, "train": 70, "flight": 700}.get(mode, 60)
        travel_time_min = round((road_dist / avg_speed) * 60)
        
        rating = round(random.uniform(4.0, 4.9), 1)
        
        results.append({
            "id": str(uuid.uuid4())[:8],
            "name": dest["name"],
            "lat": dest["lat"],
            "lng": dest["lng"],
            "distance_km": road_dist,
            "travel_time_min": travel_time_min,
            "travel_time_str": f"{travel_time_min // 60}h {travel_time_min % 60}m",
            "travel_cost": travel_cost,
            "local_expenses": local_expenses,
            "total_cost": total_estimated_cost,
            "remaining_budget": remaining,
            "status": status,
            "best_transport": mode.title(),
            "rating": rating,
            "popularity": dest["popularity"],
            "highlight": dest["highlight"],
            "types": dest["types"],
            "address": dest["address"],
            "description": dest["description"],
            "user_ratings_total": dest["popularity"] * 12, # Mocking review count
            "photoUrl": {
                "Goa": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80",
                "Udaipur": "https://images.unsplash.com/photo-1620577822003-88220f1807d2?auto=format&fit=crop&w=800&q=80",
                "Jaipur": "https://images.unsplash.com/photo-1599661046289-e31887846eac?auto=format&fit=crop&w=800&q=80",
                "Manali": "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80",
                "Pondicherry": "https://images.unsplash.com/photo-1582290327318-7b95a897b2bc?auto=format&fit=crop&w=800&q=80",
                "Rishikesh": "https://images.unsplash.com/photo-1545105511-92d308f86873?auto=format&fit=crop&w=800&q=80",
                "Ooty": "https://images.unsplash.com/photo-1616715610086-63d038318ca4?auto=format&fit=crop&w=800&q=80",
                "Darjeeling": "https://images.unsplash.com/photo-1544468266-6a8948003cd7?auto=format&fit=crop&w=800&q=80",
                "Mysore": "https://images.unsplash.com/photo-1589136142558-9dec989719b3?auto=format&fit=crop&w=800&q=80",
                "Shimla": "https://images.unsplash.com/photo-1597041066774-fa4e38209893?auto=format&fit=crop&w=800&q=80",
                "Varanasi": "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80",
                "Agra": "https://images.unsplash.com/photo-1564507592333-c60657451ddc?auto=format&fit=crop&w=800&q=80",
                "Munnar": "https://images.unsplash.com/photo-1593181629936-11c609b8db9b?auto=format&fit=crop&w=800&q=80",
                "Coorg": "https://images.unsplash.com/photo-1580880313506-692558667c4a?auto=format&fit=crop&w=800&q=80"
            }.get(dest["name"], "https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=800&q=80")
        })

    # 6. Rank destinations
    # Ranking score heuristic: budget compatibility (status) > rating > popularity > travel time (lower is better)
    def ranking_score(d):
        status_score = {"Within budget": 100, "Slightly expensive": 50, "Over budget": 0}.get(d["status"], 0)
        return status_score * 10 + d["rating"] * 20 + d["popularity"] * 5 - (d["travel_time_min"] / 60) * 2

    ranked_results = sorted(results, key=ranking_score, reverse=True)
    return ranked_results[:10] # Return top 10

# --- API Endpoints ---

@api_router.get("/")
async def root():
    return {"message": "TheesAI API is running"}

@api_router.post("/auth/register")
async def register_user(req: RegisterRequest):
    if not db_available:
        # Mock registration
        if req.email in MOCK_USERS_DB:
            raise HTTPException(status_code=400, detail="Email already registered")
        MOCK_USERS_DB[req.email] = {
            "id": str(uuid.uuid4()),
            "email": req.email,
            "password": req.password,
            "role": req.role,
        }
        return {"message": "User registered mock mode (No DB)", "user": {"email": req.email, "role": req.role}}
    
    existing = await db.users.find_one({"email": req.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user_doc = {
        "id": str(uuid.uuid4()),
        "email": req.email,
        "password": req.password, # Plain text for demonstration only (Use bcrypt in production)
        "role": req.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    return {"message": "User registered successfully", "user": {"email": req.email, "role": req.role}}

@api_router.post("/auth/login")
async def login_user(req: LoginRequest):
    # ── 1. Check hardcoded admin list FIRST (works with or without DB) ──
    if req.email in ALLOWED_ADMINS:
        admin_data = ALLOWED_ADMINS[req.email]
        # Allow Google OAuth placeholder or the exact password
        if req.password != admin_data["password"] and not req.password.startswith("google_oauth_"):
            raise HTTPException(status_code=401, detail="Incorrect password for admin account.")
            
        if req.expected_role and req.expected_role != admin_data["role"]:
            # Admins/Superadmins are allowed everywhere, including 'user' portal
            if req.expected_role == "admin" and admin_data["role"] != "superadmin":
                raise HTTPException(status_code=403, detail="This account requires admin privileges.")
            
        return {
            "access_token": f"{admin_data['role']}-jwt-token-secure",
            "user": {
                "email": req.email, 
                "role": admin_data["role"], 
                "displayName": "System Administrator" if admin_data["role"]=="superadmin" else "Platform Admin",
                "organization_id": "platform"
            }
        }

    # ── 2. Regular user login ──
    if not db_available:
        user = MOCK_USERS_DB.get(req.email)
        if not user or user.get("password") != req.password:
            # Fallback for Google Users who didn't register explicitly first
            if req.password.startswith("google_oauth_"):
                user = {"email": req.email, "password": req.password, "role": "user", "status": "active"}
                MOCK_USERS_DB[req.email] = user
            else:
                raise HTTPException(status_code=401, detail="Invalid email or password.")
        
        # Check suspension
        if user.get("status", "active") != "active":
            raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")

        if req.expected_role:
            # Expected 'admin' matches either 'admin' or 'superadmin' roles
            if req.expected_role == "admin":
                if user.get("role") not in ["admin", "superadmin"]:
                    raise HTTPException(status_code=403, detail="Access denied. You are not an admin.")
            elif user.get("role") != req.expected_role:
                raise HTTPException(status_code=403, detail="Access denied. You are not authorized for this portal.")
        
        return {
            "access_token": "mock-jwt-token-123",
            "user": {
                "email": user.get("email"),
                "role": user.get("role", "user"),
                "displayName": user.get("display_name") or user.get("displayName", ""),
                "phone": user.get("phone", ""),
                "location": user.get("location", ""),
                "bio": user.get("bio", ""),
                "gender": user.get("gender", ""),
                "age": user.get("age", ""),
                "profession": user.get("profession", ""),
                "travelPreferences": user.get("travel_preferences", ""),
                "emergencyContact": user.get("emergency_contact", ""),
                "preferredLanguage": user.get("preferred_language", "English"),
                "voiceGender": user.get("voice_gender", "Female"),
                "frequentlyVisited": user.get("frequently_visited", ""),
                "onboarding_completed": user.get("onboarding_completed", False),
                "city": user.get("city", ""),
                "state": user.get("state", ""),
                "country": user.get("country", "India"),
                "preferred_travel_modes": user.get("preferred_travel_modes", []),
                "travel_style": user.get("travel_style", ""),
                "favourite_trip_types": user.get("favourite_trip_types", []),
                "eco_preference": user.get("eco_preference", ""),
                "organization_id": user.get("organization_id", None)
            }
        }

    user = await db.users.find_one({"email": req.email, "password": req.password})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    # Check suspension
    if user.get("status", "active") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")

    if req.expected_role:
        if req.expected_role == "admin":
            if user.get("role") not in ["admin", "superadmin"]:
                raise HTTPException(status_code=403, detail="Access denied. You do not have permissions.")
        elif user.get("role") != req.expected_role:
            raise HTTPException(status_code=403, detail="Access denied. You are not authorized for this portal.")

    return {
        "access_token": "mock-jwt-token-123",
        "user": {
            "email": user["email"],
            "role": user["role"],
            "displayName": user.get("display_name", ""),
            "phone": user.get("phone", ""),
            "location": user.get("location", ""),
            "bio": user.get("bio", ""),
            "gender": user.get("gender", ""),
            "age": user.get("age", ""),
            "profession": user.get("profession", ""),
            "travelPreferences": user.get("travel_preferences", ""),
            "emergencyContact": user.get("emergency_contact", ""),
            "preferredLanguage": user.get("preferred_language", "English"),
            "voiceGender": user.get("voice_gender", "Female"),
            "frequentlyVisited": user.get("frequently_visited", ""),
            "onboarding_completed": user.get("onboarding_completed", False),
            "city": user.get("city", ""),
            "state": user.get("state", ""),
            "country": user.get("country", "India"),
            "preferred_travel_modes": user.get("preferred_travel_modes", []),
            "travel_style": user.get("travel_style", ""),
            "favourite_trip_types": user.get("favourite_trip_types", []),
            "eco_preference": user.get("eco_preference", ""),
            "organization_id": user.get("organization_id", None)
        }
    }

@api_router.get("/auth/profile/{email}")
async def get_profile(email: str):
    """Return the saved profile fields for a user (used after login to restore profile)."""
    if not db_available:
        user = MOCK_USERS_DB.get(email)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "email": user.get("email", email),
            "displayName": user.get("display_name", ""),
            "phone": user.get("phone", ""),
            "location": user.get("location", ""),
            "bio": user.get("bio", ""),
            "gender": user.get("gender", ""),
            "age": user.get("age", ""),
            "profession": user.get("profession", ""),
            "travelPreferences": user.get("travel_preferences", ""),
            "emergencyContact": user.get("emergency_contact", ""),
            "preferredLanguage": user.get("preferred_language", "English"),
            "voiceGender": user.get("voice_gender", "Female"),
            "frequentlyVisited": user.get("frequently_visited", ""),
            "onboarding_completed": user.get("onboarding_completed", False),
            "city": user.get("city", ""),
            "state": user.get("state", ""),
            "country": user.get("country", "India"),
            "preferred_travel_modes": user.get("preferred_travel_modes", []),
            "travel_style": user.get("travel_style", ""),
            "favourite_trip_types": user.get("favourite_trip_types", []),
            "eco_preference": user.get("eco_preference", "")
        }

    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "email": user.get("email", email),
        "displayName": user.get("display_name", ""),
        "phone": user.get("phone", ""),
        "location": user.get("location", ""),
        "bio": user.get("bio", ""),
        "gender": user.get("gender", ""),
        "age": user.get("age", ""),
        "profession": user.get("profession", ""),
        "travelPreferences": user.get("travel_preferences", ""),
        "emergencyContact": user.get("emergency_contact", ""),
        "preferredLanguage": user.get("preferred_language", "English"),
        "voiceGender": user.get("voice_gender", "Female"),
        "frequentlyVisited": user.get("frequently_visited", ""),
        "onboarding_completed": user.get("onboarding_completed", False),
        "city": user.get("city", ""),
        "state": user.get("state", ""),
        "country": user.get("country", "India"),
        "preferred_travel_modes": user.get("preferred_travel_modes", []),
        "travel_style": user.get("travel_style", ""),
        "favourite_trip_types": user.get("favourite_trip_types", []),
        "eco_preference": user.get("eco_preference", "")
    }

@api_router.post("/auth/profile")
async def update_profile(req: ProfileRequest):
    if not db_available:
        if req.email not in MOCK_USERS_DB:
            MOCK_USERS_DB[req.email] = {"email": req.email, "password": "", "role": "user"}
        
        MOCK_USERS_DB[req.email].update({
            "display_name": req.display_name, 
            "phone": req.phone,
            "location": req.location,
            "bio": req.bio,
            "gender": req.gender,
            "age": req.age,
            "profession": req.profession,
            "travel_preferences": req.travel_preferences,
            "emergency_contact": req.emergency_contact,
            "preferred_language": req.preferred_language,
            "voice_gender": req.voice_gender,
            "frequently_visited": req.frequently_visited,
            "onboarding_completed": req.onboarding_completed,
            "city": req.city,
            "state": req.state,
            "country": req.country,
            "preferred_travel_modes": req.preferred_travel_modes,
            "travel_style": req.travel_style,
            "favourite_trip_types": req.favourite_trip_types,
            "eco_preference": req.eco_preference
        })
        return {"message": "Profile updated mock mode (No DB)"}
        
    result = await db.users.update_one(
        {"email": req.email},
        {"$set": {
            "display_name": req.display_name, 
            "phone": req.phone,
            "location": req.location,
            "bio": req.bio,
            "gender": req.gender,
            "age": req.age,
            "profession": req.profession,
            "travel_preferences": req.travel_preferences,
            "emergency_contact": req.emergency_contact,
            "preferred_language": req.preferred_language,
            "voice_gender": req.voice_gender,
            "frequently_visited": req.frequently_visited,
            "onboarding_completed": req.onboarding_completed,
            "city": req.city,
            "state": req.state,
            "country": req.country,
            "preferred_travel_modes": req.preferred_travel_modes,
            "travel_style": req.travel_style,
            "favourite_trip_types": req.favourite_trip_types,
            "eco_preference": req.eco_preference,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
        
    return {"message": "Profile updated successfully"}

@api_router.post("/auth/reset-password")
async def reset_password(req: ResetPasswordRequest):
    if not db_available:
        return {"message": "Password reset in mock mode"}
        
    result = await db.users.update_one(
        {"email": req.email},
        {"$set": {"password": req.new_password}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="No account found with that email address.")
        
    return {"message": "Password successfully reset"}


@api_router.get("/auth/users")
async def get_all_users():
    if not db_available:
        return {"users": [
            {"_id": "demo-001", "email": "alice@example.com", "role": "user", "display_name": "Alice Demo", "phone": "+91 9876543210", "created_at": "2026-05-01T10:00:00Z", "trips": 5, "last_active": "2026-05-22T14:30:00Z"},
            {"_id": "demo-002", "email": "bob@example.com", "role": "user", "display_name": "Bob Demo", "phone": "", "created_at": "2026-05-10T08:00:00Z", "trips": 2, "last_active": "2026-05-20T09:00:00Z"},
        ]}

    cursor = db.users.find({}, {"password": 0})
    users = await cursor.to_list(length=100)

    for user in users:
        uid = str(user["_id"])
        user["_id"] = uid
        # Count all activity for each user
        try:
            t_count = await db.trips.count_documents({"user_email": user["email"]})
            c_count = await db.carbon_logs.count_documents({"user_email": user["email"]})
            ch_count = await db.chat_messages.count_documents({"user_email": user["email"]})
            user["trips"] = t_count
            user["total_activity"] = t_count + c_count + ch_count
        except Exception:
            user["trips"] = 0
            user["total_activity"] = 0

    return {"users": users}

@api_router.get("/admin/activity")
async def get_admin_activity():
    """Returns recent activity feed across all users for the admin dashboard."""
    if not db_available:
        return {"activity": [
            {"type": "route_compare", "user": "alice@example.com", "detail": "Mumbai → Goa (car)", "timestamp": "2026-05-22T14:30:00Z"},
            {"type": "carbon_calc",  "user": "bob@example.com",   "detail": "Car, 320km, 1 pax → 67.2 kg CO2", "timestamp": "2026-05-22T10:15:00Z"},
            {"type": "route_compare", "user": "alice@example.com", "detail": "Delhi → Jaipur (train)", "timestamp": "2026-05-21T18:00:00Z"},
        ]}

    activity = []
    try:
        trips_cursor = db.trips.find({}, {"_id": 0}).sort("created_at", -1).limit(50)
        trips = await trips_cursor.to_list(length=50)
        for t in trips:
            activity.append({
                "type": "route_compare",
                "user": t.get("user_email", "unknown"),
                "detail": f"{t.get('origin','?')} → {t.get('destination','?')} ({t.get('vehicle_type','car')})",
                "timestamp": t.get("created_at", "")
            })
    except Exception as e:
        logging.error(f"Activity fetch error: {e}")

    try:
        carbon_cursor = db.carbon_logs.find({}, {"_id": 0}).sort("created_at", -1).limit(30)
        carbon_logs = await carbon_cursor.to_list(length=30)
        for c in carbon_logs:
            activity.append({
                "type": "carbon_calc",
                "user": c.get("user_email", "unknown"),
                "detail": f"{c.get('vehicle_type','?')}, {c.get('distance_km','?')}km → {c.get('total_emissions_kg','?')} kg CO2",
                "timestamp": c.get("created_at", "")
            })
    except Exception as e:
        logging.error(f"Carbon log fetch error: {e}")

    activity.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return {"activity": activity[:60]}

@api_router.get("/admin/user-activity/{user_email}")
async def get_user_activity(user_email: str):
    """Returns all activity (trips, carbon checks, chat) for a specific user."""
    if not db_available:
        # Return rich mock data for demo
        return {"email": user_email, "trips": [
            {"type": "route_compare", "origin": "Mumbai", "destination": "Goa", "vehicle_type": "car", "created_at": "2026-05-22T14:30:00Z"},
            {"type": "route_compare", "origin": "Delhi", "destination": "Jaipur", "vehicle_type": "train", "created_at": "2026-05-21T18:00:00Z"},
        ], "carbon_logs": [
            {"vehicle_type": "car", "distance_km": 320, "total_emissions_kg": 67.2, "passengers": 1, "created_at": "2026-05-22T10:15:00Z"},
        ], "chat_count": 5}

    trips, carbon_logs, chat_count = [], [], 0
    try:
        trips_cursor = db.trips.find({"user_email": user_email}, {"_id": 0}).sort("created_at", -1).limit(50)
        trips = await trips_cursor.to_list(length=50)
    except Exception as e:
        logging.error(f"User trips fetch error: {e}")
    try:
        carbon_cursor = db.carbon_logs.find({"user_email": user_email}, {"_id": 0}).sort("created_at", -1).limit(50)
        carbon_logs = await carbon_cursor.to_list(length=50)
    except Exception as e:
        logging.error(f"User carbon logs fetch error: {e}")
    try:
        chat_count = await db.chat_messages.count_documents({"user_email": user_email})
    except Exception:
        chat_count = 0

    user_profile = {}
    try:
        user_doc = await db.users.find_one({"email": user_email}, {"password": 0, "_id": 0})
        if user_doc:
            user_profile = user_doc
    except Exception as e:
        logging.error(f"User profile fetch error: {e}")

    return {
        "email": user_email, 
        "profile": user_profile, 
        "trips": trips, 
        "carbon_logs": carbon_logs, 
        "chat_count": chat_count
    }

@api_router.post("/route-compare")
async def route_compare(req: RouteCompareRequest):
    result = generate_mock_routes(req.origin, req.destination, req.vehicle_type)
    if db_available:
        try:
            trip_doc = {
                "id": str(uuid.uuid4()),
                "user_email": req.user_email,
                "origin": req.origin,
                "destination": req.destination,
                "vehicle_type": req.vehicle_type,
                "routes_count": len(result["routes"]),
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            await db.trips.insert_one(trip_doc)
        except Exception as e:
            logging.error(f"Failed to log trip: {e}")
    return result

async def multi_destination_compare(req: MultiDestRequest):
    comparisons = []
    for dest in req.destinations:
        result = generate_mock_routes(req.origin, dest, req.vehicle_type)
        comparisons.append(result)
    return {"origin": req.origin, "comparisons": comparisons}

@api_router.post("/journey-assistant")
async def journey_assistant(req: FacilitySearchRequest):
    facilities = generate_mock_facilities(req.lat, req.lng, req.radius_km, req.categories)
    return {"lat": req.lat, "lng": req.lng, "radius_km": req.radius_km, "facilities": facilities, "total": len(facilities)}

@api_router.post("/weather-intelligence")
async def weather_intelligence(req: WeatherRequest):
    return generate_mock_weather(req.lat, req.lng, req.location_name)

@api_router.post("/carbon-calculator")
async def carbon_calculator(req: CarbonCalcRequest):
    factor = EMISSION_FACTORS.get(req.vehicle_type, 0.21)
    total = round(req.distance_km * factor, 2)
    per_person = round(total / max(req.passengers, 1), 2)
    comparison = {vt: round(req.distance_km * f, 2) for vt, f in EMISSION_FACTORS.items()}

    eco_suggestions = []
    if req.vehicle_type in ["car", "suv", "van"]:
        eco_suggestions = ["Consider carpooling to share emissions", "Switch to an EV for 75% lower emissions", "Take the train for 80% lower emissions", "Combine errands to reduce total distance"]
    elif req.vehicle_type == "flight":
        eco_suggestions = ["Consider train for distances under 500km", "Choose direct flights to reduce emissions", "Offset your carbon footprint via verified programs"]
    elif req.vehicle_type == "motorcycle":
        eco_suggestions = ["Consider public transport for daily commute", "Group rides reduce per-person emissions", "Electric two-wheelers are a great alternative"]
    else:
        eco_suggestions = ["Great choice! Your mode of transport has lower emissions", "Consider walking or cycling for short distances"]

    fuel_cost = None
    if req.mileage and req.mileage > 0:
        fuel_price = 104.0
        fuel_cost = round((req.distance_km / req.mileage) * fuel_price, 2)

    result = {
        "vehicle_type": req.vehicle_type,
        "distance_km": req.distance_km,
        "passengers": req.passengers,
        "total_emissions_kg": total,
        "per_person_emissions_kg": per_person,
        "eco_suggestions": eco_suggestions,
        "comparison": comparison,
        "trees_equivalent": round(total / 21.77, 2),
        "user_email": req.user_email,
        "mileage": req.mileage,
        "fuel_cost": fuel_cost,
    }
    if db_available:
        try:
            log_doc = {"id": str(uuid.uuid4()), **result, "created_at": datetime.now(timezone.utc).isoformat()}
            await db.carbon_logs.insert_one(log_doc)
        except Exception as e:
            logging.error(f"Failed to log carbon calc: {e}")
    return result

@api_router.post("/destination-suggestions")
async def destination_suggestions(req: BudgetSuggestionRequest):
    destinations = generate_budget_destinations(req.budget, req.origin, req.mode, req.budget_type)
    return {"budget": req.budget, "currency": req.currency, "origin": req.origin, "mode": req.mode, "budget_type": req.budget_type, "destinations": destinations}

@api_router.post("/analyze-route")
async def analyze_route(req: RouteAnalysisRequest):
    # Log the searched route to MongoDB since frontend calls this directly
    if db_available and req.user_email:
        try:
            trip_doc = {
                "id": str(uuid.uuid4()),
                "user_email": req.user_email,
                "origin": req.origin,
                "destination": req.destination,
                "vehicle_type": req.vehicle_type,
                "distance_km": req.distance_km,
                "duration_min": req.duration_min,
                "routes_count": 1,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            await db.trips.insert_one(trip_doc)
        except Exception as e:
            logging.error(f"Failed to log trip from analyze_route: {e}")

    # This endpoint provides detailed traffic and toll analysis for a route
    # In a real app, this would query a Traffic API and a Toll API
    
    # Simulate traffic analysis
    traffic_levels = ["Light", "Moderate", "Heavy", "Very Heavy"]
    traffic_level = random.choice(traffic_levels)
    delay_min = 0
    if traffic_level == "Moderate": delay_min = random.randint(5, 15)
    elif traffic_level == "Heavy": delay_min = random.randint(15, 45)
    elif traffic_level == "Very Heavy": delay_min = random.randint(45, 90)
    
    # Simulate toll analysis
    has_tolls = req.distance_km > 50 and random.random() > 0.3
    toll_amount = 0
    toll_points = []
    if has_tolls:
        num_tolls = max(1, int(req.distance_km / 100))
        for i in range(num_tolls):
            amt = random.choice([45, 90, 120, 180, 240])
            toll_amount += amt
            toll_points.append({
                "name": f"Toll Plaza {i+1}",
                "amount": amt,
                "distance_from_origin": round(random.uniform(10, req.distance_km - 10), 1)
            })
    
    # Suggestions based on analysis
    peak_hours = "8:00 AM - 10:30 AM" if random.random() > 0.5 else "5:30 PM - 8:00 PM"
    road_condition = random.choice(["Excellent", "Good", "Under Maintenance", "Fair"])
    speed_impact = "15% slower" if traffic_level == "Moderate" else "40% slower" if traffic_level == "Heavy" else "65% slower" if traffic_level == "Very Heavy" else "No impact"
    
    suggestions = []
    if traffic_level in ["Heavy", "Very Heavy"]:
        suggestions.append(f"Traffic is currently {speed_impact} than usual due to {traffic_level.lower()} congestion.")
        suggestions.append(f"Road condition is {road_condition.lower()} - drive carefully.")
        suggestions.append("Starting 30 minutes later might reduce travel time significantly.")
    else:
        suggestions.append(f"Current traffic status is {traffic_level.lower()} with {speed_impact}.")
        suggestions.append(f"Road condition: {road_condition}. Optimal for travel.")
        
    if has_tolls:
        suggestions.append(f"Ensure your FASTag is active with at least ₹{toll_amount} balance.")
    
    return {
        "origin": req.origin,
        "destination": req.destination,
        "traffic": {
            "level": traffic_level,
            "estimated_delay_min": delay_min,
            "status": "Clear" if traffic_level == "Light" else "Congested" if traffic_level in ["Heavy", "Very Heavy"] else "Fair",
            "peak_hours": peak_hours,
            "road_condition": road_condition,
            "speed_impact": speed_impact,
            "last_updated": datetime.now(timezone.utc).isoformat()
        },
        "tolls": {
            "has_tolls": has_tolls,
            "total_amount": toll_amount,
            "currency": "INR",
            "toll_points": toll_points
        },
        "analysis_summary": f"Route from {req.origin} to {req.destination} is approximately {req.distance_km}km. Traffic is currently {traffic_level.lower()} with an estimated delay of {delay_min} minutes. " + 
                          (f"Total tolls expected: ₹{toll_amount}." if has_tolls else "No significant tolls detected."),
        "recommendations": suggestions
    }

@api_router.post("/chat")
async def chat_endpoint(req: ChatRequest):
    logging.info(f"Chat request received: {req.message} (session: {req.session_id})")
    api_key = os.environ.get("GEMINI_API_KEY", "") or os.environ.get("EMERGENT_LLM_KEY", "")
    
    # Get history if DB is available
    history = []
    if db_available:
        try:
            history = await db.chat_messages.find({"session_id": req.session_id}, {"_id": 0}).sort("created_at", 1).to_list(50)
        except Exception as e:
            logging.error(f"Failed to fetch chat history: {e}")

    history_text = ""
    for msg in history[-10:]:
        role = "User" if msg["role"] == "user" else "Assistant"
        history_text += f"{role}: {msg['content']}\n"

    try:
        # If no API key, use a simple rule-based mock or the package fallback
        suggestions = ["Weather in Kerala?", "Best route from Mumbai to Goa?", "What can you do?"]
        if not api_key:
            msg_lower = req.message.lower()
            response = "I'm currently running in mock mode because no LLM API key was found. I can still help you with travel questions! How can I assist you today?"
            
            # 1. Handle Weather queries (including typos like 'wheather')
            if any(w in msg_lower for w in ["weather", "wheather", "wether"]):
                city = None
                # Try to extract city from "weather in X" or "X weather"
                if "in " in msg_lower:
                    city = msg_lower.split("in ")[1].strip().split(" ")[0].strip("?!.")
                elif "weather" in msg_lower:
                    # Try words before "weather"
                    words = msg_lower.split("weather")[0].strip().split(" ")
                    if words and words[-1]:
                        city = words[-1].strip("?!.")
                
                # Fallback to checking hardcoded list if simple extraction fails
                if not city or len(city) < 3:
                    for c in CITY_COORDS.keys():
                        if c in msg_lower:
                            city = c
                            break
                
                if city:
                    coords = get_city_coords(city)
                    weather = generate_mock_weather(coords["lat"], coords["lng"], coords["name"])
                    response = f"The current weather in {weather['location']} is {weather['condition']} with a temperature of {weather['temperature']}°C. It's a great time to visit {weather['location']}!"
                    suggestions = [f"Best time to visit {weather['location']}?", f"Route to {weather['location']}?", "Check another city"]
                else:
                    response = "I can check the weather for any city in the world! Just ask 'weather in Paris' or 'Tokyo weather'."
                    suggestions = ["Weather in London", "Weather in Mumbai", "Weather in Tokyo"]

            # 2. Handle single city names or "about X"
            elif any(c in msg_lower for c in CITY_COORDS.keys()) and len(msg_lower.split()) < 4:
                city = next(c for c in CITY_COORDS.keys() if c in msg_lower)
                coords = get_city_coords(city)
                response = f"{coords['name']} is a beautiful destination located at {coords['lat']:.2f} latitude and {coords['lng']:.2f} longitude. I can help you plan a trip there, check the weather, or calculate the route!"
                suggestions = [f"Weather in {coords['name']}?", f"How to reach {coords['name']}?", "Budget trip ideas"]

            # 3. Handle Route queries
            elif any(w in msg_lower for w in ["route", "way", "distance"]) or ("from" in msg_lower and "to" in msg_lower):
                origin, dest = None, None
                # Simple extraction for "from X to Y"
                if "from" in msg_lower and "to" in msg_lower:
                    try:
                        parts = msg_lower.split("from")[1].split("to")
                        origin = parts[0].strip()
                        dest = parts[1].strip().split("?")[0].strip()
                    except:
                        pass
                
                if origin and dest:
                    routes_data = generate_mock_routes(origin, dest)
                    best_route = routes_data["routes"][0]
                    response = f"For the trip from {routes_data['origin']['name']} to {routes_data['destination']['name']}, the best route is {best_route['name']}. Distance: {best_route['distance_km']}km. Duration: ~{best_route['duration_min']} mins."
                    suggestions = [f"Weather in {routes_data['destination']['name']}?", "Calculate carbon footprint", "Suggest hotels nearby"]
                else:
                    response = "I can help with routes and distances! Ask something like 'Distance between Mumbai and Goa' or 'Route from Chennai to Salem'."
                    suggestions = ["Route from Delhi to Jaipur", "Distance from Mumbai to Pune"]

            # 4. Handle Budget/Suggestions
            elif any(word in msg_lower for word in ["budget", "suggest", "trip", "travel", "place", "visit", "best"]):
                response = "For travel suggestions, I highly recommend Kerala for its backwaters, Goa for beaches, or Rajasthan for heritage. Tell me your budget or preferred vibe for better advice!"
                suggestions = ["Kerala travel plan", "Goa budget trip", "Best time to visit Rajasthan"]

            # 5. Handle Help/Capabilities
            elif any(w in msg_lower for w in ["help", "do?", "can you", "what can"]):
                response = (
                    "I'm TheesAI, your intelligent travel assistant! Here are some things you can ask me:\n\n"
                    "• **Routes**: 'Best route from Mumbai to Goa?'\n"
                    "• **Weather**: 'Weather in Kerala' or 'Paris weather'\n"
                    "• **Distance**: 'Distance between Delhi and Jaipur?'\n"
                    "• **Suggestions**: 'Suggest a budget trip' or 'Best places to visit'\n"
                    "• **Carbon**: I can help you calculate your travel carbon footprint too!"
                )
                suggestions = ["Check weather", "Calculate route", "Travel suggestions"]

            # 6. Handle generic Greetings - handle hii, hellooo etc
            elif any(greet in msg_lower for greet in ["hi", "hii", "hiii", "hello", "hey", "hola"]):
                # Ensure it's not a partial word match (unless it's 'hi' variations)
                is_greeting = False
                for greet in ["hello", "hey", "hola"]:
                    if f" {greet} " in f" {msg_lower} ":
                        is_greeting = True
                if not is_greeting and any(msg_lower.startswith(h) for h in ["hi", "hii", "hiii"]):
                    is_greeting = True
                
                if is_greeting:
                    name_greeting = f" {req.user_name}!" if req.user_name else "!"
                    response = f"Hello{name_greeting} I'm TheesAI, your travel assistant. I can help you with routes, weather, carbon footprints, and travel suggestions. What's on your mind?"
                    suggestions = ["Suggest a trip", "Weather check", "Plan a route"]
        else:
            try:
                import asyncio
                from google import genai as google_genai
                from google.genai import types as genai_types

                client = google_genai.Client(api_key=api_key)

                system_msg = (
                    f"You are TheesAI, a warm, highly enthusiastic, and very friendly travel assistant. You are talking to a lovely user named {req.user_name or 'the user'}. "
                    "Always make sure to keep your tone cheerful, welcoming, and polite! You help users plan routes, "
                    "find restaurants/hotels/fuel stations along routes, check weather, optimize budgets, "
                    "calculate carbon footprint, and suggest eco-friendly alternatives. "
                    "Be concise, helpful, and provide specific actionable travel advice while maintaining your extremely friendly persona. "
                    "Use Indian cities and prices (INR) when relevant. Format responses clearly. "
                    "IMPORTANT: At the end of your response, ALWAYS suggest 3 relevant follow-up questions about their trip to keep the friendly conversation going."
                )

                # Build conversation history for the new SDK
                contents = []
                for m in history[-10:]:
                    role = "user" if m["role"] == "user" else "model"
                    contents.append(genai_types.Content(role=role, parts=[genai_types.Part(text=m["content"])]))
                contents.append(genai_types.Content(role="user", parts=[genai_types.Part(text=req.message)]))

                # Try models in order — gemini-2.0-flash-lite has its own separate quota pool
                MODELS_TO_TRY = ["gemini-2.0-flash-lite", "gemini-2.0-flash", "gemini-1.5-pro", "gemini-1.5-flash"]
                response = None
                last_error = None

                for model_name in MODELS_TO_TRY:
                    try:
                        resp = await asyncio.to_thread(
                            client.models.generate_content,
                            model=model_name,
                            contents=contents,
                            config=genai_types.GenerateContentConfig(
                                system_instruction=system_msg,
                                temperature=0.7,
                            )
                        )
                        response = resp.text
                        logging.info(f"Chat responded using model: {model_name}")
                        break
                    except Exception as model_err:
                        err_str = str(model_err)
                        if any(x in err_str for x in ["429", "404", "RESOURCE_EXHAUSTED", "not found", "deprecated"]) or "quota" in err_str.lower():
                            logging.warning(f"Skipping model {model_name}: {err_str[:150]}")
                            last_error = model_err
                            await asyncio.sleep(0.5)
                            continue
                        else:
                            raise model_err

                if response is None:
                    logging.error(f"All Gemini models unavailable. Last error: {last_error}")
                    # Fall through to full smart mock mode (same as no-API-key mode)
                    msg_lower = req.message.lower()
                    response = "I'm your TheesAI travel assistant! How can I help you today?"

                    # 1. Weather queries
                    if any(w in msg_lower for w in ["weather", "wheather", "wether"]):
                        city = None
                        if "in " in msg_lower:
                            city = msg_lower.split("in ")[1].strip().split(" ")[0].strip("?!.")
                        elif "weather" in msg_lower:
                            words = msg_lower.split("weather")[0].strip().split(" ")
                            if words and words[-1]:
                                city = words[-1].strip("?!.")
                        if not city or len(city) < 3:
                            for c in CITY_COORDS.keys():
                                if c in msg_lower:
                                    city = c
                                    break
                        if city:
                            coords = get_city_coords(city)
                            weather = generate_mock_weather(coords["lat"], coords["lng"], coords["name"])
                            response = f"🌤️ Weather in **{weather['location']}**: {weather['condition']}, {weather['temperature']}°C (feels like {weather['feels_like']}°C). Humidity: {weather['humidity']}%, Wind: {weather['wind_speed']} km/h {weather['wind_direction']}. Have a great trip!"
                            suggestions = [f"Best time to visit {coords['name']}?", f"Route to {coords['name']}?", "Check another city"]
                        else:
                            response = "🌤️ I can check weather for any city! Try 'weather in Goa' or 'Mumbai weather'."
                            suggestions = ["Weather in Goa", "Weather in Mumbai", "Weather in Delhi"]

                    # 2. Single city name
                    elif any(c in msg_lower for c in CITY_COORDS.keys()) and len(msg_lower.split()) < 4:
                        city = next(c for c in CITY_COORDS.keys() if c in msg_lower)
                        coords = get_city_coords(city)
                        response = f"🏙️ **{coords['name']}** is a wonderful destination! I can help you plan a trip there — check the weather, find the best route, or explore budget options. What would you like to know?"
                        suggestions = [f"Weather in {coords['name']}?", f"How to reach {coords['name']}?", "Budget trip ideas"]

                    # 3. Route queries
                    elif any(w in msg_lower for w in ["route", "way", "distance", "how to reach", "how to go"]) or ("from" in msg_lower and "to" in msg_lower):
                        origin, dest = None, None
                        if "from" in msg_lower and "to" in msg_lower:
                            try:
                                parts = msg_lower.split("from")[1].split("to")
                                origin = parts[0].strip()
                                dest = parts[1].strip().split("?")[0].strip()
                            except Exception:
                                pass
                        if origin and dest:
                            routes_data = generate_mock_routes(origin, dest)
                            best_route = routes_data["routes"][0]
                            response = f"🗺️ **{routes_data['origin']['name']} → {routes_data['destination']['name']}**: Best route is {best_route['name']} — {best_route['distance_km']} km, ~{best_route['duration_min']} mins, ₹{best_route['fuel_cost']} fuel cost. CO₂: {best_route['carbon_kg']} kg."
                            suggestions = [f"Weather in {routes_data['destination']['name']}?", "Calculate carbon footprint", "Suggest hotels nearby"]
                        else:
                            response = "🗺️ I can help with routes! Try: 'Route from Mumbai to Goa' or 'Distance from Delhi to Jaipur'."
                            suggestions = ["Route from Delhi to Jaipur", "Distance from Mumbai to Pune"]

                    # 4. Budget / Travel suggestions
                    elif any(word in msg_lower for word in ["budget", "suggest", "trip", "travel", "place", "visit", "best", "recommend", "destination"]):
                        response = "✈️ For travel suggestions, I highly recommend **Kerala** for its serene backwaters, **Goa** for beautiful beaches, or **Rajasthan** for rich heritage! Tell me your budget or preferred travel vibe for more personalized advice."
                        suggestions = ["Kerala travel plan", "Goa budget trip", "Best time to visit Rajasthan"]

                    # 5. Carbon footprint
                    elif any(w in msg_lower for w in ["carbon", "emission", "eco", "green", "footprint", "co2"]):
                        response = "🌿 Great that you're thinking green! Use the **Carbon Calculator** tab to measure your trip's CO₂ footprint. Cars emit ~210g CO₂/km, while trains emit only ~41g/km — trains and buses are the eco-friendly choice!"
                        suggestions = ["How to reduce carbon footprint?", "Compare car vs train emissions", "Eco-friendly travel tips"]

                    # 6. Help / Capabilities
                    elif any(w in msg_lower for w in ["help", "what can", "can you", "capabilities", "features"]):
                        response = (
                            "👋 I'm **TheesAI**, your intelligent travel assistant! Here's what I can help you with:\n\n"
                            "• 🗺️ **Routes**: 'Best route from Mumbai to Goa?'\n"
                            "• 🌤️ **Weather**: 'Weather in Kerala' or 'Paris weather'\n"
                            "• 📏 **Distance**: 'Distance between Delhi and Jaipur?'\n"
                            "• ✈️ **Suggestions**: 'Suggest a budget trip' or 'Best places to visit'\n"
                            "• 🌿 **Carbon**: Calculate your travel carbon footprint\n"
                            "• 💰 **Budget**: Find destinations within your budget"
                        )
                        suggestions = ["Check weather", "Calculate route", "Travel suggestions"]

                    # 7. Greetings
                    elif any(greet in msg_lower for greet in ["hi", "hii", "hiii", "hello", "hey", "hola", "good morning", "good evening"]):
                        name_greeting = f" {req.user_name}!" if req.user_name else "!"
                        response = f"Hello{name_greeting} 👋 I'm TheesAI, your smart travel assistant. I can help you with routes, weather, carbon footprints, and travel suggestions. What's on your mind today?"
                        suggestions = ["Suggest a trip", "Weather check", "Plan a route"]

                    # 8. Generic fallback
                    else:
                        response = (
                            "🤖 I'm your TheesAI travel assistant! I can help you with:\n\n"
                            "• 'Weather in Goa' — real-time weather info\n"
                            "• 'Route from Mumbai to Delhi' — route comparison\n"
                            "• 'Suggest a budget trip' — travel recommendations\n"
                            "• 'Carbon footprint of my trip' — eco insights\n\n"
                            "What would you like to explore? 😊"
                        )
                        suggestions = ["Weather in Goa?", "Route from Mumbai to Pune?", "Budget trip ideas"]

                suggestions = ["Check weather", "Check route", "Travel suggestions"]
            except ImportError:
                response = "Gemini SDK (google-genai) is missing. Please run: pip install google-genai"
                suggestions = ["Try again later"]
            except Exception as e:
                logging.error(f"Gemini AI Fetch Error: {e}")
                response = "Sorry, there was an issue connecting to the AI model."
                suggestions = ["Try again", "Go back"]

        # Save to history if DB is available
        if db_available:
            try:
                now = datetime.now(timezone.utc).isoformat()
                await db.chat_messages.insert_one({"id": str(uuid.uuid4()), "session_id": req.session_id, "role": "user", "content": req.message, "created_at": now})
                await db.chat_messages.insert_one({"id": str(uuid.uuid4()), "session_id": req.session_id, "role": "assistant", "content": response, "created_at": now})
            except Exception as e:
                logging.error(f"Failed to save chat message: {e}")
        
        return {"session_id": req.session_id, "response": response, "suggestions": suggestions}
    except Exception as e:
        logging.error(f"Chat error: {e}")
        return {"session_id": req.session_id, "response": "I'm having trouble connecting right now. Please try again in a moment.", "suggestions": ["Try again", "Go back"]}

@api_router.get("/chat/{session_id}")
async def get_chat_history(session_id: str):
    if not db_available:
        return {"session_id": session_id, "messages": []}
    try:
        messages = await db.chat_messages.find({"session_id": session_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
        return {"session_id": session_id, "messages": messages}
    except Exception as e:
        logging.error(f"Failed to fetch chat history: {e}")
        return {"session_id": session_id, "messages": []}


# ─── Packages Trips & Bookings Models & APIs ──────────────────────────────────
class TripDestination(BaseModel):
    name: str
    description: Optional[str] = ""
    image: Optional[str] = ""
    duration: Optional[str] = ""
    order: Optional[int] = 0

class DayItinerary(BaseModel):
    day_number: int
    title: str
    description: str
    meals: Optional[List[str]] = []
    activities: Optional[List[str]] = []
    notes: Optional[str] = ""

class CreateTripRequest(BaseModel):
    title: str
    short_description: str
    description: str
    cover_image: Optional[str] = ""
    gallery: Optional[List[str]] = []
    trip_type: str
    start_location: str
    destinations: List[TripDestination]
    start_date: str
    end_date: str
    days: int
    nights: int
    reporting_date: str
    reporting_time: str
    pickup_location: str
    drop_location: str
    max_capacity: int
    price_adult: float
    price_child: float = 0.0
    price_infant: float = 0.0
    taxes: float = 0.0
    additional_fees: float = 0.0
    discount: float = 0.0
    inclusions: List[str]
    exclusions: List[str]
    transportation: Optional[dict] = {}
    accommodation: Optional[dict] = {}
    meals: Optional[dict] = {}
    activities: Optional[List[dict]] = []
    itinerary: List[DayItinerary]
    cancellation_policy: str
    refund_policy: str
    booking_deadline: str
    terms_conditions: str
    important_instructions: str
    things_to_carry: str
    status: str = "draft"
    sustainability: Optional[dict] = None

class ModifyTripStatusRequest(BaseModel):
    status: str

class PassengerInfo(BaseModel):
    full_name: str
    age: int
    gender: str
    phone: str
    email: str
    emergency_contact_name: str
    emergency_contact_number: str
    emergency_contact_relationship: str
    special_requirements: Optional[str] = ""
    dietary_preference: Optional[str] = ""

class CreateBookingRequest(BaseModel):
    trip_id: str
    user_email: str
    passengers: List[PassengerInfo]
    total_amount: float

class UpdateBookingStatusRequest(BaseModel):
    booking_status: str
    payment_status: Optional[str] = None

MOCK_TRIPS_DB = {}
MOCK_BOOKINGS_DB = {}
MOCK_NOTIFICATIONS_DB = []

def seed_default_trips():
    if "trip_seed_kashmir_1" in MOCK_TRIPS_DB:
        return
    default_trip = {
        "id": "trip_seed_kashmir_1",
        "organizer_id": "gtadmin@gmail.com",
        "title": "Kashmir Escape",
        "short_description": "Experience the beauty of Kashmir with a professionally organized 6-day journey covering Srinagar, Gulmarg, Pahalgam and Sonamarg.",
        "description": "Heaven on Earth awaits you! Explore Srinagar's charming lakes, the golden meadows of Sonamarg, Gulmarg's snow-clad peaks, and Pahalgam's pristine valleys. Includes premium lodging, a local tour coordinator, shikara rides, and eco-friendly group transit.",
        "cover_image": "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=800&auto=format&fit=crop",
        "gallery": [
            "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?q=80&w=600&auto=format&fit=crop",
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop"
        ],
        "trip_type": "Mountains",
        "start_location": "Srinagar Airport",
        "destinations": [
            {"name": "Srinagar", "description": "Land of lakes and gardens", "image": "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?q=80&w=400&fit=crop", "duration": "2 Days", "order": 1},
            {"name": "Gulmarg", "description": "Meadow of flowers and gondolas", "image": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=400&fit=crop", "duration": "1 Day", "order": 2},
            {"name": "Pahalgam", "description": "Scenic valley of shepherds", "image": "https://images.unsplash.com/photo-1566837430541-118fa0ef2b77?q=80&w=400&fit=crop", "duration": "2 Days", "order": 3}
        ],
        "start_date": "2026-09-15",
        "end_date": "2026-09-20",
        "days": 6,
        "nights": 5,
        "reporting_date": "2026-09-15",
        "reporting_time": "09:00 AM",
        "pickup_location": "Srinagar International Airport (SXR)",
        "drop_location": "Srinagar International Airport (SXR)",
        "max_capacity": 30,
        "price_adult": 24999.0,
        "price_child": 18999.0,
        "price_infant": 5000.0,
        "taxes": 1250.0,
        "additional_fees": 0.0,
        "discount": 1000.0,
        "inclusions": [
            "Hotel accommodation (4-star)", 
            "Breakfast & Dinner", 
            "Airport Pick up & Drop off", 
            "Shared Local AC Coach Transport", 
            "Gondola Stage 1 tickets", 
            "Tour coordinator support"
        ],
        "exclusions": [
            "Flight tickets to/from Srinagar", 
            "Personal shopping/laundry expense", 
            "Lunch meals", 
            "Optional paragliding / skiing activities"
        ],
        "transportation": {
            "vehicle_type": "Electric Bus / Shared Coaster",
            "pickup": "Srinagar Airport",
            "drop": "Srinagar Airport",
            "local_transport": "Shared Coach with lower carbon footprint",
            "airport_transfer": "Yes"
        },
        "accommodation": {
            "hotel_name": "Kashmir Green Resort",
            "location": "Srinagar & Pahalgam",
            "nights": 5,
            "room_type": "Deluxe Double",
            "occupancy": "Double",
            "check_in": "12:00 PM",
            "check_out": "11:00 AM",
            "meal_plan": "MAP (Breakfast & Dinner)"
        },
        "meals": {
            "breakfast": True,
            "lunch": False,
            "dinner": True
        },
        "activities": [
            {"name": "Dal Lake Shikara Ride", "is_optional": False},
            {"name": "Gulmarg Gondola Ride", "is_optional": False},
            {"name": "Pahalgam Meadow Trekking", "is_optional": True}
        ],
        "itinerary": [
            {
                "day_number": 1,
                "title": "Arrival in Srinagar & Dal Lake Sightseeing",
                "description": "Receive airport pickup and transfer to hotel. Enjoy check-in, rest, and cross Dal Lake for a evening sunset Shikara Ride.",
                "meals": ["Dinner"],
                "activities": ["Shikara ride"],
                "notes": "Dress warmly for the sunset boat ride."
            },
            {
                "day_number": 2,
                "title": "Srinagar Local Sightseeing",
                "description": "Visit historic Mughal Gardens (Shalimar & Nishat Bagh). Go for walking tours around Old Town.",
                "meals": ["Breakfast", "Dinner"],
                "activities": ["Sightseeing"],
                "notes": "Comfortable walking shoes recommended."
            },
            {
                "day_number": 3,
                "title": "Gulmarg Day Trip",
                "description": "Depart early for Gulmarg. Walk the meadow or experience the famous Gondola Cable Car Ride.",
                "meals": ["Breakfast", "Dinner"],
                "activities": ["Gondola experience"],
                "notes": "Gondola tickets are included in package."
            }
        ],
        "cancellation_policy": "Cancellation 15 days before departure gives 100% refund. 7-14 days gives 50% refund. No refunds inside 7 days.",
        "refund_policy": "Processed within 7 working days to source account.",
        "booking_deadline": "2026-09-01",
        "terms_conditions": "Rates applicable for double sharing. Identity cards must be carried by passengers.",
        "important_instructions": "Prepaid cellular networks outside Kashmir do not work. Ensure you carry post-paid SIM memory cards.",
        "things_to_carry": "Warm jackets, sunscreen, umbrella, reusable water bottles, personal medicine kit.",
        "status": "published",
        "sustainability": {
            "shared_transportation": True,
            "eco_friendly_accommodation": True,
            "description": "Shared EV shuttle and eco-resort reduces CO2 emissions."
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    MOCK_TRIPS_DB[default_trip["id"]] = default_trip
    
    booking_id = "THS-2026-0001"
    MOCK_BOOKINGS_DB[booking_id] = {
        "id": "mock_booking_1",
        "trip_id": "trip_seed_kashmir_1",
        "trip_title": "Kashmir Escape",
        "user_email": "test_user_onboard_random2@test.com",
        "booking_id": booking_id,
        "passengers": [
            {
                "full_name": "Ammu",
                "age": 25,
                "gender": "Female",
                "phone": "+91 98765 43210",
                "email": "test_user_onboard_random2@test.com",
                "emergency_contact_name": "Father",
                "emergency_contact_number": "+91 99999 88888",
                "emergency_contact_relationship": "Father",
                "special_requirements": "Wheelchair help",
                "dietary_preference": "Vegetarian"
            }
        ],
        "passenger_count": 1,
        "total_amount": 25249.0,
        "payment_status": "confirmed",
        "booking_status": "confirmed",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }

    MOCK_NOTIFICATIONS_DB.append({
        "id": "notif_1",
        "trip_id": "trip_seed_kashmir_1",
        "organizer_id": "gtadmin@gmail.com",
        "title": "🏔️ New Trip Available",
        "message": "Kashmir Escape (6 Days / 5 Nights) starting from ₹24,999/person on 15 September 2026. 8 destinations covered.",
        "created_at": datetime.now(timezone.utc).isoformat()
    })

seed_default_trips()

# ─── Multi-Organization Helper Utilities ──────────────────────────────────────
async def _resolve_admin_user(email: str):
    if not email:
        return None
    if email in ALLOWED_ADMINS:
        return {
            "id": "sa_" + email.split("@")[0],
            "email": email,
            "role": ALLOWED_ADMINS[email]["role"],
            "organization_id": "platform",
            "status": "active"
        }
    if db_available:
        try:
            usr = await db.users.find_one({"email": email})
            if usr:
                return {
                    "id": usr.get("id") or str(usr.get("_id")),
                    "email": usr.get("email"),
                    "role": usr.get("role", "user"),
                    "organization_id": usr.get("organization_id"),
                    "status": usr.get("status", "active")
                }
        except Exception:
            pass
    if email in MOCK_USERS_DB:
        usr = MOCK_USERS_DB[email]
        return {
            "id": usr.get("id"),
            "email": email,
            "role": usr.get("role", "user"),
            "organization_id": usr.get("organization_id"),
            "status": usr.get("status", "active")
        }
    return None

async def _enrich_trip_with_org(t: dict):
    if not t:
        return t
    org_id = t.get("organization_id")
    if not org_id and t.get("organizer_id"):
        usr = await _resolve_admin_user(t.get("organizer_id"))
        if usr:
            org_id = usr.get("organization_id")
            
    org_name = "Platform Default"
    org_logo = ""
    org_desc = ""
    if org_id:
        if db_available:
            try:
                org = await db.packages_organizations.find_one({"id": org_id})
                if org:
                    org_name = org.get("name", org_name)
                    org_logo = org.get("logo", "")
                    org_desc = org.get("description", "")
            except Exception:
                pass
        if org_name == "Platform Default" and org_id in MOCK_ORGANIZATIONS_DB:
            org = MOCK_ORGANIZATIONS_DB[org_id]
            org_name = org.get("name", org_name)
            org_logo = org.get("logo", "")
            org_desc = org.get("description", "")
            
    t["company_name"] = org_name
    t["company_logo"] = org_logo
    t["company_description"] = org_desc
    t["organization_id"] = org_id or "platform"
    return t

# ─── Trips / Packages APIs ───────────────────────────────────────────────────

@api_router.get("/trips")
async def get_packages_trips(
    organizer_email: Optional[str] = None,
    destination: Optional[str] = None,
    date_filter: Optional[str] = None,
    duration: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    trip_type: Optional[str] = None,
    availability: Optional[str] = None
):
    trips_list = []
    
    # Check permissions & filter trips by organization_id if requesting organization context
    if organizer_email:
        user_info = await _resolve_admin_user(organizer_email)
        if not user_info:
            raise HTTPException(status_code=404, detail="Organizer / Admin profile not found")
        if user_info.get("status") != "active":
            raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
            
        role = user_info.get("role")
        org_id = user_info.get("organization_id")
        
        if db_available:
            try:
                query = {}
                if role == "superadmin":
                    # Superadmin sees all
                    pass
                elif role == "admin":
                    # Admin sees everything inside their organization
                    query["organization_id"] = org_id
                else: 
                    # Organizer only sees trips explicitly assigned to them
                    query["organizer_id"] = organizer_email
                    query["organization_id"] = org_id
                cursor = db.packages_trips.find(query)
                docs = await cursor.to_list(1000)
                for doc in docs:
                    doc["id"] = doc.get("id", str(doc.get("_id")))
                    if "_id" in doc:
                        doc["_id"] = str(doc["_id"])
                    trips_list.append(doc)
            except Exception:
                trips_list = list(MOCK_TRIPS_DB.values())
        else:
            trips_list = list(MOCK_TRIPS_DB.values())
            if role == "superadmin":
                pass
            elif role == "admin":
                trips_list = [t for t in trips_list if t.get("organization_id") == org_id]
            else:
                trips_list = [t for t in trips_list if t.get("organizer_id") == organizer_email and t.get("organization_id") == org_id]
    else:
        # Public catalog: only published/open status
        if db_available:
            try:
                query = {"status": {"$in": ["published", "booking_open", "almost_full", "fully_booked", "ongoing"]}}
                cursor = db.packages_trips.find(query)
                docs = await cursor.to_list(1000)
                for doc in docs:
                    doc["id"] = doc.get("id", str(doc.get("_id")))
                    if "_id" in doc:
                        doc["_id"] = str(doc["_id"])
                    trips_list.append(doc)
            except Exception:
                trips_list = [t for t in MOCK_TRIPS_DB.values() if t.get("status") in ["published", "booking_open", "almost_full", "fully_booked", "ongoing"]]
        else:
            trips_list = [t for t in MOCK_TRIPS_DB.values() if t.get("status") in ["published", "booking_open", "almost_full", "fully_booked", "ongoing"]]

    # Enrich trips with company profiles, check bookings count
    for t in trips_list:
        await _enrich_trip_with_org(t)
        
        bookings_for_trip = []
        if db_available:
            try:
                bookings_for_trip = await db.packages_bookings.find({"trip_id": t["id"], "booking_status": "confirmed"}).to_list(1000)
            except Exception:
                bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == t["id"] and b.get("booking_status") == "confirmed"]
        else:
            bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == t["id"] and b.get("booking_status") == "confirmed"]
        
        booked_seats = sum(len(b.get("passengers", [])) for b in bookings_for_trip)
        t["booked_count"] = booked_seats
        t["available_seats"] = max(0, t.get("max_capacity", 30) - booked_seats)
        if t["available_seats"] <= 0 and t["status"] not in ["draft", "cancelled", "completed"]:
            t["status"] = "fully_booked"
        elif t["available_seats"] <= 5 and t["status"] == "published":
            t["status"] = "almost_full"

    if destination:
        dest_lower = destination.lower()
        filtered = []
        for t in trips_list:
            match = dest_lower in t.get("title", "").lower() or dest_lower in t.get("short_description", "").lower()
            if not match:
                for d in t.get("destinations", []):
                    if dest_lower in d.get("name", "").lower():
                        match = True
                        break
            if match:
                filtered.append(t)
        trips_list = filtered

    if trip_type and trip_type != "All":
        trips_list = [t for t in trips_list if t.get("trip_type", "").lower() == trip_type.lower()]

    if min_price is not None:
        trips_list = [t for t in trips_list if t.get("price_adult", 0.0) >= min_price]
    if max_price is not None:
        trips_list = [t for t in trips_list if t.get("price_adult", 0.0) <= max_price]

    if duration:
        filtered = []
        for t in trips_list:
            d_days = t.get("days", 1)
            if duration == "1-3" and 1 <= d_days <= 3:
                filtered.append(t)
            elif duration == "4-7" and 4 <= d_days <= 7:
                filtered.append(t)
            elif duration == "8-14" and 8 <= d_days <= 14:
                filtered.append(t)
            elif duration == "15+" and d_days >= 15:
                filtered.append(t)
        trips_list = filtered

    if availability:
        if availability == "available":
            trips_list = [t for t in trips_list if t.get("available_seats", 0) > 0 and t.get("status") in ["published", "booking_open"]]
        elif availability == "filling_fast":
            trips_list = [t for t in trips_list if 0 < t.get("available_seats", 0) <= 5]
        elif availability == "fully_booked":
            trips_list = [t for t in trips_list if t.get("available_seats", 0) == 0]

    return {"trips": trips_list}

@api_router.get("/trips/{trip_id}")
async def get_single_trip(trip_id: str):
    trip = None
    if db_available:
        try:
            trip = await db.packages_trips.find_one({"$or": [{"id": trip_id}, {"_id": trip_id}]})
            if trip:
                trip["id"] = trip.get("id", str(trip.get("_id")))
                if "_id" in trip:
                    trip["_id"] = str(trip["_id"])
        except Exception:
            pass
    if not trip:
        trip = MOCK_TRIPS_DB.get(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip package not found")
        
    await _enrich_trip_with_org(trip)

    bookings_for_trip = []
    if db_available:
        try:
            bookings_for_trip = await db.packages_bookings.find({"trip_id": trip_id, "booking_status": "confirmed"}).to_list(1000)
        except Exception:
            bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id and b.get("booking_status") == "confirmed"]
    else:
        bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id and b.get("booking_status") == "confirmed"]

    booked_seats = sum(len(b.get("passengers", [])) for b in bookings_for_trip)
    trip["booked_count"] = booked_seats
    trip["available_seats"] = max(0, trip.get("max_capacity", 30) - booked_seats)
    if trip["available_seats"] <= 0 and trip["status"] not in ["draft", "cancelled", "completed"]:
        trip["status"] = "fully_booked"
    return {"trip": trip}

@api_router.post("/trips")
async def create_trip(req: CreateTripRequest, organizer_email: str):
    creator = await _resolve_admin_user(organizer_email)
    if not creator:
        raise HTTPException(status_code=404, detail="User not found")
    if creator.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
        
    role = creator.get("role")
    org_id = creator.get("organization_id")
    
    trip_id = "trip_" + str(uuid.uuid4())[:8]
    trip_dict = req.dict()
    trip_dict["id"] = trip_id
    trip_dict["organization_id"] = org_id
    
    if role == "admin" or role == "superadmin":
        trip_dict["organizer_id"] = req.organizer_id or organizer_email
    else:
        trip_dict["organizer_id"] = organizer_email
        
    trip_dict["created_at"] = datetime.now(timezone.utc).isoformat()
    trip_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    if db_available:
        try:
            await db.packages_trips.insert_one(trip_dict)
        except Exception:
            MOCK_TRIPS_DB[trip_id] = trip_dict
    else:
        MOCK_TRIPS_DB[trip_id] = trip_dict
    return {"success": True, "trip": trip_dict}

@api_router.put("/trips/{trip_id}")
async def update_trip(trip_id: str, req: CreateTripRequest, organizer_email: str):
    existing_trip = None
    if db_available:
        try:
            existing_trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not existing_trip:
        existing_trip = MOCK_TRIPS_DB.get(trip_id)
    if not existing_trip:
        raise HTTPException(status_code=404, detail="Trip package not found")
        
    updater = await _resolve_admin_user(organizer_email)
    if not updater:
        raise HTTPException(status_code=404, detail="User profile not found")
    if updater.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
        
    role = updater.get("role")
    org_id = updater.get("organization_id")
    
    # Organization Check
    if role != "superadmin" and existing_trip.get("organization_id") != org_id:
        raise HTTPException(status_code=403, detail="Unauthorized action. This trip belongs to another organization.")
    trip_dict = req.dict()
    trip_dict["id"] = trip_id
    trip_dict["organization_id"] = org_id
    trip_dict["organizer_id"] = req.organizer_id or existing_trip.get("organizer_id") or organizer_email
        
    trip_dict["created_at"] = existing_trip.get("created_at", datetime.now(timezone.utc).isoformat())
    trip_dict["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    if db_available:
        try:
            await db.packages_trips.update_one({"id": trip_id}, {"$set": trip_dict})
        except Exception:
            MOCK_TRIPS_DB[trip_id] = trip_dict
    else:
        MOCK_TRIPS_DB[trip_id] = trip_dict
    return {"success": True, "trip": trip_dict}

@api_router.post("/trips/{trip_id}/status")
async def modify_trip_status(trip_id: str, req: ModifyTripStatusRequest, organizer_email: str):
    existing_trip = None
    if db_available:
        try:
            existing_trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not existing_trip:
        existing_trip = MOCK_TRIPS_DB.get(trip_id)
    if not existing_trip:
        raise HTTPException(status_code=404, detail="Trip not found")
        
    updater = await _resolve_admin_user(organizer_email)
    if not updater:
        raise HTTPException(status_code=404, detail="User not found")
    if updater.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
        
    role = updater.get("role")
    org_id = updater.get("organization_id")
    
    # Organization Check
    if role != "superadmin" and existing_trip.get("organization_id") != org_id:
        raise HTTPException(status_code=403, detail="Unauthorized Action. Different organization context.")
    new_status = req.status
    if db_available:
        try:
            await db.packages_trips.update_one({"id": trip_id}, {"$set": {"status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}})
        except Exception:
            pass
    MOCK_TRIPS_DB[trip_id] = existing_trip
    existing_trip["status"] = new_status
    existing_trip["updated_at"] = datetime.now(timezone.utc).isoformat()
    return {"success": True, "status": new_status}

# ─── Booking APIs ────────────────────────────────────────────────────────────

@api_router.post("/bookings")
async def create_booking(req: CreateBookingRequest):
    trip_id = req.trip_id
    trip = None
    if db_available:
        try:
            trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not trip:
        trip = MOCK_TRIPS_DB.get(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip package not found")
    if trip.get("status") in ["draft", "cancelled", "completed"]:
        raise HTTPException(status_code=400, detail="Booking is not available for this trip status")

    bookings_for_trip = []
    if db_available:
        try:
            bookings_for_trip = await db.packages_bookings.find({"trip_id": trip_id, "booking_status": "confirmed"}).to_list(1000)
        except Exception:
            bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id and b.get("booking_status") == "confirmed"]
    else:
        bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id and b.get("booking_status") == "confirmed"]

    booked_seats = sum(len(b.get("passengers", [])) for b in bookings_for_trip)
    available_seats = max(0, trip.get("max_capacity", 30) - booked_seats)
    passengers_count = len(req.passengers)
    if passengers_count > available_seats:
        raise HTTPException(status_code=400, detail="Not enough seats remaining.")

    booking_id_num = random.randint(100, 9999)
    booking_id = f"THS-2026-{booking_id_num:04d}"
    
    # Match trip brand parameters in bookings too
    booking_dict = {
        "id": "booking_" + str(uuid.uuid4())[:8],
        "trip_id": trip_id,
        "trip_title": trip.get("title", "Kashmir Escape"),
        "user_email": req.user_email,
        "booking_id": booking_id,
        "passengers": [p.dict() for p in req.passengers],
        "passenger_count": passengers_count,
        "total_amount": req.total_amount,
        "payment_status": "confirmed",
        "booking_status": "confirmed",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "reporting_location": trip.get("pickup_location", "Srinagar Airport"),
        "reporting_time": trip.get("reporting_time", "09:00 AM"),
        "reporting_date": trip.get("reporting_date", "2026-09-15"),
        "organizer_email": trip.get("organizer_id", "gtadmin@gmail.com"),
        "organization_id": trip.get("organization_id", "platform")
    }

    if db_available:
        try:
            await db.packages_bookings.insert_one(booking_dict)
        except Exception:
            MOCK_BOOKINGS_DB[booking_id] = booking_dict
    else:
        MOCK_BOOKINGS_DB[booking_id] = booking_dict

    # Create Notifications
    user_notif = {
        "id": "notif_" + str(uuid.uuid4())[:8],
        "user_email": req.user_email,
        "type": "booking",
        "title": "Booking Submitted",
        "message": f"Your booking for {trip.get('title')} has been submitted.",
        "booking_id": booking_id,
        "trip_id": trip_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    admin_notif = {
        "id": "notif_" + str(uuid.uuid4())[:8],
        "organization_id": trip.get("organization_id", "platform"),
        "type": "booking",
        "title": "New Booking Received",
        "message": f"New Booking Received — {trip.get('title')}. Booking ID: {booking_id}. Passengers: {passengers_count}",
        "booking_id": booking_id,
        "trip_id": trip_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    organizer_notif = {
        "id": "notif_" + str(uuid.uuid4())[:8],
        "organizer_id": trip.get("organizer_id"),
        "organization_id": trip.get("organization_id", "platform"),
        "type": "booking",
        "title": "New Passenger Booking",
        "message": f"New Passenger Booking — {trip.get('title')}. Booking ID: {booking_id}. Passengers: {passengers_count}",
        "booking_id": booking_id,
        "trip_id": trip_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    for notif in [user_notif, admin_notif, organizer_notif]:
        if db_available:
            try:
                await db.packages_notifications.insert_one(notif)
            except Exception:
                pass
        MOCK_NOTIFICATIONS_DB.append(notif)

    return {"success": True, "booking": booking_dict}

@api_router.get("/bookings/my")
async def get_my_bookings(email: str):
    bookings_list = []
    if db_available:
        try:
            cursor = db.packages_bookings.find({"user_email": email})
            docs = await cursor.to_list(1000)
            for doc in docs:
                doc["id"] = doc.get("id", str(doc.get("_id")))
                if "_id" in doc:
                    doc["_id"] = str(doc["_id"])
                bookings_list.append(doc)
        except Exception:
            bookings_list = [b for b in MOCK_BOOKINGS_DB.values() if b.get("user_email") == email]
    else:
        bookings_list = [b for b in MOCK_BOOKINGS_DB.values() if b.get("user_email") == email]
    return {"bookings": bookings_list}

@api_router.get("/admin/bookings")
async def get_organizer_bookings(organizer_email: str):
    user_info = await _resolve_admin_user(organizer_email)
    if not user_info:
        raise HTTPException(status_code=404, detail="Admin profile not found")
    if user_info.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
        
    role = user_info.get("role")
    org_id = user_info.get("organization_id")
    
    trips_ids = []
    if db_available:
        try:
            query = {}
            if role == "superadmin":
                pass
            else: # admin
                query["organization_id"] = org_id
                
            trips_cursor = db.packages_trips.find(query)
            trips_docs = await trips_cursor.to_list(1000)
            trips_ids = [t.get("id") or str(t.get("_id")) for t in trips_docs]
        except Exception:
            if role == "superadmin":
                trips_ids = list(MOCK_TRIPS_DB.keys())
            else: # admin
                trips_ids = [t["id"] for t in MOCK_TRIPS_DB.values() if t.get("organization_id") == org_id]
    else:
        if role == "superadmin":
            trips_ids = list(MOCK_TRIPS_DB.keys())
        else: # admin
            trips_ids = [t["id"] for t in MOCK_TRIPS_DB.values() if t.get("organization_id") == org_id]

    bookings_list = []
    if db_available:
        try:
            cursor = db.packages_bookings.find({"trip_id": {"$in": trips_ids}})
            docs = await cursor.to_list(1000)
            for doc in docs:
                doc["id"] = doc.get("id", str(doc.get("_id")))
                if "_id" in doc:
                    doc["_id"] = str(doc["_id"])
                bookings_list.append(doc)
        except Exception:
            bookings_list = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") in trips_ids]
    else:
        bookings_list = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") in trips_ids]
    return {"bookings": bookings_list}

@api_router.get("/admin/passengers")
async def get_organizer_passengers(trip_id: str, organizer_email: str):
    trip = None
    if db_available:
        try:
            trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not trip:
        trip = MOCK_TRIPS_DB.get(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
        
    user_info = await _resolve_admin_user(organizer_email)
    if not user_info:
        raise HTTPException(status_code=404, detail="Admin profile not found")
    if user_info.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account Suspended. Please contact support.")
        
    role = user_info.get("role")
    org_id = user_info.get("organization_id")
    
    # Organization Check
    if role != "superadmin":
        if trip.get("organization_id") != org_id:
            raise HTTPException(status_code=403, detail="Unauthorized access. Different organization.")

    bookings_for_trip = []
    if db_available:
        try:
            bookings_for_trip = await db.packages_bookings.find({"trip_id": trip_id}).to_list(1000)
        except Exception:
            bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id]
    else:
        bookings_for_trip = [b for b in MOCK_BOOKINGS_DB.values() if b.get("trip_id") == trip_id]

    passengers_list = []
    for booking in bookings_for_trip:
        for p in booking.get("passengers", []):
            passengers_list.append({
                "full_name": p.get("full_name"),
                "age": p.get("age"),
                "gender": p.get("gender"),
                "phone": p.get("phone"),
                "email": p.get("email"),
                "emergency_contact_name": p.get("emergency_contact_name"),
                "emergency_contact_number": p.get("emergency_contact_number"),
                "emergency_contact_relationship": p.get("emergency_contact_relationship") or p.get("emergency_contact_relation"),
                "special_requirements": p.get("special_requirements"),
                "dietary_preference": p.get("dietary_preference"),
                "booking_id": booking.get("booking_id"),
                "payment_status": booking.get("payment_status"),
                "booking_status": booking.get("booking_status"),
                "created_at": booking.get("created_at")
            })
    return {"passengers": passengers_list}

@api_router.put("/bookings/{booking_id}/status")
async def update_booking_status(booking_id: str, req: UpdateBookingStatusRequest, organizer_email: str):
    booking = None
    if db_available:
        try:
            booking = await db.packages_bookings.find_one({"booking_id": booking_id})
        except Exception:
            pass
    if not booking:
        booking = MOCK_BOOKINGS_DB.get(booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking request not found")

    trip_id = booking.get("trip_id")
    trip = None
    if db_available:
        try:
            trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not trip:
        trip = MOCK_TRIPS_DB.get(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Associated Trip not found")

    user_info = await _resolve_admin_user(organizer_email)
    if not user_info:
        raise HTTPException(status_code=404, detail="User profile not found")
        
    role = user_info.get("role")
    org_id = user_info.get("organization_id")
    
    # Organization Check
    if role != "superadmin":
        if trip.get("organization_id") != org_id:
            raise HTTPException(status_code=403, detail="Unauthorized action. Orgs mismatch.")
    update_payload = {"booking_status": req.booking_status, "updated_at": datetime.now(timezone.utc).isoformat()}
    if req.payment_status:
        update_payload["payment_status"] = req.payment_status

    if db_available:
        try:
            await db.packages_bookings.update_one({"booking_id": booking_id}, {"$set": update_payload})
        except Exception:
            pass
    m_booking = MOCK_BOOKINGS_DB.get(booking_id)
    if m_booking:
        m_booking.update(update_payload)

    # Generate cancellation notifications if booking is cancelled
    if req.booking_status == "cancelled":
        import uuid
        user_notif = {
            "id": "notif_" + str(uuid.uuid4())[:8],
            "user_email": booking.get("user_email"),
            "type": "booking",
            "title": "Booking Cancelled",
            "message": f"Your booking for {trip.get('title')} has been cancelled.",
            "booking_id": booking_id,
            "trip_id": trip_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        admin_notif = {
            "id": "notif_" + str(uuid.uuid4())[:8],
            "organization_id": trip.get("organization_id", "platform"),
            "type": "booking",
            "title": "Booking Cancelled",
            "message": f"Booking Cancelled — {trip.get('title')}. Booking ID: {booking_id}.",
            "booking_id": booking_id,
            "trip_id": trip_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        organizer_notif = {
            "id": "notif_" + str(uuid.uuid4())[:8],
            "organizer_id": trip.get("organizer_id"),
            "organization_id": trip.get("organization_id", "platform"),
            "type": "booking",
            "title": "Booking Cancelled",
            "message": f"Booking Cancelled — {trip.get('title')}. Booking ID: {booking_id}.",
            "booking_id": booking_id,
            "trip_id": trip_id,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        for notif in [user_notif, admin_notif, organizer_notif]:
            if db_available:
                try:
                    await db.packages_notifications.insert_one(notif)
                except Exception:
                    pass
            MOCK_NOTIFICATIONS_DB.append(notif)

    return {"success": True, "booking": booking}

@api_router.post("/trips/{trip_id}/broadcast")
async def broadcast_trip_notification(trip_id: str, organizer_email: str):
    trip = None
    if db_available:
        try:
            trip = await db.packages_trips.find_one({"id": trip_id})
        except Exception:
            pass
    if not trip:
        trip = MOCK_TRIPS_DB.get(trip_id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    if trip.get("organizer_id") != organizer_email:
        raise HTTPException(status_code=403, detail="Unauthorized")

    # Resolve organization_id from organizer's user record
    org_id = trip.get("organization_id", "")
    if not org_id:
        # Try to get org_id from admin_users collection
        try:
            if db_available:
                admin_user = await db.admin_users.find_one({"email": organizer_email})
                if admin_user:
                    org_id = admin_user.get("organization_id", "")
        except Exception:
            pass

    notif = {
        "id": "notif_" + str(uuid.uuid4())[:8],
        "trip_id": trip_id,
        "organizer_id": organizer_email,
        "organization_id": org_id,
        "type": "trip",
        "title": "🏔️ New Trip Available",
        "message": f"{trip.get('title')} ({trip.get('days')} Days / {trip.get('nights')} Nights) starting from ₹{trip.get('price_adult')}/person on {trip.get('start_date')}. {len(trip.get('destinations', []))} destinations covered.",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    if db_available:
        try:
            await db.packages_notifications.insert_one(notif)
        except Exception:
            pass
    MOCK_NOTIFICATIONS_DB.append(notif)
    return {"success": True, "notification": notif}

@api_router.get("/notifications")
async def get_all_notifications_view(email: Optional[str] = None):
    """Return notifications.
    When `email` is supplied the list is filtered by role:
    - superadmin / admin / organizer  →  only trip-type notifs from their own org
    - regular user                     →  all public trip-type broadcasts
    Without `email` the full unfiltered list is returned (legacy / admin-only).
    """
    notifs = []
    if db_available:
        try:
            cursor = db.packages_notifications.find({}).sort("created_at", -1)
            docs = await cursor.to_list(200)
            for doc in docs:
                doc["id"] = doc.get("id", str(doc.get("_id")))
                if "_id" in doc:
                    doc["_id"] = str(doc["_id"])
                notifs.append(doc)
        except Exception:
            notifs = list(MOCK_NOTIFICATIONS_DB)
    else:
        notifs = list(MOCK_NOTIFICATIONS_DB)

    notifs.sort(key=lambda n: n.get("created_at", ""), reverse=True)

    # ── Role-based filtering ──────────────────────────────────────────────────
    if email:
        user_info = await _resolve_admin_user(email)
        caller_role = "user"
        caller_org = ""
        if user_info:
            caller_role = user_info.get("role", "user")
            caller_org = user_info.get("organization_id", "")

        if caller_role == "superadmin":
            filtered = notifs
        elif caller_role == "admin":
            filtered = [
                n for n in notifs
                if n.get("organization_id") == caller_org
            ]
        else:
            filtered = [
                n for n in notifs
                if n.get("user_email") == email or (n.get("type") == "trip" and not n.get("user_email"))
            ]

        return {"notifications": filtered}

    return {"notifications": notifs}

from admin_api import superadmin_router
app.include_router(api_router)
app.include_router(superadmin_router, prefix="/api/superadmin")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Shutdown is now handled in the lifespan context manager above

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
