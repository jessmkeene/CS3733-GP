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
        console.error('Database error in getShopperId:', error)
        resolve(null)
        return
      }
      if (rows && rows.length > 0) {
        resolve(rows[0].shopper_id)
      } 
      else {
        resolve(null)
      }
    })
  })
}

const getReceiptIds = async (shopperId) => {
  return new Promise((resolve) => {
    pool.query("SELECT receipt_id FROM Receipt WHERE shopper_id=?", [shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in getReceiptIds:', error)
        resolve([])
        return
      }
      if (rows && rows.length > 0) {
        const receiptIds = rows.map(r => r.receipt_id)
        resolve(receiptIds)
      }
      else {
        resolve([])
      }
    })
  })
}

const getRecentPurchases = async (receiptIds, itemName) => {
  return new Promise((resolve) => {
    pool.query("SELECT item_name, item_price, item_quantity, receipt_id FROM ReceiptItem WHERE receipt_id IN (?) AND item_name=?", [receiptIds, itemName], (error, rows) => {
      if (error) {
        console.error('Database error in getRecentPurchases:', error)
        resolve(null)
        return
      }
      if (rows && rows.length > 0) {
        resolve(rows || [])
      }
      else {
        resolve(null)
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let itemName = event.itemName;

  if (!username || !itemName) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'username and itemName are required' }) };
  }

  try {
    // Get shopper_id from username
    const shopperId = await getShopperId(username);
    if (!shopperId) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username not found' }) };
    }

    // Get receipt_id[] from shopperId
    const receiptIds = await getReceiptIds(shopperId);
    if (!receiptIds || receiptIds.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'No receipts found for this user' }) };
    }

    // Get recentPurchases[] matching the item name
    const recentPurchases = await getRecentPurchases(receiptIds, itemName);
    if (!recentPurchases || recentPurchases.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'No recent purchases found for this user' }) };
    }
    
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Recent purchases retrieved successfully', username: username, itemName: itemName, recentPurchases: recentPurchases, count: recentPurchases.length}) };
  } catch (error) {
    console.error('Error in searchRecentPurchases handler:', error);
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Internal server error' }) };
  }
}

