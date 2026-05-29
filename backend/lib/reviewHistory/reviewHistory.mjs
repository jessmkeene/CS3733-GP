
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
const getShopperReceipts = async (shopperId) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM Receipt WHERE shopper_id=? ORDER BY receipt_date DESC", [shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in getShopperReceipts:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}
const getReceiptItems = async (receiptId) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM ReceiptItem WHERE receipt_id=? ORDER BY item_name", [receiptId], (error, rows) => {
      if (error) {
        console.error('Database error in getReceiptItems:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}
export const handler = async (event) => {
  // Parse body if it's a string (POST requests from API Gateway)
  let body = event.body;
  if (typeof body === 'string' && body.length > 0) {
    try {
      body = JSON.parse(body);
    } catch (e) {
      console.error('Error parsing body:', e);
      body = {};
    }
  } else if (!body) {
    body = {};
  }
  
  // Support both query parameters (GET) and body (POST)
  // Check multiple possible locations for the username
  const accountUsername = event?.accountUsername || 
                          event?.username || 
                          (body && typeof body === 'object' ? (body.accountUsername || body.username) : null) ||
                          event?.queryStringParameters?.accountUsername || 
                          event?.queryStringParameters?.username;
  
  if (!accountUsername) {
    console.error('No username found in event:', JSON.stringify(event));
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Username is required' })
    };
  }
  try {
    // Get shopper_id from username
    const shopperId = await getShopperId(accountUsername);
    if (!shopperId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Shopper not found' })
      };
    }
    // Get all receipts for the shopper
    const receipts = await getShopperReceipts(shopperId);
    // Get items for each receipt
    const receiptsWithItems = await Promise.all(
      receipts.map(async (receipt) => {
        const items = await getReceiptItems(receipt.receipt_id);
        return {
          ...receipt,
          items: items
        };
      })
    );
    const responseBody = {
      state: 'success',
      username: accountUsername,
      receipts: receiptsWithItems,
      summary: {
        totalReceipts: receipts.length,
        totalItems: receiptsWithItems.reduce((sum, receipt) => sum + receipt.items.length, 0)
      }
    };
    return {
      statusCode: 200,
      body: JSON.stringify(responseBody)
    };
  } catch (error) {
    console.error('Error in reviewHistory handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Internal server error' })
    };
  }
};