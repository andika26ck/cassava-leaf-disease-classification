export type PageId =
  | 'home'
  | 'overview'
  | 'analysis'
  | 'evaluation'
  | 'explainability'
  | 'dataset'
  | 'history'
  | 'reports'
  | 'settings'

export type ModelKey = 'cnn' | 'mobilenet_v2'

export type ProbItem = {
  id?: number
  name: string
  probability: number
}

export type PredictionResult = {
  model: ModelKey | string
  predicted_class: { id?: number; name: string }
  confidence: number
  probabilities: ProbItem[]
  gradcam: {
    available: boolean
    overlay_data_url: string | null
  }
  notice: string
}

export type PerClassMetric = {
  name: string
  precision: number
  recall: number
  f1: number
}

export type TrainingCurvePoint = {
  epoch: number
  loss: number
  val_macro_f1: number
}

export type TrainingMeta = {
  curves: TrainingCurvePoint[]
  device: string
  gpu?: string | null
  cuda?: string | null
  seconds: number
  model: string
  seed: number
  started_at_utc?: string
  epochs_completed: number
  max_epochs_requested?: number
  batch_size: number
  optimizer: string
  learning_rate: number
  loss: string
  image_size: number
  early_stopping_patience: number
  parameter_count: number
  torch?: string
  torchvision?: string
}

export type MajorityBaseline = {
  name?: string
  predicted_class: string
  accuracy: number
  macro_f1: number
  weighted_f1: number
  per_class?: PerClassMetric[]
  confusion_matrix?: number[][]
}

export type ModelMetrics = {
  status: string
  model?: string
  timestamp?: string
  device?: string
  class_names?: string[]
  accuracy?: number
  macro_precision?: number
  macro_recall?: number
  macro_f1?: number
  weighted_f1?: number
  per_class?: PerClassMetric[]
  confusion_matrix?: number[][]
  majority_baseline?: MajorityBaseline
  inference_ms_per_image?: number
  test_samples?: number
  training?: TrainingMeta
}

export type HistoryItem = {
  id: string
  date: string
  filename: string
  mode: 'single' | 'compare'
  source?: 'upload' | 'sample'
  results: PredictionResult[]
}

export type SampleImageInfo = {
  id: string
  slug: string
  labelId: number
  shortCode: string
  fullName: string
  imageId: string
  src: string
  note: string
}

export type GradCamAuditCase = {
  id: string
  model: ModelKey
  sampleId: string
  actualClass: string
  actualCode: string
  predictedClass: string
  predictedCode: string
  caseType: 'correct' | 'incorrect'
  confidence: number
  origSrc: string
  overlaySrc: string
  reviewNote: string
  takeaway: string
}

export type DisplayPreferences = {
  theme: 'light' | 'dark'
  showPercent: boolean
  defaultModel: ModelKey
  defaultCamMode: 'overlay' | 'side-by-side' | 'split'
  compactNumbers: boolean
}
