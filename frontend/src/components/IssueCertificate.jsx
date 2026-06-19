import { useState } from 'react'
import HashInput from './HashInput'

export default function IssueCertificate({ registry }) {
  const [hash, setHash] = useState(null)
  const [loading, setLoading] = useState(false)
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')

  function onHashChange(h) {
    setHash(h)
    setTxHash('')
    setError('')
  }

  async function issue() {
    setError('')
    setTxHash('')
    setLoading(true)
    try {
      const tx = await registry.addCertificate(hash)
      await tx.wait()
      setTxHash(tx.hash)
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <p className="panel-title">Issue Certificate</p>
      <p className="panel-desc">Upload the PDF — its SHA-256 hash is computed in your browser and registered on-chain.</p>

      <HashInput onChange={onHashChange} />

      {error && <div className="alert error" style={{ borderRadius: 7, marginBottom: '1rem' }}>{error}</div>}

      {txHash && (
        <div className="alert success">
          Certificate issued successfully.
          <p className="tx-info">Tx: {txHash}</p>
        </div>
      )}

      <button className="btn primary" onClick={issue} disabled={loading || !hash}>
        {loading ? 'Submitting…' : 'Issue Certificate'}
      </button>
    </div>
  )
}
