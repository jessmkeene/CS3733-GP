import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const storeExists = async (storeId) => {
  return new Promise((resolve) => {
    pool.query("SELECT store_id FROM Store WHERE store_id=?", [storeId], (error, rows) => {
      if (error) {
        console.error('Database error in storeExists:', error);
        resolve(false);
        return;
      }
      if (rows && rows.length > 0) {
        resolve(true);
      } else {
        resolve(false);
      }
    })
  })
}

const deleteStore = async (storeId) => {
  return new Promise((resolve) => {
    pool.query("DELETE FROM Store WHERE store_id=?", [storeId], (error, rows) => {
      if (error) {
        console.error('Database error in deleteStore:', error);
        resolve(false);
        return;
      }
      if (rows && rows.affectedRows > 0) {
        resolve(true);
      } else {
        resolve(false);
      }
    })
  })
}

export const handler = async (event) => {
  let storeId = event.storeId;
  
  if (storeId === undefined) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store ID is required' }) };
  }
  
  // Validate store ID
  storeId = parseInt(storeId);
  if (isNaN(storeId) || storeId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store ID must be a valid positive integer' }) };
  }

  // Check if store exists
  const storeExistsResult = await storeExists(storeId);
  if (!storeExistsResult) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store not found' }) };
  }

  const result = await deleteStore(storeId);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Store removed successfully!', storeId: storeId }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to remove store' }) };
  }
};

