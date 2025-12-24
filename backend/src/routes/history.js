const express = require('express');
const { 
  getAllHistory, 
  getHistoryByUser, 
  getStatistics 
} = require('../services/listener');

const router = express.Router();

/**
 * GET /api/history
 * Get all transaction history
 */
router.get('/', (req, res) => {
  try {
    const history = getAllHistory();
    res.json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transaction history'
    });
  }
});

/**
 * GET /api/history/stats
 * Get transaction statistics
 */
router.get('/stats', (req, res) => {
  try {
    const stats = getStatistics();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

/**
 * GET /api/history/:address
 * Get transaction history for specific user address
 */
router.get('/:address', (req, res) => {
  try {
    const { address } = req.params;
    
    // Basic address validation
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Ethereum address'
      });
    }
    
    const history = getHistoryByUser(address);
    res.json({
      success: true,
      address: address,
      count: history.length,
      data: history
    });
  } catch (error) {
    console.error('Error fetching user history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user transaction history'
    });
  }
});

module.exports = router;