import fs from 'fs';

async function main() {
  const ethers = globalThis.ethers || (await import('hardhat')).ethers;
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with:", deployer.address);

  const Token = await ethers.getContractFactory("MyToken");
  const tokenA = await Token.deploy("Token A", "TKA", ethers.parseEther("1000000"));
  await tokenA.waitForDeployment();

  const tokenB = await Token.deploy("Token B", "TKB", ethers.parseEther("1000000"));
  await tokenB.waitForDeployment();

  const DEX = await ethers.getContractFactory("SimpleDEX");
  const dex = await DEX.deploy(await tokenA.getAddress(), await tokenB.getAddress());
  await dex.waitForDeployment();

  console.log("Token A deployed to:", await tokenA.getAddress());
  console.log("Token B deployed to:", await tokenB.getAddress());
  console.log("DEX deployed to:", await dex.getAddress());

  // Write frontend env file
  const envContent = `VITE_TOKEN_A_ADDRESS=${await tokenA.getAddress()}\nVITE_TOKEN_B_ADDRESS=${await tokenB.getAddress()}\nVITE_DEX_ADDRESS=${await dex.getAddress()}\nVITE_RPC_URL=http://127.0.0.1:8545\n`;
  fs.writeFileSync('frontend/.env', envContent);
  console.log('Wrote frontend/.env with deployed addresses');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
