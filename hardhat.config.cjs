require("dotenv").config();
require("@nomiclabs/hardhat-ethers");

/************************************************************
 * Hardhat configuration
 ************************************************************/
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337
    }
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || ""
  }
};
