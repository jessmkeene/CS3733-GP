import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const deleteItemByName = async (receiptId, itemName) => {
  return new Promise((resolve) => {
    pool.query("DELETE FROM ReceiptItem WHERE receipt_id = ? AND item_name = ?", [receiptId, itemName], (error, rows) => {
      if (error) {
        console.error('Database error in deleteItemByName:', error);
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
  let itemName = event.itemName;
  
  if (!receiptId || !itemName) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt id and item name are required' }) };
  }
  
  // Convert and validate receipt id
  receiptId = parseInt(receiptId);
  if (isNaN(receiptId) || receiptId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt id must be a valid positive integer' }) };
  }

  const result = await deleteItemByName(receiptId, itemName);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Item removed from receipt successfully!', receiptId: receiptId, itemName: itemName }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to remove item from receipt - item not found' }) };
  }
};

