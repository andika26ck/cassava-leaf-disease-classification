# Local API Contract

FastAPI serves the built React/Vite app and JSON API on one local origin. Keep API routes under `/api`.

## `GET /api/health`
Returns service readiness, selected device, and whether each model artifact is available. Do not return private filesystem paths.

Example:
```json
{
  "status": "ok",
  "device": "cuda",
  "models": {
    "cnn": {"available": true},
    "mobilenet_v2": {"available": true}
  }
}
```

## `POST /api/predict`
Multipart fields:
- `file`: one JPEG/PNG image
- `model`: `cnn` or `mobilenet_v2`
- optional `gradcam`: boolean, default true when supported

Validate content type, decoded image, and a documented max upload size. Return a useful 4xx response for invalid input. Do not trust the filename or file extension alone.

Successful response shape:
```json
{
  "model": "mobilenet_v2",
  "predicted_class": {"id": 4, "name": "Healthy"},
  "confidence": 0.0,
  "probabilities": [
    {"id": 0, "name": "Cassava Bacterial Blight (CBB)", "probability": 0.0},
    {"id": 1, "name": "Cassava Brown Streak Disease (CBSD)", "probability": 0.0},
    {"id": 2, "name": "Cassava Green Mottle (CGM)", "probability": 0.0},
    {"id": 3, "name": "Cassava Mosaic Disease (CMD)", "probability": 0.0},
    {"id": 4, "name": "Healthy", "probability": 0.0}
  ],
  "gradcam": {"available": true, "overlay_data_url": "data:image/png;base64,..."},
  "notice": "Hasil ini adalah prediksi model untuk demonstrasi akademik, bukan diagnosis ahli."
}
```
Values above are schema examples, not model results.

## `GET /api/metrics`
Return actual saved evaluation metrics for CNN and MobileNetV2, including split identifier, class names, metrics, confusion matrices, and artifact generation timestamp. If training/evaluation has not run, return a clear not-ready status rather than sample numbers.

## Inference behavior
- Load model artifacts once at startup or lazily with a safe cache.
- Run inference without gradients except where Grad-CAM requires gradients.
- Ensure Grad-CAM and probabilities come from the same model and preprocessed image.
- Keep long-running inference off the event loop using an appropriate thread/process strategy.
- Handle missing checkpoints with actionable messages.
