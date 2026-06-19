import { useState } from 'react'
import { ethers } from 'ethers'

export default function Admin({ registry }) {
  const [authorizeAddr, setAuthorizeAddr] = useState('')
  const [removeAddr, setRemoveAddr]       = useState('')
  const [loading, setLoading]             = useState({ auth: false, remove: false })
  const [messages, setMessages]           = useState({ auth: '', remove: '' })
  const [errors, setErrors]               = useState({ auth: '', remove: '' })

  function isValidAddress(addr) {
    try { ethers.getAddress(addr); return true } catch { return false }
  }

  async function authorizeIssuer() {
    setErrors(e => ({ ...e, auth: '' }))
    setMessages(m => ({ ...m, auth: '' }))
    if (!isValidAddress(authorizeAddr)) { setErrors(e => ({ ...e, auth: 'Invalid Ethereum address' })); return }
    setLoading(l => ({ ...l, auth: true }))
    try {
      const tx = await registry.authorizeIssuer(ethers.getAddress(authorizeAddr))
      await tx.wait()
      setMessages(m => ({ ...m, auth: `Issuer authorized: ${authorizeAddr}` }))
      setAuthorizeAddr('')
    } catch (e) {
      setErrors(er => ({ ...er, auth: e.shortMessage || e.message }))
    } finally {
      setLoading(l => ({ ...l, auth: false }))
    }
  }

  async function removeIssuer() {
    setErrors(e => ({ ...e, remove: '' }))
    setMessages(m => ({ ...m, remove: '' }))
    if (!isValidAddress(removeAddr)) { setErrors(e => ({ ...e, remove: 'Invalid Ethereum address' })); return }
    setLoading(l => ({ ...l, remove: true }))
    try {
      const tx = await registry.removeIssuer(ethers.getAddress(removeAddr))
      await tx.wait()
      setMessages(m => ({ ...m, remove: `Issuer removed: ${removeAddr}` }))
      setRemoveAddr('')
    } catch (e) {
      setErrors(er => ({ ...er, remove: e.shortMessage || e.message }))
    } finally {
      setLoading(l => ({ ...l, remove: false }))
    }
  }

  return (
    <div>
      <p className="panel-title">Admin</p>
      <p className="panel-desc">Manage the list of authorized certificate issuers. Only the contract owner can perform these actions.</p>

      {/* Authorize */}
      <div style={{ marginBottom: '2rem' }}>
        <div className="field">
          <label>Authorize new issuer</label>
          <input
            className="input mono"
            placeholder="0x address"
            value={authorizeAddr}
            onChange={e => { setAuthorizeAddr(e.target.value); setMessages(m => ({ ...m, auth: '' })); setErrors(er => ({ ...er, auth: '' })) }}
            onKeyDown={e => e.key === 'Enter' && authorizeIssuer()}
          />
        </div>
        {errors.auth   && <div className="alert error"   style={{ borderRadius: 7, marginBottom: '0.75rem' }}>{errors.auth}</div>}
        {messages.auth && <div className="alert success" style={{ marginBottom: '0.75rem' }}>{messages.auth}</div>}
        <button className="btn primary" onClick={authorizeIssuer} disabled={loading.auth || !authorizeAddr.trim()}>
          {loading.auth ? 'Submitting…' : 'Authorize Issuer'}
        </button>
      </div>

      <hr className="divider" />

      {/* Remove */}
      <div>
        <div className="field">
          <label>Remove issuer</label>
          <input
            className="input mono"
            placeholder="0x address"
            value={removeAddr}
            onChange={e => { setRemoveAddr(e.target.value); setMessages(m => ({ ...m, remove: '' })); setErrors(er => ({ ...er, remove: '' })) }}
            onKeyDown={e => e.key === 'Enter' && removeIssuer()}
          />
        </div>
        {errors.remove   && <div className="alert error"   style={{ borderRadius: 7, marginBottom: '0.75rem' }}>{errors.remove}</div>}
        {messages.remove && <div className="alert success" style={{ marginBottom: '0.75rem' }}>{messages.remove}</div>}
        <button className="btn danger" onClick={removeIssuer} disabled={loading.remove || !removeAddr.trim()}>
          {loading.remove ? 'Submitting…' : 'Remove Issuer'}
        </button>
      </div>
    </div>
  )
}
