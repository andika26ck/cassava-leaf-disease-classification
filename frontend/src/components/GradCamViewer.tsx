import { useState } from 'react'
import { Columns2, Layers, SlidersHorizontal } from 'lucide-react'

type ViewMode = 'overlay' | 'side-by-side' | 'split'

type Props = {
  origSrc: string
  overlaySrc: string
  altOrig?: string
  defaultMode?: ViewMode
  defaultOpacity?: number
  caption?: string
}

export function GradCamViewer({
  origSrc,
  overlaySrc,
  altOrig = 'Gambar daun singkong',
  defaultMode = 'overlay',
  defaultOpacity = 62,
  caption = 'Area hangat menunjukkan wilayah yang paling memengaruhi aktivasi kelas prediksi model, bukan batas penyakit atau bukti diagnosis.',
}: Props) {
  const [mode, setMode] = useState<ViewMode>(defaultMode)
  const [opacity, setOpacity] = useState(defaultOpacity)
  const [splitPos, setSplitPos] = useState(50)

  return (
    <div className="cam-viewer">
      <div className="cam-controls">
        <div className="segmented-control compact" role="tablist" aria-label="Mode tampilan Grad-CAM">
          <button
            type="button"
            className={mode === 'overlay' ? 'active' : ''}
            onClick={() => setMode('overlay')}
            title="Tampilan overlay dengan slider opasitas"
          >
            <Layers size={13} /> Overlay
          </button>
          <button
            type="button"
            className={mode === 'side-by-side' ? 'active' : ''}
            onClick={() => setMode('side-by-side')}
            title="Bandingkan berdampingan"
          >
            <Columns2 size={13} /> Side-by-side
          </button>
          <button
            type="button"
            className={mode === 'split' ? 'active' : ''}
            onClick={() => setMode('split')}
            title="Geser tirai perbandingan"
          >
            <SlidersHorizontal size={13} /> Split
          </button>
        </div>

        {(mode === 'overlay' || mode === 'split') && (
          <label className="opacity-slider">
            <span>
              Opasitas <b>{opacity}%</b>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
            />
          </label>
        )}
      </div>

      {mode === 'side-by-side' && (
        <div className="cam-stage-grid">
          <figure className="cam-frame">
            <img src={origSrc} alt={altOrig} />
            <figcaption>Citra Asli</figcaption>
          </figure>
          <figure className="cam-frame">
            <img src={origSrc} alt="" aria-hidden="true" />
            <img
              src={overlaySrc}
              alt="Overlay Grad-CAM"
              className="cam-overlay-layer"
              style={{ opacity: opacity / 100 }}
            />
            <figcaption>Grad-CAM Overlay ({opacity}%)</figcaption>
          </figure>
        </div>
      )}

      {mode === 'overlay' && (
        <figure className="cam-frame cam-single">
          <img src={origSrc} alt={altOrig} />
          <img
            src={overlaySrc}
            alt="Overlay berwarna Grad-CAM"
            className="cam-overlay-layer"
            style={{ opacity: opacity / 100 }}
          />
          <figcaption>Overlay · Opasitas {opacity}%</figcaption>
        </figure>
      )}

      {mode === 'split' && (
        <div className="cam-split-wrap">
          <figure className="cam-frame cam-single">
            <img src={origSrc} alt={altOrig} />
            <div
              className="cam-split-clip"
              style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
            >
              <img src={origSrc} alt="" aria-hidden="true" />
              <img
                src={overlaySrc}
                alt="Grad-CAM bagian kiri"
                className="cam-overlay-layer"
                style={{ opacity: opacity / 100 }}
              />
            </div>
            <div className="cam-split-divider" style={{ left: `${splitPos}%` }} aria-hidden="true">
              <span className="cam-split-knob">↔</span>
            </div>
            <figcaption className="cam-split-labels">
              <span>← Grad-CAM</span>
              <span>Asli →</span>
            </figcaption>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPos}
              onChange={(e) => setSplitPos(Number(e.target.value))}
              className="cam-split-range"
              aria-label="Geser posisi tirai perbandingan Grad-CAM"
            />
          </figure>
        </div>
      )}

      <div className="cam-legend-bar">
        <span>Aktivasi rendah</span>
        <i aria-hidden="true" />
        <span>Tinggi</span>
      </div>
      {caption && <p className="cam-caption">{caption}</p>}
    </div>
  )
}
