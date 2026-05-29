import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getReceiptItems = async (receiptId) => {
  return new Promise((resolve) => {
    pool.query("SELECT item_name, item_price, item_quantity FROM ReceiptItem WHERE receipt_id=?", [receiptId], (error, rows) => {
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
  let receiptId = event.receiptId;

  if (!receiptId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt ID is required' }) };
  }

  receiptId = parseInt(receiptId);
  if (isNaN(receiptId) || receiptId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Receipt ID must be a valid positive integer' }) };
  }

  const items = await getReceiptItems(receiptId);

  return {
    statusCode: 200,
    body: JSON.stringify({
      state: 'success',
      receiptId: receiptId,
      items: items
    })
  };
};

