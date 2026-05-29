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
      } else {
        resolve(null)
      }
    })
  })
}

const storeExists = async (storeId) => {
  return new Promise((resolve) => {
    pool.query("SELECT store_id FROM Store WHERE store_id=?", [storeId], (error, rows) => {
      if (error) {
        console.error('Database error in storeExists:', error)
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

const createReceipt = async (shopperId, storeId, receiptDate, totalAmount) => {
  return new Promise((resolve) => {
    // Database columns: shopper_id, store_id, receipt_date, total_amount (receipt_id is auto-increment)
    pool.query("INSERT INTO Receipt (shopper_id, store_id, receipt_date, total_amount) VALUES (?, ?, ?, ?)", [shopperId, storeId, receiptDate, totalAmount], (error, rows) => {
      if (error) {
        console.error('Database error in createReceipt:', error)
        resolve(null)
        return
      }
      console.log(rows)
      // Return the inserted receipt_id
      if (rows && rows.insertId) {
        resolve(rows.insertId)
      } 
      else {
        resolve(null)
      }
    })
  })
}

const addItemToReceipt = async (receiptId, itemName, itemPrice, itemQuantity) => {
  return new Promise((resolve) => {
    // Database columns: receipt_id, item_name, item_price, item_quantity
    pool.query("INSERT INTO ReceiptItem (receipt_id, item_name, item_price, item_quantity) VALUES (?, ?, ?, ?)", [receiptId, itemName, itemPrice, itemQuantity], (error, rows) => {
      if (error) {
        console.error('Database error in addItemToReceipt:', error)
        resolve(false)
        return
      }
      if (rows && rows.affectedRows == 1) {
        resolve(true)
      } 
      else {
        resolve(false)
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let storeId = event.storeId;
  let receiptDate = event.receiptDate;
  let totalAmount = event.totalAmount;
  let items = event.items || []; // Optional array of items
  
  if (!username || storeId === undefined || !receiptDate) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username, store ID, and receipt date are required' }) }
  }
  
  // Validate store ID
  storeId = parseInt(storeId)
  if (isNaN(storeId) || storeId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store ID must be a valid positive integer' }) }
  }

  // Validate total amount (optional, defaults to 0)
  if (totalAmount === undefined || totalAmount === null) {
    totalAmount = 0;
  } else {
    totalAmount = parseFloat(totalAmount)
    if (isNaN(totalAmount) || totalAmount < 0) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Total amount must be a valid non-negative number' }) }
    }
  }

  // Validate receipt date format (YYYY-MM-DD or YYYY-MM-DD HH:MM:SS)
  if (!/^\d{4}-\d{2}-\d{2}(\s\d{2}:\d{2}:\d{2})?$/.test(receiptDate)) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt date must be in format YYYY-MM-DD or YYYY-MM-DD HH:MM:SS' }) }
  }

  // Validate items array if provided
  if (items && !Array.isArray(items)) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Items must be an array' }) }
  }

  for (const item of items) {
    if (!item.itemName || item.itemPrice === undefined || item.itemQuantity === undefined) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Each item must have itemName, itemPrice, and itemQuantity' }) }
    }
    if (parseFloat(item.itemPrice) < 0 || parseInt(item.itemQuantity) <= 0) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Item price must be non-negative and quantity must be positive' }) }
    }
  }

  // Get shopper_id from username
  const shopperId = await getShopperId(username)
  if (!shopperId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Shopper not found' }) }
  }

  // Check if store exists
  const storeExistsResult = await storeExists(storeId)
  if (!storeExistsResult) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store not found' }) }
  }

  const receiptId = await createReceipt(shopperId, storeId, receiptDate, totalAmount)
  if (!receiptId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to create receipt' }) }
  }

  // Add items to receipt if provided
  const addedItems = []
  for (const item of items) {
    const itemPrice = parseFloat(item.itemPrice)
    const itemQuantity = parseInt(item.itemQuantity)
    const success = await addItemToReceipt(receiptId, item.itemName, itemPrice, itemQuantity)
    if (success) {
      addedItems.push({
        itemName: item.itemName,
        itemPrice: itemPrice,
        itemQuantity: itemQuantity
      })
    }
  }

  return { 
    statusCode: 200, 
    body: JSON.stringify({ 
      state: 'success', 
      message: 'Receipt created successfully!', 
      receiptId: receiptId, 
      username: username, 
      storeId: storeId, 
      receiptDate: receiptDate, 
      totalAmount: totalAmount,
      items: addedItems,
      itemsCount: addedItems.length
    }) 
  }
}

