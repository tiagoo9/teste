from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import pandas as pd
import os
import joblib
from logic import calculate_criteria_weights, topsis_ranking, preprocess_for_topsis, PricePredictor

app = FastAPI(title="NineGears AI API")

# CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load data on startup
DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "data_cleaned.csv")
# Model and Transformer Paths
MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "models")
MODEL_PATH = os.path.join(MODELS_DIR, "vehicle_price_model.joblib")
SCALER_PATH = os.path.join(MODELS_DIR, "scaler.joblib")
BINARY_ENCODER_PATH = os.path.join(MODELS_DIR, "binary_encoder.joblib")
TARGET_ENCODER_PATH = os.path.join(MODELS_DIR, "target_encoder.joblib")

pool = pd.read_csv(DATA_PATH)
predictor = PricePredictor(
    model_path=MODEL_PATH,
    scaler_path=SCALER_PATH,
    binary_encoder_path=BINARY_ENCODER_PATH,
    target_encoder_path=TARGET_ENCODER_PATH
)

class RecommendationRequest(BaseModel):
    profile: str # 'User Normal' or 'Empresa/Frota'
    priorities: List[float] # Performance, Economy, Reliability, Comfort, Safety
    price_pref: str # 'Melhor negócio' or 'Quero o topo de gama'
    filters: Dict[str, Any] # These will be used for HARD filtering
    soft_preferences: Optional[Dict[str, Any]] = None # These will be used for TOPSIS scoring
    marketplace_info: Optional[Dict[str, Any]] = None
    custom_impacts: Optional[List[str]] = None # List of '+' or '-'

@app.get("/")
def read_root():
    return {"status": "ok", "message": "NineGears AI API is running"}

@app.post("/recommend")
def recommend(request: RecommendationRequest):
    try:
        # 0. Separate Hard and Soft Filters
        # Soft preferences come directly from request.soft_preferences
        soft_prefs = request.soft_preferences or {}
        
        # 1. Filtering (Hard)
        df = pool.copy()
        f = request.filters
        
        # Common Filters
        if f.get('make') and f['make'] != 'Todos':
            df = df[df['manufacturer'] == f['make'].lower()]
        
        if f.get('size') and f['size'] != 'Todos':
            df = df[df['Vehicle Size'] == f['size']]

        if f.get('doors') and f['doors'] != 'Todos':
            df = df[df['Number of Doors'] == float(f['doors'])]

        if f.get('electric') and f['electric'] != 'Todos':
            val = 1 if f['electric'] == 'Sim' else 0
            df = df[df['Is_Electric'] == val]

        if f.get('luxury') and f['luxury'] != 'Todos':
            val = 1 if f['luxury'] == 'Sim' else 0
            df = df[df['Is_Luxury'] == val]

        # Profile Specific Filters
        if request.profile == 'User Normal':
            if f.get('style') and f['style'] != 'Todos':
                df = df[df['type'] == f['style'].lower() if isinstance(f['style'], str) else f['style']]
            if f.get('transmission') and f['transmission'] != 'Todos':
                df = df[df['transmission'] == f['transmission'].lower()]
        else:
            if f.get('drive') and f['drive'] != 'Todos':
                df = df[df['drive'] == f['drive'].lower()]

        if len(df) == 0:
            return {"results": [], "message": "Nenhum veículo encontrado com estes filtros."}

        # 2. Preparation & Ranking
        target_cols, impacts = preprocess_for_topsis(
            df, 
            request.profile, 
            request.price_pref, 
            request.custom_impacts,
            soft_preferences=soft_prefs
        )
        
        # 3. Weights
        # Calculate how many soft preference columns were actually added
        soft_count = len(target_cols) - len(request.priorities)
        weights = calculate_criteria_weights(request.priorities, soft_pref_count=soft_count)
        
        # Ensure columns exist and fill NaNs
        t_data = df[target_cols].copy()
        t_data = t_data.fillna(t_data.mean())
        
        df['score'] = topsis_ranking(t_data, weights, impacts)
        
        # 4. Sorting & Formatting
        # Sort by score DESC
        top_v = df.sort_values('score', ascending=False).head(10)
        results = top_v.to_dict(orient='records')
        
        # 5. Predict Market Prices
        for car in results:
            pred_data = {**car}
            if request.marketplace_info:
                pred_data.update(request.marketplace_info)
            
            car['predicted_price'] = predictor.predict(pred_data)
        
        return {
            "results": results,
            "weights": weights.tolist()
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/filter-options")
def get_filters():
    return {
        "makes": sorted([m.title() for m in pool['manufacturer'].unique().tolist()]),
        "styles": sorted([s.title() for s in pool['type'].unique().tolist()]),
        "sizes": sorted(pool['Vehicle Size'].unique().tolist()),
        "transmissions": sorted([t.title() for t in pool['transmission'].unique().tolist()]),
        "doors": sorted([str(int(d)) for d in pool['Number of Doors'].dropna().unique().tolist()]),
        "wheels": sorted([w.upper() for w in pool['drive'].unique().tolist()])
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
