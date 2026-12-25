# Experiment Plan

## 1. Data integrity and preparation
- Read images by joining `train.csv:image_id` with `train_images/<image_id>`.
- Read the canonical label names from `label_num_to_disease_map.json`; preserve ID mapping exactly.
- Validate that every CSV image exists, labels are in 0–4, images decode, and duplicates/missing files are reported.
- Keep the original archive untouched. Extract to an ignored local data directory only when implementation begins.
- Do not use the single public test image as a labeled evaluation set. Use a stratified split of the 21,397 labeled samples.

## 2. Splitting protocol
Use one fixed, seeded, stratified train/validation/test split shared by both models (suggestion: 70/15/15). Save the split manifest and seed. If a different split is chosen, document the reason and use it identically for both models. Do not tune decisions on test data.

## 3. Preprocessing and augmentation
- Resize/crop consistently to 224×224 for both models initially.
- Use model-appropriate normalization; for MobileNetV2 pretrained weights, use the transform associated with the selected torchvision weights.
- Apply augmentation only on training data; validation/test use deterministic transforms.
- Record the exact transforms and library versions.
- Consider class-weighted cross-entropy or a weighted sampler for imbalance. Choose using training data only and avoid combining aggressive balancing strategies without justification.

## 4. Models
### CNN baseline
A documented compact convolutional network trained from scratch. Record layer structure, parameter count, optimizer, learning rate, batch size, epochs, early stopping rule, and checkpoint selection rule.

### MobileNetV2
Use torchvision MobileNetV2 with documented pretrained weights. Replace the classifier for five classes. State whether the backbone is frozen initially and whether/when fine-tuning occurs. Record parameter count and training settings.

Use the same data splits and evaluation protocol. Model-specific normalization is allowed and must be documented.

## 5. Evaluation
Report for each model:
- Accuracy
- Macro precision, macro recall, macro-F1
- Weighted-F1
- Per-class precision, recall, and F1
- Confusion matrix with readable class names
- Inference latency under a documented measurement setup

Macro-F1 and per-class recall are important because CMD is about 61.5% of the labeled data. Include a majority-class baseline for context if practical. Report results from the held-out test split only after model choices are finalized.

## 6. Grad-CAM
- Identify and document the target convolutional layer for each model.
- Produce an overlay from the uploaded image and show original/overlay together or with a clear toggle.
- Label Grad-CAM as a visualization of model sensitivity, not proof of correct reasoning or disease localization.
- Check maps on correctly and incorrectly classified examples and record limitations.

## 7. Reproducibility and hardware
- Log seed, device, CUDA availability/version, GPU name, framework versions, image size, batch size, and run timestamp.
- Check `torch.cuda.is_available()` before training and record the actual device. The run completed with CUDA 12.1 on an NVIDIA GeForce RTX 4060 Laptop GPU. The script supports a CPU fallback, but CPU training performance was not benchmarked here.
- Start with a conservative batch size and adjust based on available VRAM. Support CPU inference fallback if feasible.
- Save checkpoints, config, split manifest, and metrics in ignored artifact directories; do not place large generated artifacts in Git unless intentionally selected.

## 8. No fabricated results
The UI and README must load metrics from actual generated artifacts. Until training is complete, display “not run yet” or omit result values. Never hard-code illustrative metrics as project results.

## Run completed
- Integrity: 21,397 rows; no missing or unreadable images and no duplicate SHA-256 content found.
- Split: stratified 70/15/15, seed 42, 14,977/3,210/3,210 samples.
- Imbalance: inverse-frequency class-weighted cross entropy, train split only; no rebalancing of validation/test.
- CNN: early stopped after 7 epochs; best checkpoint selected by validation macro-F1.
- MobileNetV2: ImageNet `MobileNet_V2_Weights.DEFAULT`, whole network fine-tuned; early stopped after 6 epochs, best checkpoint selected by validation macro-F1.
- Evaluation: both models evaluated on the same 3,210-row test split. Results are stored locally in ignored artifact JSON files and documented in README.
- Training configs: seed 42; AdamW; weighted cross entropy; CNN batch 32/lr 0.0003; MobileNetV2 batch 16/lr 0.0001; 224×224 inputs; patience 3. Torch 2.5.1+cu121 and torchvision 0.20.1+cu121.
- Latency measurement: wall-clock time for iterating through the test DataLoader (including image decode/resize/normalization and forward pass), divided by test sample count. GPU synchronization is performed before recording.
- Grad-CAM/API: upload inference returned five probabilities and a transparent overlay. Four test examples (one correct and one incorrect per model) were reviewed visually; see `docs/GRADCAM_REVIEW.md`. Maps remain broad sensitivity views rather than disease localization.
