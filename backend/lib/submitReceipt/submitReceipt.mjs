import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const receiptExists = async (receiptId) => {
  return new Promise((resolve) => {
    pool.query("SELECT receipt_id FROM Receipt WHERE receipt_id=?", [receiptId], (error, rows) => {
      if (error) {
        console.error('Database error in receiptExists:', error)
        resolve(false)
        return
      }
      if (rows && rows.length > 0) {
        resolve(true)
      } else {
        resolve(false)
      }
    })
  })
}

const addItemTotal = async (receiptId) => {
  return new Promise((resolve) => {
    pool.query("SELECT item_price, item_quantity FROM ReceiptItem WHERE receipt_id=?", [receiptId], (error, rows) => {
      if (error) {
        console.error('Database error in addItemTotal:', error)
        resolve(null)
        return
      }
      if (rows && rows.length > 0) {
        // Calculate total: sum of (item_price * item_quantity) for all items
        const total = rows.reduce((sum, row) => {
          const itemTotal = parseFloat(row.item_price) * parseFloat(row.item_quantity)
          return sum + itemTotal
        }, 0)
        console.log('Calculated item total:', total)
        resolve(total)
      } 
      else {
        resolve(null)
      }
    })
  })
}

const checkReceiptTotal = async (receiptId, total) => {
  return new Promise((resolve) => {
    pool.query("SELECT total_amount FROM Receipt WHERE receipt_id=?", [receiptId], (error, rows) => {
      if (error) {
        console.error('Database error in checkReceiptTotal:', error)
        resolve(false)
        return
      }
      if ((rows && rows.length > 0) && (rows[0].total_amount == total)) {
          resolve(true)
      }
      else {
        resolve(false)
      }
    })
  })
}

export const handler = async (event) => {
  let receiptId = event.receiptId;
  
  if (!receiptId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'receipt ID is required' }) }
  }

  // Check if receipt exists
  const receiptExistsResult = await receiptExists(receiptId)
  if (!receiptExistsResult) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt not found' }) }
  }

  // Add items to get total
  const itemTotal = await addItemTotal(receiptId)
  if (!itemTotal) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Invalid item total' }) }
  }

  // Check if total == receipt_total
  const submitReceiptResult = await checkReceiptTotal(receiptId, itemTotal)
  if (submitReceiptResult) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Receipt submitted successfully!', receiptId: receiptId}) }
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to submit receipt' }) }
  }
}

