import "dotenv/config";

export default {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 }
    }
  },

  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || ""
  }
};
