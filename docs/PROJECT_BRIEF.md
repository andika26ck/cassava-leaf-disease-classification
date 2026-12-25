# Project Brief — Cassava Leaf Disease Classification

## Project identity
- **Title:** Klasifikasi Penyakit Daun Singkong Menggunakan CNN dan MobileNetV2 dengan Visualisasi Grad-CAM
- **Theme:** Agriculture
- **GitHub repository:** https://github.com/andika26ck/cassava-leaf-disease-classification
- **Dataset source:** https://www.kaggle.com/competitions/cassava-leaf-disease-classification
- **Local dataset archive:** `cassava-leaf-disease-classification.zip` in this directory

## Goal
Build a local web application that classifies an uploaded cassava leaf image into one of five dataset labels. Train and compare a CNN baseline and MobileNetV2, explain predictions with Grad-CAM, document the experiment, and demonstrate the application.

The application is an academic demonstration. Its output is not an expert diagnosis or treatment recommendation.

## Confirmed dataset facts
The ZIP was inspected without extraction. It contains 21,397 labeled training images under `train_images/`, `train.csv`, `label_num_to_disease_map.json`, one public test image, and train/test TFRecord files. Labels in `train.csv` have this distribution:

| ID | Label | Count |
|---:|---|---:|
| 0 | Cassava Bacterial Blight (CBB) | 1,087 |
| 1 | Cassava Brown Streak Disease (CBSD) | 2,189 |
| 2 | Cassava Green Mottle (CGM) | 2,386 |
| 3 | Cassava Mosaic Disease (CMD) | 13,158 |
| 4 | Healthy | 2,577 |

CMD is about 61.5% of the labeled set. Treat class imbalance as a central experiment concern.

## Chosen technology direction
- Python 3.10+ (confirm installed version before implementation)
- PyTorch and torchvision for training and inference
- FastAPI for backend and local API
- React + TypeScript + Vite for frontend; serve the production build through FastAPI for a single local app origin
- Local inference on the user's NVIDIA RTX 4060, after confirming CUDA/PyTorch availability

## Main user flow
1. Open the local app.
2. Upload a cassava leaf image and preview it.
3. Select CNN or MobileNetV2 (or select the default model clearly).
4. Run inference.
5. View predicted class, confidence, class probabilities, original image, and Grad-CAM overlay.
6. Visit model evaluation to inspect comparable test metrics and confusion matrices.

## Model and explainability scope
- CNN baseline trained from scratch.
- MobileNetV2 initialized with ImageNet weights, with a documented frozen-feature and/or fine-tuning strategy.
- Grad-CAM for each supported model if technically reliable; document target-layer selection. If the baseline implementation cannot produce a stable Grad-CAM map, record that limitation and provide Grad-CAM for MobileNetV2 rather than presenting a misleading map.
- The predicted class and Grad-CAM map must refer to the same selected model and input.

## UI direction
Create a restrained field-research / plant-pathology-lab interface. Use warm off-white backgrounds, forest green as the primary action/navigation color, pale green surfaces, and a small amber accent. Use clear typography, generous spacing, a compact sidebar, and responsive layouts. Avoid generic AI-dashboard decoration, gratuitous gradients, glass effects, emoji decoration, and motion without a clear purpose.

Use subtle functional motion: upload/preview transition, clear inference progress state, result reveal, and a gentle Grad-CAM fade-in. Respect reduced-motion preferences and retain visible focus states.

## Deliverables
- Reproducible training and evaluation code for both models.
- Saved model checkpoints and metadata/configuration.
- FastAPI application and React frontend.
- Prediction and metrics interfaces.
- Grad-CAM visualization.
- Model comparison artifacts (metrics, confusion matrices, training curves as appropriate).
- README with setup, training, run, and demo instructions.
- Final GitHub repository contents and live local demo for assessment.

## Boundaries
- Do not modify or delete the source ZIP.
- Do not commit the 6.2 GB ZIP, extracted images, secrets, or machine-specific paths to Git.
- Do not invent experimental metrics. Show only values actually produced by the saved evaluation run.
- Before coding, inspect the existing repository and preserve useful existing work.
