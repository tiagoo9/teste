FROM python:3.10-slim

WORKDIR /app

# Install dependencies first for caching
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ ./backend/

# Copy required data and models
COPY data/ ./data/
COPY models/ ./models/

# Set working directory to backend to run the app
WORKDIR /app/backend

EXPOSE 8000

# Run with uvicorn for better performance in production
CMD ["python", "main.py"]
