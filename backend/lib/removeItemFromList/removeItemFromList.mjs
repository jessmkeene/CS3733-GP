import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const deleteItemByName = async (listId, itemName) => {
  return new Promise((resolve) => {
    pool.query("DELETE FROM ShoppingListItem WHERE list_id = ? AND item_name = ?", [listId, itemName], (error, rows) => {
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
  let listId = event.listId;
  let itemName = event.itemName;
  
  if (!listId || !itemName) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List id and item name are required' }) };
  }
  
  // Convert and validate list id
  listId = parseInt(listId);
  if (isNaN(listId) || listId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List id must be a valid positive integer' }) };
  }

  const result = await deleteItemByName(listId, itemName);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Item removed from list successfully!', listId: listId, itemName: itemName }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to remove item from list - item not found' }) };
  }
};

