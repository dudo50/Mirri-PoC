const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // --- 1. Deploy CertificateRegistry (multisig address not known yet) ---
  const Registry = await ethers.getContractFactory("CertificateRegistry");
  const registry = await Registry.deploy();
  await registry.waitForDeployment();
  const registryAddress = await registry.getAddress();
  console.log("CertificateRegistry deployed to:", registryAddress);

  // --- 2. Deploy MultisigRevocation pointing at the registry ---
  // Replace these with the actual 5 signer addresses for your environment.
  // The genesis pre-funded address is included as signer[0] for demo purposes.
  const signers = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Hardhat/Besu genesis account
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"
  ];

  const Multisig = await ethers.getContractFactory("MultisigRevocation");
  const multisig = await Multisig.deploy(signers, registryAddress);
  await multisig.waitForDeployment();
  const multisigAddress = await multisig.getAddress();
  console.log("MultisigRevocation deployed to:", multisigAddress);

  // --- 3. Link the multisig into the registry (one-time call) ---
  const tx = await registry.setMultisig(multisigAddress);
  await tx.wait();
  console.log("Multisig linked to registry");

  // --- 4. Authorize deployer as an issuer for demo purposes ---
  const authTx = await registry.authorizeIssuer(deployer.address);
  await authTx.wait();
  console.log("Deployer authorized as issuer:", deployer.address);

  // --- 5. Fund the other 4 signer accounts from the deployer ---
  // signers[0] is the deployer (already funded via genesis alloc), skip it
  const fundAmount = ethers.parseEther("100")
  for (const addr of signers.slice(1)) {
    const tx = await deployer.sendTransaction({ to: addr, value: fundAmount })
    await tx.wait()
    console.log(`Funded ${addr} with 100 ETH`)
  }

  console.log("\n=== Deployment complete ===");
  console.log("CertificateRegistry :", registryAddress);
  console.log("MultisigRevocation  :", multisigAddress);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
