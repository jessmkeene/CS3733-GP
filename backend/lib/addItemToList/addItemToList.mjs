import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const insertItem = async (listId, itemName, itemPrice, itemQuantity) => {
  return new Promise((resolve) => {
    // Database columns: list_id, item_name, price, estimated_quantity
    pool.query("INSERT INTO ShoppingListItem (list_id, item_name, price, estimated_quantity) VALUES (?, ?, ?, ?)", [listId, itemName, itemPrice, itemQuantity], (error, rows) => {
      if (error) {
        console.error('Database error in insertItem:', error);
        resolve(false);
        return;
      }
      console.log(rows);
      if (rows && rows.affectedRows == 1) {
        resolve(true);
      } 
      else {
        resolve(false);
      }
    })
  })
}

export const handler = async (event) => {
  let listId = event.listId;
  let itemName = event.itemName;
  let itemPrice = event.itemPrice;
  let itemQuantity = event.itemQuantity;
  
  if (listId === undefined || !itemName || itemPrice === undefined || itemQuantity === undefined) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List id, item name, price, and quantity are required' }) };
  }
  
  // Convert and validate list id
  listId = parseInt(listId);
  if (isNaN(listId) || listId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List id must be a valid positive integer' }) };
  }

  // Convert and validate price
  itemPrice = parseFloat(itemPrice);
  if (isNaN(itemPrice) || itemPrice <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Item price must be a valid positive number' }) };
  }
  
  // Convert and validate quantity
  itemQuantity = parseInt(itemQuantity);
  if (isNaN(itemQuantity) || itemQuantity <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Item quantity must be a valid positive integer' }) };
  }

  const result = await insertItem(listId, itemName, itemPrice, itemQuantity);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Item added to list successfully!', listId: listId, itemName: itemName, itemPrice: itemPrice, itemQuantity: itemQuantity }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to add item to list' }) };
  }
};
