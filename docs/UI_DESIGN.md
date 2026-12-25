# UI Design — Plant Pathology Field Lab

## Product character
A focused academic analysis tool: calm, precise, practical, and grounded in agricultural research. Visual identity should support the image, prediction, and evaluation evidence.

## Navigation
- **Analisis** — upload, prediction, probabilities, Grad-CAM.
- **Evaluasi model** — CNN vs MobileNetV2 metrics, confusion matrices, class-level results.
- **Dataset & metode** — source, five classes, split, preprocessing, model notes, limitations.

## Analysis page layout
1. Compact header with project name and local service status.
2. Upload panel with drag/drop, browse action, supported formats, and image preview.
3. Model selector and primary analysis button.
4. Processing state with accessible text and restrained animation.
5. Result card with predicted class and confidence.
6. Probability chart listing all five classes; use labels and values, not color alone.
7. Original image and Grad-CAM overlay, with opacity control and explanatory caption.
8. Academic-use notice.

## Evaluation page
- Show actual run status and date/config.
- Compare models in a clear table and focused charts.
- Include macro-F1 and per-class recall prominently due to class imbalance.
- Make confusion matrix labels legible and explain row/column meaning.
- Never display placeholder numbers as results.

## Visual system
- Warm off-white canvas; forest-green primary; pale-green panels; limited amber for attention.
- Clear type scale and generous spacing; consistent borders and radii.
- Avoid decorative gradients, glassmorphism, oversized hero slogans, emoji iconography, and generic dashboard filler.
- Use real project imagery only when it helps explain the task; do not invent disease imagery or diagnosis claims.

## Motion
- Short state transitions for selected image, loading, completed result, and Grad-CAM visibility.
- Use CSS transitions or a small established motion dependency only where it improves feedback.
- Respect `prefers-reduced-motion`; provide immediate state changes when reduced motion is enabled.
- No looping decorative animation.

## Accessibility and responsive behavior
- Keyboard-operable upload, model selection, and controls; visible focus ring.
- Semantic headings, accessible names, and status announcements for upload/inference completion.
- Sufficient color contrast and non-color indicators.
- Responsive single-column layout on narrow screens; charts and images must not overflow.

## Applied design references
- [Carbon Design System dashboard guidance](https://v10.carbondesignsystem.com/data-visualization/dashboards/): establish visual hierarchy, reduce decoration that competes with interpretation, and keep chart layouts consistent.
- [U.S. Web Design System data visualization guidance](https://designsystem.digital.gov/components/data-visualizations/): prefer familiar chart forms, keep one main point per visualization, and provide accessible text/table equivalents.
- This application applies those principles with a restrained field-lab palette, compact persistent navigation, one primary upload action, clear result hierarchy, and labeled evaluation tables. It uses local system fonts so the preview has no external font dependency.
