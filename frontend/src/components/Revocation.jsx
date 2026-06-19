import { useState, useEffect, useCallback } from 'react'
import HashInput from './HashInput'

export default function Revocation({ multisig, account }) {
  const [hash, setHash] = useState(null)
  const [checking, setChecking] = useState(false)
  const [existing, setExisting] = useState(null) // { id, voteCount, executed, voted } | null
  const [required, setRequired] = useState(3)
  const [proposals, setProposals] = useState([])
  const [loading, setLoading] = useState(false)
  const [proposing, setProposing] = useState(false)
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')

  const loadProposals = useCallback(async () => {
    setLoading(true)
    try {
      const [countBig, req] = await Promise.all([
        multisig.proposalCount(),
        multisig.REQUIRED_VOTES(),
      ])
      setRequired(Number(req))
      const count = Number(countBig)
      const items = await Promise.all(
        Array.from({ length: count }, async (_, i) => {
          const [certHash, voteCount, executed] = await multisig.getProposal(i)
          const voted = await multisig.hasVoted(i, account)
          return { id: i, certHash, voteCount: Number(voteCount), executed, voted }
        })
      )
      setProposals(items.reverse())
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setLoading(false)
    }
  }, [multisig, account])

  useEffect(() => { loadProposals() }, [loadProposals])

  async function onHashChange(h) {
    setHash(h)
    setTxHash('')
    setError('')
    setExisting(null)
    if (!h) return
    setChecking(true)
    try {
      const exists = await multisig.proposalExists(h)
      if (exists) {
        const id = Number(await multisig.proposalIdForHash(h))
        const [, voteCount, executed] = await multisig.getProposal(id)
        const voted = await multisig.hasVoted(id, account)
        setExisting({ id, voteCount: Number(voteCount), executed, voted })
      }
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setChecking(false)
    }
  }

  async function propose() {
    setError('')
    setTxHash('')
    setProposing(true)
    try {
      const tx = await multisig.proposeRevocation(hash)
      await tx.wait()
      setTxHash(tx.hash)
      await loadProposals()
      await onHashChange(hash) // refresh existing proposal state
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setProposing(false)
    }
  }

  async function vote(proposalId) {
    setError('')
    try {
      const tx = await multisig.vote(proposalId)
      await tx.wait()
      await loadProposals()
      if (hash) await onHashChange(hash)
    } catch (e) {
      setError(e.shortMessage || e.message)
    }
  }

  // Derive what the propose area should show
  const canPropose = hash && !checking && !existing
  const showExisting = hash && !checking && existing

  return (
    <div>
      <p className="panel-title">Propose Revocation</p>
      <p className="panel-desc">
        Upload the PDF or provide its hash. {required}/5 signers must vote to execute the revocation on-chain.
      </p>

      <HashInput onChange={onHashChange} allowRawHash />

      {checking && <p className="muted" style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>Checking for existing proposal…</p>}

      {error && <div className="alert error" style={{ borderRadius: 7, marginBottom: '1rem' }}>{error}</div>}
      {txHash && <div className="alert success">Submitted. <span className="tx-info">Tx: {txHash}</span></div>}

      {/* Existing proposal for this hash */}
      {showExisting && (
        <div className="existing-proposal">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            {existing.executed
              ? <span className="badge" style={{ background: '#fff5f5', color: 'var(--danger)' }}>Revoked</span>
              : <span className="badge" style={{ background: '#fff3bf', color: 'var(--warning)' }}>Pending</span>}
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Proposal #{existing.id} already exists</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className="vote-count">{existing.voteCount} / {required} votes</span>
            {!existing.executed && !existing.voted && (
              <button className="btn danger" onClick={() => vote(existing.id)}>Vote to revoke</button>
            )}
            {!existing.executed && existing.voted && (
              <span className="muted" style={{ fontSize: '0.85rem' }}>You have already voted</span>
            )}
            {existing.executed && (
              <span className="muted" style={{ fontSize: '0.85rem' }}>Certificate has been revoked</span>
            )}
          </div>
        </div>
      )}

      {/* Propose button — only when no existing proposal */}
      {canPropose && (
        <button className="btn primary" onClick={propose} disabled={proposing}>
          {proposing ? 'Submitting…' : 'Propose Revocation'}
        </button>
      )}

      <hr className="divider" />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <p className="panel-title" style={{ margin: 0 }}>All Proposals</p>
        <button className="btn ghost" style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }} onClick={loadProposals} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {proposals.length === 0 && !loading && (
        <p className="muted" style={{ fontSize: '0.875rem' }}>No proposals yet.</p>
      )}

      <div className="proposals">
        {proposals.map(p => (
          <div key={p.id} className={`proposal-card${p.executed ? ' executed' : ''}`}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>#{p.id}</span>
                {p.executed
                  ? <span className="badge" style={{ background: '#fff5f5', color: 'var(--danger)' }}>Revoked</span>
                  : <span className="badge" style={{ background: '#fff3bf', color: 'var(--warning)' }}>Pending</span>}
              </div>
              <p className="proposal-hash">{p.certHash}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
              <span className="vote-count">{p.voteCount} / {required} votes</span>
              {!p.executed && !p.voted && (
                <button className="btn danger" style={{ fontSize: '0.82rem', padding: '0.4rem 0.8rem' }} onClick={() => vote(p.id)}>
                  Vote
                </button>
              )}
              {!p.executed && p.voted && (
                <span className="muted" style={{ fontSize: '0.82rem' }}>Voted</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
