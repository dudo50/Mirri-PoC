import { useState, useEffect, useCallback } from 'react'

export default function Certificates({ registry }) {
  const [certs, setCerts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      // Fetch all CertificateAdded events
      const addedEvents = await registry.queryFilter(
        registry.filters.CertificateAdded(),
        0,
        'latest'
      )

      // Fetch all CertificateRevoked events into a Set for O(1) lookup
      const revokedEvents = await registry.queryFilter(
        registry.filters.CertificateRevoked(),
        0,
        'latest'
      )
      const revokedHashes = new Set(revokedEvents.map(e => e.args.hash))

      const items = addedEvents.map(e => ({
        hash: e.args.hash,
        issuer: e.args.issuer,
        blockNumber: e.blockNumber,
        status: revokedHashes.has(e.args.hash) ? 'revoked' : 'valid',
      })).reverse() // newest first

      setCerts(items)
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setLoading(false)
    }
  }, [registry])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div>
          <p className="panel-title" style={{ margin: 0 }}>Issued Certificates</p>
          <p className="panel-desc" style={{ margin: 0 }}>All certificates registered on-chain — {certs.length} total</p>
        </div>
        <button className="btn ghost" style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }} onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="alert error" style={{ borderRadius: 7, marginBottom: '1rem' }}>{error}</div>}

      {!loading && certs.length === 0 && (
        <p className="muted" style={{ fontSize: '0.875rem' }}>No certificates have been issued yet.</p>
      )}

      {certs.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {certs.map(c => (
            <div key={c.hash} className="cert-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                  <span
                    className="status-dot"
                    style={{ background: c.status === 'valid' ? 'var(--success)' : 'var(--danger)' }}
                  />
                  <span style={{ fontWeight: 700, fontSize: '0.82rem', textTransform: 'capitalize', color: c.status === 'valid' ? 'var(--success)' : 'var(--danger)' }}>
                    {c.status}
                  </span>
                  <span className="muted" style={{ fontSize: '0.78rem' }}>block #{c.blockNumber}</span>
                </div>
                <div className="cert-hash">{c.hash}</div>
                <div className="muted" style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                  Issued by <span style={{ fontFamily: 'monospace' }}>{c.issuer}</span>
                </div>
              </div>
              <button
                className="btn ghost"
                style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', flexShrink: 0, alignSelf: 'flex-start' }}
                onClick={() => navigator.clipboard.writeText(c.hash)}
              >Copy hash</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
