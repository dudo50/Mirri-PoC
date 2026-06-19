import { useState } from 'react'
import HashInput from './HashInput'

export default function CheckCertificate({ registry }) {
  const [hash, setHash] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function onHashChange(h) {
    setHash(h)
    setResult(null)
    setError('')
  }

  async function check() {
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const status = await registry.checkCertificate(hash)
      setResult(status)
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setLoading(false)
    }
  }

  const pillClass = result === 'valid' ? 'valid' : result === 'revoked' ? 'revoked' : 'unknown'
  const pillIcon  = result === 'valid' ? '✓' : result === 'revoked' ? '✗' : '?'

  return (
    <div>
      <p className="panel-title">Check Certificate</p>
      <p className="panel-desc">Upload the PDF or provide its hash to verify its on-chain status.</p>

      <HashInput onChange={onHashChange} allowRawHash />

      {error && <div className="alert error" style={{ borderRadius: 7, marginBottom: '1rem' }}>{error}</div>}

      <button className="btn primary" onClick={check} disabled={loading || !hash}>
        {loading ? 'Checking…' : 'Check'}
      </button>

      {result && (
        <div className={`status-pill ${pillClass}`}>
          <span>{pillIcon}</span>
          <span style={{ textTransform: 'capitalize' }}>{result}</span>
        </div>
      )}
    </div>
  )
}
