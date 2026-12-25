FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 CASSAVA_ARTIFACTS_DIR=/app/backend/artifacts
WORKDIR /app
COPY backend/requirements-deploy.txt ./backend/requirements-deploy.txt
RUN python -m pip install --no-cache-dir -r backend/requirements-deploy.txt
COPY backend/ ./backend/
CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
