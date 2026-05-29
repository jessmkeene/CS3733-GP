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
        console.error('Database error in getShopperId:', error);
        resolve(null);
        return;
      }
      if (rows && rows.length > 0) {
        resolve(rows[0].shopper_id);
      } else {
        resolve(null);
      }
    })
  })
}

const createList = async (shopperId, listName) => {
  return new Promise((resolve) => {
    // Database columns: shopper_id, list_name (list_id is auto-increment)
    pool.query("INSERT INTO ShoppingList (shopper_id, list_name) VALUES (?, ?)", [shopperId, listName], (error, rows) => {
      if (error) {
        console.error('Database error in createList:', error);
        resolve(null);
        return;
      }
      console.log(rows);
      // Return the inserted list_id
      if (rows && rows.insertId) {
        resolve(rows.insertId);
      } 
      else {
        resolve(null);
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let listName = event.listName;
  
  if (!username || !listName) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username and list name are required' }) };
  }
  
  // Validate list name is not empty
  if (listName.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List name cannot be empty' }) };
  }

  // Get shopper_id from username
  const shopperId = await getShopperId(username);
  if (!shopperId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Shopper not found' }) };
  }

  const listId = await createList(shopperId, listName);
  if (listId) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'List created successfully!', listId: listId, username: username, listName: listName }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to create list' }) };
  }
};

