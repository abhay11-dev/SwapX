const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SwapX DEX Platform", function () {
  let tokenA, tokenB, dex;
  let owner, user1, user2;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("MyToken");
    tokenA = await Token.deploy("Token A", "TKA", ethers.parseEther("1000000"));
    await tokenA.waitForDeployment();

    tokenB = await Token.deploy("Token B", "TKB", ethers.parseEther("1000000"));
    await tokenB.waitForDeployment();

    const DEX = await ethers.getContractFactory("SimpleDEX");
    dex = await DEX.deploy(await tokenA.getAddress(), await tokenB.getAddress());
    await dex.waitForDeployment();

    // distribute tokens to users
    await tokenA.transfer(user1.address, ethers.parseEther("10000"));
    await tokenB.transfer(user1.address, ethers.parseEther("10000"));
    await tokenA.transfer(user2.address, ethers.parseEther("5000"));
    await tokenB.transfer(user2.address, ethers.parseEther("5000"));
  });

  it("deploys tokens and dex", async function () {
    expect(await tokenA.totalSupply()).to.equal(ethers.parseEther("1000000"));
    expect(await tokenB.totalSupply()).to.equal(ethers.parseEther("1000000"));
    expect(await dex.tokenA()).to.equal(await tokenA.getAddress());
    expect(await dex.tokenB()).to.equal(await tokenB.getAddress());
  });

  it("adds initial liquidity", async function () {
    const amountA = ethers.parseEther("1000");
    const amountB = ethers.parseEther("1000");

    await tokenA.connect(user1).approve(await dex.getAddress(), amountA);
    await tokenB.connect(user1).approve(await dex.getAddress(), amountB);

    await expect(dex.connect(user1).addLiquidity(amountA, amountB)).to.emit(dex, "LiquidityAdded");

    expect(await dex.reserveA()).to.equal(amountA);
    expect(await dex.reserveB()).to.equal(amountB);
    expect(await dex.totalLiquidity()).to.be.gt(0);
  });

  it("swaps tokens A -> B", async function () {
    const amountA = ethers.parseEther("1000");
    const amountB = ethers.parseEther("1000");

    await tokenA.connect(user1).approve(await dex.getAddress(), amountA);
    await tokenB.connect(user1).approve(await dex.getAddress(), amountB);
    await dex.connect(user1).addLiquidity(amountA, amountB);

    const swapAmount = ethers.parseEther("100");
    await tokenA.connect(user2).approve(await dex.getAddress(), swapAmount);

    const before = await tokenB.balanceOf(user2.address);
    await expect(dex.connect(user2).swapAforB(swapAmount)).to.emit(dex, 'Swap');
    const after = await tokenB.balanceOf(user2.address);
    expect(after).to.be.gt(before);
  });

  it("removes liquidity", async function () {
    const amountA = ethers.parseEther("1000");
    const amountB = ethers.parseEther("1000");

    await tokenA.connect(user1).approve(await dex.getAddress(), amountA);
    await tokenB.connect(user1).approve(await dex.getAddress(), amountB);
    await dex.connect(user1).addLiquidity(amountA, amountB);

    const userLiquidity = await dex.liquidity(user1.address);
    await expect(dex.connect(user1).removeLiquidity(userLiquidity)).to.emit(dex, "LiquidityRemoved");
  });
});
