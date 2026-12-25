# Grad-CAM review

Review performed on four held-out test images: one correct and one incorrect prediction for each model. PNG overlays and machine-readable records are under ignored `backend/artifacts/gradcam_audit/` and can be regenerated with `python inspect_gradcam.py` from `backend/`.

| Model | Test image | Actual | Predicted | Review |
|---|---|---|---|---|
| CNN | `3267041557.jpg` | CBSD | CBSD | Activation is broad over the leaf surface, with stronger warm response in central regions. It does not trace lesion boundaries. |
| CNN | `3481863039.jpg` | CMD | CBSD | Strong response spills into an out-of-focus object/background above the leaf. This is a clear example where the map should not be treated as disease localization. |
| MobileNetV2 | `3481863039.jpg` | CMD | CMD | Warm response is concentrated more on central/lower leaf tissue, but remains broad and includes some background. |
| MobileNetV2 | `1034735631.jpg` | CBSD | Healthy | Response spreads across leaf and background; the confident wrong prediction shows that confidence and Grad-CAM do not establish correctness. |

The API now returns a transparent warm heat overlay rather than tinting the entire image. This makes low-activation background less visually dominant, but does not make Grad-CAM a verified disease segmentation. The four examples are qualitative spot checks, not a comprehensive explanation audit.
