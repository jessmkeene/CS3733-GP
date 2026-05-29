import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getListItems = async (listId) => {
  return new Promise((resolve) => {
    pool.query("SELECT item_name, price, estimated_quantity FROM ShoppingListItem WHERE list_id=?", [listId], (error, rows) => {
      if (error) {
        console.error('Database error in getListItems:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  let listId = event.listId;

  if (!listId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List ID is required' }) };
  }

  listId = parseInt(listId);
  if (isNaN(listId) || listId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List ID must be a valid positive integer' }) };
  }

  const items = await getListItems(listId);

  return {
    statusCode: 200,
    body: JSON.stringify({
      state: 'success',
      listId: listId,
      items: items
    })
  };
};

