import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getShopperId = async (username) => {
  return new Promise((resolve) => {
    pool.query("SELECT shopper_id FROM Shopper WHERE username=?", [username], (error, rows) => {
      if (error) {
        console.error('Database error in getShopperId:', error);
        resolve(null);
        return;
      }
      if (rows && rows.length > 0) {
        resolve(rows[0].shopper_id);
      } else {
        resolve(null);
      }
    })
  })
}

const getPurchaseReport = async (shopperId, period) => {
  return new Promise((resolve) => {
    let dateFilter = '';
    
    // Calculate date range based on period using SQL date functions
    if (period === 'daily') {
      // Today's receipts
      dateFilter = `AND DATE(r.receipt_date) = CURDATE()`;
    } else if (period === 'weekly') {
      // Last 7 days
      dateFilter = `AND r.receipt_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`;
    } else if (period === 'monthly') {
      // Current month
      dateFilter = `AND YEAR(r.receipt_date) = YEAR(CURDATE()) AND MONTH(r.receipt_date) = MONTH(CURDATE())`;
    } else {
      resolve([]);
      return;
    }
    
    // Query to get receipts with items for the specified period
    const query = `
      SELECT 
        r.receipt_id,
        r.shopper_id,
        r.store_id,
        r.receipt_date,
        r.total_amount,
        ri.item_name,
        ri.item_price,
        ri.item_quantity
      FROM Receipt r
      LEFT JOIN ReceiptItem ri ON r.receipt_id = ri.receipt_id
      WHERE r.shopper_id = ? ${dateFilter}
      ORDER BY r.receipt_date DESC, r.receipt_id, ri.item_name
    `;
    
    pool.query(query, [shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in getPurchaseReport:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  const username = event?.username;
  const period = event?.period; // 'daily', 'weekly', or 'monthly'

  if (!username) {
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Username is required' })
    };
  }

  if (!period || !['daily', 'weekly', 'monthly'].includes(period)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Period must be "daily", "weekly", or "monthly"' })
    };
  }

  try {
    // Get shopper_id from username to look through receipts
    const shopperId = await getShopperId(username);
    if (!shopperId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Shopper not found' })
      };
    }

    // Get purchase report data
    const reportData = await getPurchaseReport(shopperId, period);

    // Group items by receipt_id
    const receiptsMap = new Map();
    let totalSpent = 0;
    let totalItems = 0;
    
    reportData.forEach(row => {
      const receiptId = row.receipt_id;
      
      // If receipt doesn't exist in map, add it
      if (!receiptsMap.has(receiptId)) {
        receiptsMap.set(receiptId, {
          receipt_id: row.receipt_id,
          shopper_id: row.shopper_id,
          store_id: row.store_id,
          receipt_date: row.receipt_date,
          total_amount: row.total_amount,
          items: []
        });
        if (row.total_amount) {
          totalSpent += parseFloat(row.total_amount);
        }
      }
      
      // Add item if it exists
      if (row.item_name) {
        receiptsMap.get(receiptId).items.push({
          item_name: row.item_name,
          item_price: row.item_price,
          item_quantity: row.item_quantity
        });
        totalItems += parseInt(row.item_quantity) || 0;
      }
    });

    // Convert map to array
    const receipts = Array.from(receiptsMap.values());

    const responseBody = {
      state: 'success',
      username: username,
      period: period,
      receipts: receipts,
      summary: {
        totalReceipts: receipts.length,
        totalSpent: totalSpent,
        totalItems: totalItems
      }
    };

    return {
      statusCode: 200,
      body: JSON.stringify(responseBody)
    };
  } catch (error) {
    console.error('Error in reviewActivity handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Internal server error' })
    };
  }
};

