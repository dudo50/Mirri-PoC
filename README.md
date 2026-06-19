# Mirri PoC — Certificate Registry on Hyperledger Besu

A proof-of-concept certificate registry running on a private QBFT Besu network. Certificates are stored as SHA-256 hashes on-chain. Revocation requires a 3-of-5 multisig vote.

---

## Table of Contents

1. [Architecture](#architecture)
2. [Accounts](#accounts)
3. [Prerequisites](#prerequisites)
4. [Start the Besu Network](#start-the-besu-network)
5. [Deploy the Contracts](#deploy-the-contracts)
6. [Configure and Start the UI](#configure-and-start-the-ui)
7. [UI Guide — Every Action](#ui-guide--every-action)
   - [Connecting](#connecting)
   - [Check Certificate](#check-certificate)
   - [All Certificates](#all-certificates)
   - [Issue Certificate](#issue-certificate)
   - [Revocation](#revocation)
   - [Admin](#admin)

---

## Architecture

Two smart contracts work together:

| Contract | Responsibility |
|---|---|
| `CertificateRegistry` | Stores certificate hashes, checks validity, receives revocation calls from the multisig |
| `MultisigRevocation` | 3-of-5 vote to revoke a certificate; calls the registry automatically at threshold |

**Certificate lifecycle:**
```
Authorized issuer  →  Issue Certificate (PDF upload)         →  status: valid
Any signer         →  Propose Revocation (PDF or hash)       →  proposal opened, 1 vote cast
Other signers      →  Vote on proposal                       →  at 3 votes: certificate revoked
Anyone             →  Check Certificate (PDF or hash)        →  "valid" | "revoked" | "not found"
```

---

## Accounts

All accounts are pre-funded with **1000 ETH** in the genesis block.

### Deployer / Owner / Issuer (Account #0)

| | |
|---|---|
| **Address** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` |
| **Private Key** | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Roles** | Contract owner, authorized issuer, multisig signer |

This account deploys the contracts and is the only one that can authorize new issuers via the Admin tab.

### Multisig Signers (Accounts #0 – #4)

These accounts can propose and vote on certificate revocations.

| # | Address | Private Key |
|---|---|---|
| 0 | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 1 | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 2 | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| 3 | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| 4 | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926b` |

> **These are test keys for a private network. Never use them with real funds.**

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js](https://nodejs.org/) >= 18 and npm

---

## Start the Besu Network

```bash
cd besu-qbft-network
docker compose up -d
```

This starts four QBFT validator nodes. Validator 1 exposes the JSON-RPC endpoint at `http://localhost:8545` (chain ID `1337`).

**To reset the chain** (required after any genesis.json change):

```bash
cd besu-qbft-network
rm -rf data
docker compose down && docker compose up -d
```

### Start the Block Explorer

The Epirus explorer lets you browse blocks, transactions, and deployed contracts.

> The Besu network must already be running before starting the explorer.

```bash
cd besu-qbft-network/besu-explorer/docker-compose
docker compose up
```

Open [http://localhost](http://localhost) in your browser.

> `host.docker.internal` resolves to your Mac's host from inside a Docker container. On Linux replace it with your machine's local IP address (e.g. `http://192.168.1.x:8545`).

To stop the explorer:

```bash
cd besu-qbft-network/besu-explorer/docker-compose
docker compose down
```

---

## Deploy the Contracts

Run from the **repo root** (not the `scripts/` directory):

```bash
npm install
npm run deploy
```

The deploy script will:
1. Deploy `CertificateRegistry`
2. Deploy `MultisigRevocation` with the 5 signer addresses
3. Link the multisig address into the registry (`setMultisig`)
4. Authorize the deployer as an issuer
5. Send 100 ETH to each of the four other signer accounts

At the end you will see output like:

```
=== Deployment complete ===
CertificateRegistry : 0x5FbDB2315678afecb367f032d93F642f64180aa3
MultisigRevocation  : 0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

Copy those two addresses — you will need them in the next step.

---

## Configure and Start the UI

```bash
cd frontend
cp .env.example .env
```

Open `frontend/.env` and fill in the two contract addresses from the deploy output:

```
VITE_RPC_URL=http://127.0.0.1:8545
VITE_REGISTRY_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
VITE_MULTISIG_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
```

Then start the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## UI Guide — Every Action

### Connecting

The UI does not use MetaMask. Each user connects by pasting their **private key** directly into the login screen.

1. Open the app at `http://localhost:5173`
2. Paste the private key of the account you want to act as (see [Accounts](#accounts) above)
3. Click **Connect**

The UI automatically detects your roles:
- **Owner** — can access the Admin tab (Account #0 only)
- **Issuer** — can access the Issue Certificate tab (Account #0 by default; others can be added via Admin)
- **Signer** — can access the Revocation tab (all five accounts)

Only the tabs relevant to your role are shown.

---

### Check Certificate

> Available to: **everyone**

Verify whether a certificate is on-chain and whether it has been revoked.

**Using a PDF:**
1. Go to **Check Certificate**
2. The default mode is *Upload PDF* — drag your PDF onto the drop zone or click it to browse
3. The SHA-256 hash is computed in your browser and shown below the drop zone
4. Click **Check**
5. The result displays as **valid**, **revoked**, or **not found**

**Using a raw hash:**
1. Click **Raw hash (bytes32)** to switch mode
2. Paste the `0x`-prefixed 64-character hex hash
3. Click **Check**

---

### All Certificates

> Available to: **everyone**

Shows every certificate that has ever been issued, with its current status.

1. Go to **All Certificates**
2. The list loads automatically — each row shows:
   - Status dot (green = valid, red = revoked)
   - The bytes32 SHA-256 hash
   - The issuer address
   - The block number it was issued in
3. Click **Copy hash** on any row to copy the hash to your clipboard
4. Click **Refresh** to reload from the chain

---

### Issue Certificate

> Available to: **authorized issuers** (Account #0 by default)

Register a new certificate on-chain.

1. Connect as Account #0 (or any address the owner has authorized via Admin)
2. Go to **Issue Certificate**
3. Drag a PDF onto the drop zone or click to browse — the SHA-256 is computed automatically
4. Click **Issue Certificate**
5. Wait for the transaction to confirm (~5 seconds on QBFT)
6. A success message with the transaction hash appears

The certificate is now visible in the **All Certificates** tab with status **valid**.

---

### Revocation

> Available to: **multisig signers** (Accounts #0 – #4)

Revoking a certificate requires 3 of the 5 signers to vote. The process below shows a full 3-signer flow.

#### Step 1 — Propose (Signer #1)

1. Connect as Account #1 (`0x70997970…`)
2. Go to **Revocation**
3. Upload the PDF of the certificate to revoke (or paste its raw hash)
4. The UI checks on-chain whether a proposal already exists for this hash:
   - If **no proposal exists**: click **Propose Revocation** — this opens the proposal and counts as vote 1
   - If **a proposal already exists**: the existing proposal card appears with the current vote count and a **Vote to revoke** button
5. After submitting, you will see the transaction hash and the proposal list updates to show **1 / 3 votes**

#### Step 2 — Vote (Signer #2)

1. Connect as Account #2 (`0x3C44Cd…`)
2. Go to **Revocation**
3. Upload the same PDF (or paste the same hash)
4. The existing proposal card appears — click **Vote to revoke**
5. The proposal now shows **2 / 3 votes**

#### Step 3 — Vote (Signer #3, threshold reached)

1. Connect as Account #3 (`0x90F79b…`)
2. Go to **Revocation**
3. Upload the same PDF or hash
4. Click **Vote to revoke**
5. The third vote triggers automatic execution: the registry marks the certificate as **revoked**
6. The proposal card updates to show **Revoked**

The certificate now returns **revoked** in the Check Certificate tab.

---

### Admin

> Available to: **contract owner** (Account #0 only)

Manage which addresses are allowed to issue certificates.

**Authorize a new issuer:**
1. Connect as Account #0
2. Go to **Admin**
3. Paste the address to authorize in the *Authorize new issuer* field
4. Click **Authorize Issuer**
5. The address can now issue certificates via the Issue Certificate tab

**Remove an issuer:**
1. Paste the address in the *Remove issuer* field
2. Click **Remove Issuer**
3. That address can no longer issue certificates

---

## Contract Reference

### CertificateRegistry

| Function | Access | Description |
|---|---|---|
| `addCertificate(bytes32 hash)` | Authorized issuer | Register a certificate hash |
| `checkCertificate(bytes32 hash)` | Anyone | Returns `"valid"`, `"revoked"`, or `"not found"` |
| `revokeCertificate(bytes32 hash)` | Multisig contract only | Called automatically after 3/5 vote |
| `authorizeIssuer(address)` | Owner | Grant issuing rights |
| `removeIssuer(address)` | Owner | Revoke issuing rights |
| `setMultisig(address)` | Owner (once) | Link the multisig contract |

### MultisigRevocation

| Function | Access | Description |
|---|---|---|
| `proposeRevocation(bytes32 hash)` | Any signer | Open a proposal; proposer's vote counts immediately |
| `vote(uint256 proposalId)` | Any signer | Cast a vote; triggers revocation automatically at 3 votes |
| `getProposal(uint256 proposalId)` | Anyone | Returns `(certHash, voteCount, executed)` |
| `hasVoted(uint256 proposalId, address)` | Anyone | Check whether a signer has voted |
| `proposalExists(bytes32 hash)` | Anyone | Returns true if a proposal exists for this hash |
| `proposalIdForHash(bytes32 hash)` | Anyone | Returns the proposal ID for a given certificate hash |
