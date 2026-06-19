import { useState } from 'react'
import { ethers } from 'ethers'
import CheckCertificate from './components/CheckCertificate'
import IssueCertificate from './components/IssueCertificate'
import Revocation from './components/Revocation'
import Admin from './components/Admin'
import Certificates from './components/Certificates'

const RPC_URL = import.meta.env.VITE_RPC_URL || 'http://127.0.0.1:8545'
const REGISTRY_ADDRESS = import.meta.env.VITE_REGISTRY_ADDRESS
const MULTISIG_ADDRESS = import.meta.env.VITE_MULTISIG_ADDRESS

const REGISTRY_ABI = [
  'function addCertificate(bytes32 hash)',
  'function checkCertificate(bytes32 hash) view returns (string)',
  'function authorizedIssuers(address) view returns (bool)',
  'function owner() view returns (address)',
  'function authorizeIssuer(address issuer)',
  'function removeIssuer(address issuer)',
  'event CertificateAdded(bytes32 indexed hash, address indexed issuer)',
  'event CertificateRevoked(bytes32 indexed hash)',
]

const MULTISIG_ABI = [
  'function proposeRevocation(bytes32 certHash) returns (uint256)',
  'function vote(uint256 proposalId)',
  'function getProposal(uint256 proposalId) view returns (bytes32 certHash, uint256 voteCount, bool executed)',
  'function hasVoted(uint256 proposalId, address signer) view returns (bool)',
  'function isSigner(address) view returns (bool)',
  'function proposalCount() view returns (uint256)',
  'function REQUIRED_VOTES() view returns (uint256)',
  'function proposalExists(bytes32 certHash) view returns (bool)',
  'function proposalIdForHash(bytes32 certHash) view returns (uint256)',
]

export default function App() {
  const [privateKey, setPrivateKey] = useState('')
  const [session, setSession] = useState(null) // { address, registry, multisig, roles }
  const [tab, setTab] = useState('check')
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState('')

  async function connect() {
    setError('')
    if (!REGISTRY_ADDRESS || !MULTISIG_ADDRESS) {
      setError('Contract addresses not set — copy .env.example to .env and fill in the addresses after deployment.')
      return
    }
    if (!privateKey.trim()) {
      setError('Enter a private key to connect.')
      return
    }
    setConnecting(true)
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL)

      // Verify the node is reachable before attempting anything else
      await provider.getNetwork().catch(() => {
        throw new Error(`Cannot reach Besu node at ${RPC_URL} — make sure docker compose is running.`)
      })

      const wallet = new ethers.Wallet(privateKey.trim(), provider)
      const address = wallet.address

      const registry = new ethers.Contract(REGISTRY_ADDRESS, REGISTRY_ABI, wallet)
      const multisig = new ethers.Contract(MULTISIG_ADDRESS, MULTISIG_ABI, wallet)

      // Verify contracts are deployed — calling owner() on an empty address returns 0x
      // which ethers v6 surfaces as "execution reverted (no data present)"
      const [ownerRaw, isIssuer, isSigner] = await Promise.all([
        registry.owner().catch(() => null),
        registry.authorizedIssuers(address).catch(() => false),
        multisig.isSigner(address).catch(() => false),
      ])
      if (ownerRaw === null) {
        throw new Error(
          `No contract found at registry address ${REGISTRY_ADDRESS}.\n` +
          `Run "npm run deploy" from the repo root, then copy the printed addresses into frontend/.env.`
        )
      }
      const owner = ownerRaw

      setSession({
        address,
        registry,
        multisig,
        roles: {
          isOwner: owner.toLowerCase() === address.toLowerCase(),
          isIssuer,
          isSigner,
        },
      })
      setTab('check')
    } catch (e) {
      setError(e.shortMessage || e.message)
    } finally {
      setConnecting(false)
    }
  }

  function disconnect() {
    setSession(null)
    setPrivateKey('')
    setTab('check')
  }

  const allTabs = [
    { id: 'check',  label: 'Check Certificate' },
    { id: 'certs',  label: 'All Certificates'  },
    { id: 'issue',  label: 'Issue Certificate', need: 'isIssuer' },
    { id: 'revoke', label: 'Revocation',         need: 'isSigner' },
    { id: 'admin',  label: 'Admin',              need: 'isOwner'  },
  ]
  const visibleTabs = session
    ? allTabs.filter(t => !t.need || session.roles[t.need])
    : [allTabs[0]]

  return (
    <div className="app">
      <header className="header">
        <span className="logo">Mirri · Certificate Registry</span>
        {session ? (
          <div className="wallet-bar">
            {session.roles.isOwner  && <span className="badge owner">Owner</span>}
            {session.roles.isIssuer && <span className="badge issuer">Issuer</span>}
            {session.roles.isSigner && <span className="badge signer">Signer</span>}
            <span className="addr">{session.address.slice(0,6)}…{session.address.slice(-4)}</span>
            <button className="btn ghost" onClick={disconnect}>Disconnect</button>
          </div>
        ) : null}
      </header>

      {error && (
        <div className="alert error">
          {error}
          <button className="close" onClick={() => setError('')}>×</button>
        </div>
      )}

      {!session ? (
        <div className="login-wrap">
          <div className="login-card">
            <h2>Connect to Besu network</h2>
            <p className="muted">Paste a private key — the UI detects your role automatically.</p>
            <input
              className="input"
              type="password"
              placeholder="0x private key"
              value={privateKey}
              onChange={e => setPrivateKey(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && connect()}
              autoComplete="off"
            />
            <p className="hint">RPC: {RPC_URL}</p>
            <button className="btn primary" onClick={connect} disabled={connecting}>
              {connecting ? 'Connecting…' : 'Connect'}
            </button>
          </div>
        </div>
      ) : (
        <main className="main">
          <nav className="tabs">
            {visibleTabs.map(t => (
              <button
                key={t.id}
                className={`tab-btn${tab === t.id ? ' active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <section className="panel">
            {tab === 'check'  && <CheckCertificate registry={session.registry} />}
            {tab === 'certs'  && <Certificates registry={session.registry} />}
            {tab === 'issue'  && <IssueCertificate registry={session.registry} />}
            {tab === 'revoke' && <Revocation multisig={session.multisig} account={session.address} />}
            {tab === 'admin'  && <Admin registry={session.registry} />}
          </section>
        </main>
      )}
    </div>
  )
}
