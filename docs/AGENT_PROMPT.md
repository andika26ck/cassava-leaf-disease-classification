# Prompt for the AI Coding Agent

You are working on the user's existing repository:
https://github.com/andika26ck/cassava-leaf-disease-classification

The user is building a serious local UAP project titled **“Klasifikasi Penyakit Daun Singkong Menggunakan CNN dan MobileNetV2 dengan Visualisasi Grad-CAM.”** Read `PROJECT_BRIEF.md`, `EXPERIMENT_PLAN.md`, `API_CONTRACT.md`, and `UI_DESIGN.md` before changing code. Also inspect the existing repository before deciding its structure. Preserve useful existing work.

## Required stack and runtime
- Python + PyTorch/torchvision for models.
- FastAPI backend.
- React + TypeScript + Vite frontend, served locally through FastAPI after build.
- User has an NVIDIA RTX 4060; detect and report CUDA/GPU state. Do not claim GPU use if PyTorch cannot see CUDA.

## Dataset
The local archive is `D:\Kuliah\SEMESTER VII\Macbine Learning\Praktikum\Week 14\cassava-leaf-disease-classification.zip`. It contains 21,397 labeled images, `train.csv`, `label_num_to_disease_map.json`, `train_images/`, TFRecords, and a single public test image. Do not edit/delete the archive. Extract only into a clearly documented ignored local data path. Do not commit archive, extracted image data, checkpoints, secrets, or machine-specific absolute paths.

Class mapping: 0 CBB (1,087), 1 CBSD (2,189), 2 CGM (2,386), 3 CMD (13,158), 4 Healthy (2,577). The pronounced imbalance must be reflected in training strategy and evaluation.

## Required project behavior
1. Validate dataset paths, labels, image readability, and class counts.
2. Create and save one seeded stratified train/validation/test split reused for both models.
3. Implement a CNN baseline and MobileNetV2 with documented transfer-learning strategy.
4. Keep augmentations in training only; prevent split leakage.
5. Train/evaluate with reproducible configs and real metrics. Include accuracy, macro-F1, weighted-F1, per-class precision/recall/F1, confusion matrix, and inference latency.
6. Implement Grad-CAM carefully and explain what it does and does not establish.
7. Build the React frontend to the design in `UI_DESIGN.md`: upload and preview, model selector, result, all-class probabilities, original/Grad-CAM view, evaluation page, dataset/method page, purposeful subtle animation, reduced-motion and accessibility support.
8. Implement API routes matching `API_CONTRACT.md`. Metrics must come from actual saved evaluation artifacts; never fabricate placeholder scores.
9. Provide clear local setup/run commands and document GPU prerequisites, training, inference, and troubleshooting in README.

## Working method
- First report the existing repository structure and identify any conflicting assumptions.
- Implement in reviewable stages: project skeleton/config; data validation/split; models/training/evaluation; Grad-CAM/API; frontend; documentation.
- Keep secrets out of code and use `.gitignore` for local data/artifacts.
- Use clear error messages for missing dataset, CUDA, or checkpoints.
- Do not silently download a substitute dataset.
- Do not add tests unless asked; perform only checks needed to verify the requested implementation and report exactly what was run.
- At completion, summarize changed files, commands to run, observed GPU state, actual verification results, and remaining limitations. Do not claim anything that was not verified.
