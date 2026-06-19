require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.20",
  networks: {
    // Local Besu QBFT network (docker-compose up in besu-qbft-network/)
    besu: {
      url: "http://127.0.0.1:8545",
      chainId: 1337,
      // Pre-funded account from genesis.json alloc
      accounts: [
        "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
      ]
    }
  }
};
