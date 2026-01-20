import numpy as np
import pandas as pd
from typing import List, Dict, Any, Optional
import os
import joblib

def calculate_criteria_weights(vals: List[float], soft_pref_count: int = 0) -> np.ndarray:
    """
    Calculates weights from a list of priority values.
    If soft_pref_count > 0, adds equal weighting for soft preference pseudo-columns.
    """
    if not vals:
        return np.array([])
        
    # Baseline weights from the sliders
    base_weights = np.array(vals) / sum(vals)
    
    if soft_pref_count == 0:
        return base_weights
        
    # We allocate a portion of the "total weight" to soft preferences.
    # Let's say soft preferences as a whole are as important as the top slider.
    # We'll give 30% of total weight to soft preferences, shared among them.
    soft_weight_total = 0.3
    adjusted_base_weights = base_weights * (1 - soft_weight_total)
    
    soft_weights = np.full(soft_pref_count, soft_weight_total / soft_pref_count)
    
    return np.concatenate([adjusted_base_weights, soft_weights])

def topsis_ranking(df: pd.DataFrame, weights: np.ndarray, impacts: List[str]) -> pd.Series:
    """
    Implementation of the TOPSIS algorithm.
    """
    # Normalization (Vector normalization)
    # Handle cases where column sum of squares is zero to avoid division by zero
    norm_df = df / np.sqrt((df**2).sum()).replace(0, 1)
    
    # Weighted Matrix
    weighted_df = norm_df.multiply(weights, axis=1)
    
    # Positive and Negative Ideals
    ideal_best = []
    ideal_worst = []
    
    for i, impact in enumerate(impacts):
        if impact == '+':
            ideal_best.append(weighted_df.iloc[:, i].max())
            ideal_worst.append(weighted_df.iloc[:, i].min())
        else:
            ideal_best.append(weighted_df.iloc[:, i].min())
            ideal_worst.append(weighted_df.iloc[:, i].max())
            
    # Distances to Ideals
    dist_best = np.sqrt(((weighted_df - ideal_best)**2).sum(axis=1))
    dist_worst = np.sqrt(((weighted_df - ideal_worst)**2).sum(axis=1))
    
    # Relative proximity score
    # Score = d- / (d+ + d-)
    score = dist_worst / (dist_best + dist_worst + 1e-10) # epsilon to avoid division by zero
    return score

class PricePredictor:
    def __init__(self, model_path: str, scaler_path: str, binary_encoder_path: str, target_encoder_path: str):
        self.model = None
        self.scaler = None
        self.binary_encoder = None
        self.target_encoder = None
        
        try:
            if os.path.exists(model_path):
                self.model = joblib.load(model_path)
                print(f"Model loaded from {model_path}")
            if os.path.exists(scaler_path):
                self.scaler = joblib.load(scaler_path)
                print(f"Scaler loaded from {scaler_path}")
            if os.path.exists(binary_encoder_path):
                self.binary_encoder = joblib.load(binary_encoder_path)
                print(f"Binary Encoder loaded from {binary_encoder_path}")
            if os.path.exists(target_encoder_path):
                self.target_encoder = joblib.load(target_encoder_path)
                print(f"Target Encoder loaded from {target_encoder_path}")
        except Exception as e:
            print(f"Error loading model files: {e}")
            
    def predict(self, car_data: dict) -> float:
        """
        Predicts price using the pipeline if available, otherwise uses a depreciation fallback.
        """
        # Fallback if no model loaded
        if self.model is None:
            return self._fallback_prediction(car_data)

        try:
            import datetime
            curr_year = datetime.datetime.now().year
            
            # 1. Extract and Normalize Local Data
            make = str(car_data.get('manufacturer', car_data.get('Make', ''))).lower()
            model_name = str(car_data.get('model', car_data.get('Model', ''))).lower()
            year = car_data.get('Year', car_data.get('year', curr_year))
            cylinders = car_data.get('cylinders', car_data.get('Engine Cylinders', 4))
            odometer = car_data.get('odometer', 50000)
            title = str(car_data.get('title_status') or 'clean').lower()
            size = str(car_data.get('Vehicle Size') or car_data.get('size') or 'mid-size').lower()
            v_type = str(car_data.get('type') or 'sedan').lower()
            color = str(car_data.get('paint_color') or 'white').lower()
            condition = str(car_data.get('condition') or 'good').lower()
            transmission = str(car_data.get('transmission') or 'automatic').lower()
            fuel = str(car_data.get('fuel') or 'gas').lower()
            drive = str(car_data.get('drive') or 'fwd').lower()

            age = float(curr_year - year)
            
            # Condition normalization as per notebook logic
            clean_condition = condition
            if clean_condition == 'excellent': clean_condition = 'good'
            if clean_condition == 'new': clean_condition = 'like new'
            
            # 2. Create input DataFrame for encoders
            # Note: TargetEncoder was fitted on 16 columns including 'price'
            cols_order = [
                'price', 'manufacturer', 'model', 'condition', 'cylinders', 'fuel',
                'odometer', 'title_status', 'transmission', 'drive', 'size', 'type',
                'paint_color', 'age', 'condition_is_missing'
            ]
            
            X = pd.DataFrame([{
                'price': 0, # Dummy
                'manufacturer': make,
                'model': model_name,
                'condition': clean_condition,
                'cylinders': float(cylinders),
                'fuel': fuel,
                'odometer': float(odometer),
                'title_status': title,
                'transmission': transmission,
                'drive': drive,
                'size': size,
                'type': v_type,
                'paint_color': color,
                'age': age,
                'condition_is_missing': 0,
            }])
            
            # Reorder to match training data exactly
            X = X[cols_order]

            # 3. Apply Transformations
            if self.target_encoder:
                X = self.target_encoder.transform(X)
            
            if self.binary_encoder:
                X = self.binary_encoder.transform(X)

            # Ensure columns are in the correct order for the scaler/model
            if self.scaler and hasattr(self.scaler, 'feature_names_in_'):
                # Ensure all required columns are present (some might be missing from OHE/Binary if value was never seen)
                for col in self.scaler.feature_names_in_:
                    if col not in X.columns:
                        X[col] = 0
                X = X[self.scaler.feature_names_in_]
            
            X = X.select_dtypes(include=['number'])
            
            # Final check on columns
            if 'price' in X.columns:
                X = X.drop(columns=['price'])

            # 4. Predict
            if self.scaler:
                X_scaled = self.scaler.transform(X)
                pred = self.model.predict(X_scaled)
            else:
                pred = self.model.predict(X)
                
            return float(pred[0])

        except Exception as e:
            print(f"Prediction logic error: {e}")
            import traceback
            traceback.print_exc()
            return self._fallback_prediction(car_data)

    def _fallback_prediction(self, car_data: dict) -> float:
        msrp = car_data.get('MSRP', 0)
        age = car_data.get('Age', 0)
        depreciation = 0.08 
        predicted = msrp * (1 - (age * depreciation))
        return max(predicted, msrp * 0.3)

from typing import Optional, List
def preprocess_for_topsis(
    pool: pd.DataFrame, 
    profile: str, 
    price_pref: str, 
    custom_impacts: Optional[List[str]] = None,
    soft_preferences: Optional[Dict[str, Any]] = None
):
    """
    Derived features and impacts based on user profile. 
    Allows overriding impacts and adding soft preferences as pseudo-columns.
    """
    if profile == 'User Normal':
        target_cols = ['MSRP', 'Age', 'Highway_MPG_Rating', 'Engine HP']
        price_impact = '-' if price_pref == 'Melhor negócio' else '+'
        impacts = [price_impact, '-', '+', '+']  # HP is typically + for normal users who want power
    else:
        target_cols = ['MSRP', 'Highway_MPG_Rating', 'City_MPG_Rating', 'Age', 'Engine HP']
        impacts = ['-', '+', '+', '-', '+']

    # Override impacts if provided
    if custom_impacts and len(custom_impacts) == len(target_cols):
        impacts = custom_impacts

    # Handle Soft Preferences
    # Map frontend keys to dataset columns
    key_map = {
        'make': 'manufacturer',
        'style': 'type',
        'size': 'Vehicle Size',
        'transmission': 'transmission',
        'doors': 'Number of Doors',
        'electric': 'Is_Electric',
        'luxury': 'Is_Luxury',
        'drive': 'drive'
    }

    if soft_preferences:
        for col, pref_values in soft_preferences.items():
            if not pref_values or pref_values == 'Todos':
                continue
            
            # Map key to actual column name
            ds_col = key_map.get(col, col)
            
            pref_col_name = f"pref_{col}"
            
            # Convert single value to list for uniform handling
            if not isinstance(pref_values, list):
                pref_values = [pref_values]
            
            if ds_col in pool.columns:
                if pool[ds_col].dtype == object:
                    # Categorical with Ordinal Scoring
                    prefs_lower = [str(p).lower() for p in pref_values]
                    
                    def score_categorical(x):
                        try:
                            val_lower = str(x).lower()
                            if val_lower in prefs_lower:
                                idx = prefs_lower.index(val_lower)
                                return max(0.1, 1.0 - (idx * 0.1))
                            return 0.1
                        except:
                            return 0.1
                            
                    pool[pref_col_name] = pool[ds_col].apply(score_categorical)
                else:
                    # Boolean or numeric match with Ordinal Scoring
                    def score_numeric(x):
                        # Simple match for lists
                        if x in pref_values or str(x) in pref_values:
                            # Try to find index either way
                            try:
                                if x in pref_values:
                                    idx = pref_values.index(x)
                                else:
                                    idx = pref_values.index(str(x))
                                return max(0.1, 1.0 - (idx * 0.1))
                            except:
                                return 1.0 # Default match
                        return 0.1
                        
                    pool[pref_col_name] = pool[ds_col].apply(score_numeric)
                
                target_cols.append(pref_col_name)
                impacts.append('+') # We always want to maximize preference matches

    return target_cols, impacts
