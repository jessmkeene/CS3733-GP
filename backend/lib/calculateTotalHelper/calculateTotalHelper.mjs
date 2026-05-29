import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const calculateReceiptTotal = async (receiptId) => {
  return new Promise((resolve) => {
    // Calculate total: sum(item_price * item_quantity) for all items in the receipt
    pool.query(
      "SELECT SUM(item_price * item_quantity) as total FROM ReceiptItem WHERE receipt_id = ?",
      [receiptId],
      (error, rows) => {
        if (error) {
          console.error('Database error in calculateReceiptTotal:', error)
          resolve(null)
          return
        }
        if (rows && rows.length > 0 && rows[0].total !== null) {
          resolve(parseFloat(rows[0].total))
        } else {
          resolve(0) // No items found, total is 0
        }
      }
    )
  })
}

const calculateListTotal = async (listId) => {
  return new Promise((resolve) => {
    // Calculate total: sum(price * estimated_quantity) for all items in the list
    pool.query(
      "SELECT SUM(price * estimated_quantity) as total FROM ShoppingListItem WHERE list_id = ?",
      [listId],
      (error, rows) => {
        if (error) {
          console.error('Database error in calculateListTotal:', error)
          resolve(null)
          return
        }
        if (rows && rows.length > 0 && rows[0].total !== null) {
          resolve(parseFloat(rows[0].total))
        } else {
          resolve(0) // No items found, total is 0
        }
      }
    )
  })
}

const getReceiptItems = async (receiptId) => {
  return new Promise((resolve) => {
    pool.query(
      "SELECT item_name, item_price, item_quantity, (item_price * item_quantity) as item_total FROM ReceiptItem WHERE receipt_id = ?",
      [receiptId],
      (error, rows) => {
        if (error) {
          console.error('Database error in getReceiptItems:', error)
          resolve([])
          return
        }
        resolve(rows || [])
      }
    )
  })
}

const getListItems = async (listId) => {
  return new Promise((resolve) => {
    pool.query(
      "SELECT item_name, price, estimated_quantity, (price * estimated_quantity) as item_total FROM ShoppingListItem WHERE list_id = ?",
      [listId],
      (error, rows) => {
        if (error) {
          console.error('Database error in getListItems:', error)
          resolve([])
          return
        }
        resolve(rows || [])
      }
    )
  })
}

export const handler = async (event) => {
  let type = event.type // 'receipt' or 'list'
  let id = event.id // receipt_id or list_id

  if (!type || id === undefined) {
    return { 
      statusCode: 400, 
      body: JSON.stringify({ 
        state: 'error', 
        message: 'Type (receipt or list) and ID are required' 
      }) 
    }
  }

  type = type.toLowerCase()
  id = parseInt(id)

  if (isNaN(id) || id <= 0) {
    return { 
      statusCode: 400, 
      body: JSON.stringify({ 
        state: 'error', 
        message: 'ID must be a valid positive integer' 
      }) 
    }
  }

  if (type !== 'receipt' && type !== 'list') {
    return { 
      statusCode: 400, 
      body: JSON.stringify({ 
        state: 'error', 
        message: 'Type must be either "receipt" or "list"' 
      }) 
    }
  }

  try {
    let total = null
    let items = []

    if (type === 'receipt') {
      total = await calculateReceiptTotal(id)
      items = await getReceiptItems(id)
    } else if (type === 'list') {
      total = await calculateListTotal(id)
      items = await getListItems(id)
    }

    if (total === null) {
      return { 
        statusCode: 400, 
        body: JSON.stringify({ 
          state: 'error', 
          message: 'Failed to calculate total' 
        }) 
      }
    }

    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        state: 'success', 
        type: type,
        id: id,
        total: total,
        itemCount: items.length,
        items: items,
        message: `Total calculated successfully: $${total.toFixed(2)}` 
      }) 
    }
  } catch (error) {
    console.error('Error in calculateTotal handler:', error)
    return { 
      statusCode: 400, 
      body: JSON.stringify({ 
        state: 'error', 
        message: 'Internal server error' 
      }) 
    }
  }
}

