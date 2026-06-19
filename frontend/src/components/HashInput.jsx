import { useState, useRef } from 'react'
import { sha256FileToBytes32, isBytes32Hex } from '../utils/hash'

/**
 * Props:
 *  onChange(hash: string | null)
 *  allowRawHash: boolean  — when true, shows a PDF / raw hash toggle
 */
export default function HashInput({ onChange, allowRawHash = false }) {
  const [mode, setMode] = useState('pdf')
  const [hash, setHash] = useState(null)
  const [fileName, setFileName] = useState('')
  const [hashing, setHashing] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [hex, setHex] = useState('')
  const [hexError, setHexError] = useState('')
  const fileRef = useRef(null)

  function emit(h) {
    setHash(h)
    onChange(h)
  }

  function switchMode(m) {
    setMode(m)
    setFileName('')
    setHex('')
    setHexError('')
    setHashing(false)
    emit(null)
  }

  async function processFile(file) {
    if (!file) return
    if (file.type !== 'application/pdf') {
      setFileName('Only PDF files are supported')
      emit(null)
      return
    }
    setFileName(file.name)
    setHashing(true)
    emit(null)
    const h = await sha256FileToBytes32(file)
    setHashing(false)
    emit(h)
  }

  async function onFileInput(e) {
    await processFile(e.target.files[0])
    e.target.value = ''
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    processFile(e.dataTransfer.files[0])
  }

  function onHexChange(value) {
    setHex(value)
    const normalised = value.startsWith('0x') ? value : '0x' + value
    if (!value) { setHexError(''); emit(null); return }
    if (isBytes32Hex(normalised)) {
      setHexError('')
      emit(normalised)
    } else {
      setHexError('Must be 0x followed by exactly 64 hex characters')
      emit(null)
    }
  }

  return (
    <div>
      {allowRawHash && (
        <div className="field">
          <label>Input mode</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className={`btn ${mode === 'pdf' ? 'primary' : 'ghost'}`}
              style={{ fontSize: '0.82rem', padding: '0.4rem 0.8rem' }}
              onClick={() => switchMode('pdf')}
            >Upload PDF</button>
            <button
              className={`btn ${mode === 'hex' ? 'primary' : 'ghost'}`}
              style={{ fontSize: '0.82rem', padding: '0.4rem 0.8rem' }}
              onClick={() => switchMode('hex')}
            >Raw hash (bytes32)</button>
          </div>
        </div>
      )}

      {mode === 'pdf' && (
        <div
          className={`drop-zone${dragging ? ' dragging' : ''}`}
          onClick={() => fileRef.current.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={onFileInput} />
          {hashing ? (
            <span className="muted">Computing SHA-256…</span>
          ) : fileName ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 600 }}>📄 {fileName}</div>
              <div className="hint" style={{ marginTop: '0.25rem' }}>Click to replace</div>
            </div>
          ) : (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>⬆</div>
              <div style={{ fontWeight: 600 }}>Click or drag a PDF here</div>
              <div className="hint">SHA-256 will be computed in your browser</div>
            </div>
          )}
        </div>
      )}

      {mode === 'pdf' && hash && (
        <div className="hash-box">
          <span className="hash-label">SHA-256</span>
          <span className="hash-value">{hash}</span>
          <button
            className="btn ghost"
            style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', flexShrink: 0 }}
            onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(hash) }}
          >Copy</button>
        </div>
      )}

      {mode === 'hex' && (
        <div className="field">
          <label>Certificate hash (bytes32)</label>
          <input
            className="input mono"
            placeholder="0x1234…abcd (64 hex chars)"
            value={hex}
            onChange={e => onHexChange(e.target.value)}
          />
          {hexError && <span className="hint" style={{ color: 'var(--danger)' }}>{hexError}</span>}
        </div>
      )}
    </div>
  )
}
