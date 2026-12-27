import { useState } from 'react'
import { CheckCircle2, Eye, XCircle } from 'lucide-react'
import { GRADCAM_AUDIT_CASES } from '../data/projectData'
import { MODEL_LABELS, fmtScore } from '../utils/format'
import { GradCamViewer } from '../components/GradCamViewer'
import { Badge, Notice, Panel, PanelHeader } from '../components/UiPrimitives'

type Props = {
  showPercent: boolean
  defaultCamMode: 'overlay' | 'side-by-side' | 'split'
}

export function ExplainabilityPage({ showPercent, defaultCamMode }: Props) {
  const [filterModel, setFilterModel] = useState<'all' | 'cnn' | 'mobilenet_v2'>('all')
  const [filterCase, setFilterCase] = useState<'all' | 'correct' | 'incorrect'>('all')

  const visibleCases = GRADCAM_AUDIT_CASES.filter((item) => {
    if (filterModel !== 'all' && item.model !== filterModel) return false
    if (filterCase !== 'all' && item.caseType !== filterCase) return false
    return true
  })

  return (
    <div className="page-stack">
      <Panel>
        <PanelHeader
          eyebrow="AUDIT EXPLAINABILITY · TEST SPLIT"
          title="Studi Kasus Grad-CAM (Benar vs Salah)"
          subtitle="Empat contoh nyata dari audit kualitatif backend (backend/artifacts/gradcam_audit/). Gunakan mode Overlay, Side-by-side, atau Split untuk membandingkan fokus aktivasi tiap model."
        />
        <div className="filter-bar">
          <div className="segmented-control" role="tablist" aria-label="Filter model">
            <button type="button" className={filterModel === 'all' ? 'active' : ''} onClick={() => setFilterModel('all')}>
              Semua Model (4)
            </button>
            <button type="button" className={filterModel === 'mobilenet_v2' ? 'active' : ''} onClick={() => setFilterModel('mobilenet_v2')}>
              MobileNetV2
            </button>
            <button type="button" className={filterModel === 'cnn' ? 'active' : ''} onClick={() => setFilterModel('cnn')}>
              CNN Baseline
            </button>
          </div>
          <div className="segmented-control" role="tablist" aria-label="Filter hasil">
            <button type="button" className={filterCase === 'all' ? 'active' : ''} onClick={() => setFilterCase('all')}>
              Semua
            </button>
            <button type="button" className={filterCase === 'correct' ? 'active' : ''} onClick={() => setFilterCase('correct')}>
              Prediksi Benar
            </button>
            <button type="button" className={filterCase === 'incorrect' ? 'active' : ''} onClick={() => setFilterCase('incorrect')}>
              Prediksi Salah
            </button>
          </div>
        </div>
      </Panel>

      <div className="audit-cases-grid">
        {visibleCases.map((item) => (
          <Panel key={item.id} className="audit-case-card">
            <div className="audit-case-head">
              <div>
                <div className="audit-case-badges">
                  <Badge tone={item.model === 'mobilenet_v2' ? 'green' : 'sage'}>
                    {MODEL_LABELS[item.model]}
                  </Badge>
                  <Badge tone={item.caseType === 'correct' ? 'green' : 'red'}>
                    {item.caseType === 'correct' ? (
                      <>
                        <CheckCircle2 size={12} /> Benar
                      </>
                    ) : (
                      <>
                        <XCircle size={12} /> Salah
                      </>
                    )}
                  </Badge>
                </div>
                <h3>
                  <code>{item.sampleId}</code>
                </h3>
              </div>
              <div className="audit-conf">
                <span>Confidence</span>
                <b>{fmtScore(item.confidence, showPercent)}</b>
              </div>
            </div>

            <div className="audit-label-compare">
              <div>
                <small>Aktual</small>
                <b>{item.actualCode}</b>
              </div>
              <span className="pair-arrow">→</span>
              <div>
                <small>Prediksi</small>
                <b className={item.caseType === 'correct' ? 'txt-green' : 'txt-amber'}>
                  {item.predictedCode}
                </b>
              </div>
            </div>

            <GradCamViewer
              origSrc={item.origSrc}
              overlaySrc={item.overlaySrc}
              altOrig={`Citra audit ${item.sampleId}`}
              defaultMode={defaultCamMode}
              defaultOpacity={70}
              caption=""
            />

            <div className="audit-notes">
              <p>
                <b>Observasi visual:</b> {item.reviewNote}
              </p>
              <p className="audit-takeaway">
                <Eye size={14} /> {item.takeaway}
              </p>
            </div>
          </Panel>
        ))}
      </div>

      <Notice title="Mengapa Audit Kasus Salah Penting?">
        Seperti terlihat pada <code>3481863039.jpg</code> (CNN) dan <code>1034735631.jpg</code>{' '}
        (MobileNetV2), aktivasi hangat dapat meluber ke latar belakang dan model bisa salah dengan
        confidence tinggi (79,6%). Karena itu Grad-CAM diperlakukan sebagai inspeksi sensitivitas
        fitur, bukan bukti lokalisasi lesi penyakit atau kebenaran diagnosis.
      </Notice>
    </div>
  )
}
