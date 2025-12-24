// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SimpleDEX
 * @dev Minimal constant-product AMM for two ERC20 tokens (A & B)
 * - fee: 0.3% (configurable as numerator/denominator)
 * - tracks provider liquidity via mapping and totalLiquidity
 */
contract SimpleDEX is Ownable {
    IERC20 public tokenA;
    IERC20 public tokenB;

    uint256 public reserveA;
    uint256 public reserveB;

    uint256 public totalLiquidity;
    mapping(address => uint256) public liquidity;

    uint256 public constant FEE_NUM = 3; // 0.3% fee numerator
    uint256 public constant FEE_DEN = 1000; // denominator

    event LiquidityAdded(address indexed provider, uint256 amountA, uint256 amountB, uint256 liquidityMinted);
    event LiquidityRemoved(address indexed provider, uint256 amountA, uint256 amountB, uint256 liquidityBurned);
    event Swap(address indexed user, address indexed tokenIn, uint256 amountIn, address indexed tokenOut, uint256 amountOut);

    constructor(address _tokenA, address _tokenB) Ownable(msg.sender) {
        require(_tokenA != address(0) && _tokenB != address(0), "Invalid token addresses");
        tokenA = IERC20(_tokenA);
        tokenB = IERC20(_tokenB);
    }

    function _min(uint256 a, uint256 b) internal pure returns (uint256) {
        return a <= b ? a : b;
    }

    /**
     * @dev Add liquidity in A and B (must match pool ratio unless pool empty)
     */
    function addLiquidity(uint256 amountA, uint256 amountB) external returns (uint256) {
        require(amountA > 0 && amountB > 0, "Amounts must be greater than 0");

        if (totalLiquidity == 0) {
            // First liquidity provider sets initial reserves
            require(tokenA.transferFrom(msg.sender, address(this), amountA), "Transfer A failed");
            require(tokenB.transferFrom(msg.sender, address(this), amountB), "Transfer B failed");

            reserveA = amountA;
            reserveB = amountB;

            // Mint liquidity as geometric mean
            uint256 minted = sqrt(amountA * amountB);
            totalLiquidity = minted;
            liquidity[msg.sender] = minted;

            emit LiquidityAdded(msg.sender, amountA, amountB, minted);
            return minted;
        } else {
            // Maintain ratio: amountA / amountB == reserveA / reserveB
            uint256 requiredB = (amountA * reserveB) / reserveA;
            require(requiredB == amountB, "Amounts must keep ratio");

            require(tokenA.transferFrom(msg.sender, address(this), amountA), "Transfer A failed");
            require(tokenB.transferFrom(msg.sender, address(this), amountB), "Transfer B failed");

            // liquidity to mint proportional to increase
            uint256 minted = (amountA * totalLiquidity) / reserveA;
            liquidity[msg.sender] += minted;
            totalLiquidity += minted;

            reserveA += amountA;
            reserveB += amountB;

            emit LiquidityAdded(msg.sender, amountA, amountB, minted);
            return minted;
        }
    }

    /**
     * @dev Remove liquidity (burn provider's liquidity)
     */
    function removeLiquidity(uint256 liq) external returns (uint256 amountA, uint256 amountB) {
        require(liq > 0, "Liquidity must be > 0");
        require(liquidity[msg.sender] >= liq, "Insufficient liquidity");

        amountA = (reserveA * liq) / totalLiquidity;
        amountB = (reserveB * liq) / totalLiquidity;

        liquidity[msg.sender] -= liq;
        totalLiquidity -= liq;

        reserveA -= amountA;
        reserveB -= amountB;

        require(tokenA.transfer(msg.sender, amountA), "Transfer A failed");
        require(tokenB.transfer(msg.sender, amountB), "Transfer B failed");

        emit LiquidityRemoved(msg.sender, amountA, amountB, liq);
    }

    /**
     * @dev Swap token A for token B
     */
    function swapAforB(uint256 amountAIn) external returns (uint256 amountOut) {
        require(amountAIn > 0, "Amount must be greater than 0");
        require(tokenA.transferFrom(msg.sender, address(this), amountAIn), "Transfer A failed");

        uint256 amountInWithFee = amountAIn * (FEE_DEN - FEE_NUM);
        uint256 numerator = amountInWithFee * reserveB;
        uint256 denominator = (reserveA * FEE_DEN) + amountInWithFee;
        amountOut = numerator / denominator;

        require(amountOut > 0, "Insufficient output amount");
        reserveA += amountAIn;
        reserveB -= amountOut;

        require(tokenB.transfer(msg.sender, amountOut), "Transfer B failed");

        emit Swap(msg.sender, address(tokenA), amountAIn, address(tokenB), amountOut);
    }

    /**
     * @dev Swap token B for token A
     */
    function swapBforA(uint256 amountBIn) external returns (uint256 amountOut) {
        require(amountBIn > 0, "Amount must be greater than 0");
        require(tokenB.transferFrom(msg.sender, address(this), amountBIn), "Transfer B failed");

        uint256 amountInWithFee = amountBIn * (FEE_DEN - FEE_NUM);
        uint256 numerator = amountInWithFee * reserveA;
        uint256 denominator = (reserveB * FEE_DEN) + amountInWithFee;
        amountOut = numerator / denominator;

        require(amountOut > 0, "Insufficient output amount");
        reserveB += amountBIn;
        reserveA -= amountOut;

        require(tokenA.transfer(msg.sender, amountOut), "Transfer A failed");

        emit Swap(msg.sender, address(tokenB), amountBIn, address(tokenA), amountOut);
    }

    /**
     * @dev Returns the amount out for a given input token and amount
     */
    function getAmountOut(address tokenIn, uint256 amountIn) external view returns (uint256 amountOut) {
        require(amountIn > 0, "Amount must be > 0");
        bool isA = tokenIn == address(tokenA);
        require(isA || tokenIn == address(tokenB), "Invalid tokenIn");

        uint256 _reserveIn = isA ? reserveA : reserveB;
        uint256 _reserveOut = isA ? reserveB : reserveA;

        uint256 amountInWithFee = amountIn * (FEE_DEN - FEE_NUM);
        uint256 numerator = amountInWithFee * _reserveOut;
        uint256 denominator = (_reserveIn * FEE_DEN) + amountInWithFee;
        amountOut = numerator / denominator;
    }

    /**
     * @dev Returns current price tokenB per tokenA as scaled by 1e18
     */
    function getPrice() external view returns (uint256) {
        if (reserveA == 0) return 0;
        return (reserveB * 1e18) / reserveA;
    }

    // Simple integer sqrt
    function sqrt(uint256 x) internal pure returns (uint256 y) {
        uint256 z = (x + 1) / 2;
        y = x;
        while (z < y) {
            y = z;
            z = (x / z + z) / 2;
        }
    }
}
