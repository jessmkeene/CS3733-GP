import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const updateItem = async (receiptId, oldItemName, newItemName, newItemPrice, newItemQuantity) => {
  return new Promise((resolve) => {
    // Update item_name, item_price, and item_quantity where receipt_id and old item_name match
    pool.query("UPDATE ReceiptItem SET item_name = ?, item_price = ?, item_quantity = ? WHERE receipt_id = ? AND item_name = ?", [newItemName, newItemPrice, newItemQuantity, receiptId, oldItemName], (error, rows) => {
      if (error) {
        console.error('Database error in updateItem:', error);
        resolve(false);
        return;
      }
      console.log(rows);
      if (rows && rows.affectedRows > 0) {
        resolve(true);
      } 
      else {
        resolve(false);
      }
    })
  })
}

export const handler = async (event) => {
  let receiptId = event.receiptId;
  let oldItemName = event.oldItemName;
  let newItemName = event.newItemName;
  let newItemPrice = event.newItemPrice;
  let newItemQuantity = event.newItemQuantity;
  
  if (receiptId === undefined || !oldItemName || !newItemName || newItemPrice === undefined || newItemQuantity === undefined) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt id, old item name, new item name, price, and quantity are required' }) };
  }
  
  // Convert and validate receipt id
  receiptId = parseInt(receiptId);
  if (isNaN(receiptId) || receiptId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt id must be a valid positive integer' }) };
  }

  // Convert and validate price
  newItemPrice = parseFloat(newItemPrice);
  if (isNaN(newItemPrice) || newItemPrice <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Item price must be a valid positive number' }) };
  }
  
  // Convert and validate quantity
  newItemQuantity = parseInt(newItemQuantity);
  if (isNaN(newItemQuantity) || newItemQuantity <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Item quantity must be a valid positive integer' }) };
  }

  const result = await updateItem(receiptId, oldItemName, newItemName, newItemPrice, newItemQuantity);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Item updated successfully!', receiptId: receiptId, oldItemName: oldItemName, newItemName: newItemName, newItemPrice: newItemPrice, newItemQuantity: newItemQuantity }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to update item - item not found' }) };
  }
};

