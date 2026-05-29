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

const chainExists = async (chainId) => {
  return new Promise((resolve) => {
    pool.query("SELECT chain_id FROM StoreChain WHERE chain_id=?", [chainId], (error, rows) => {
      if (error) {
        console.error('Database error in chainExists:', error);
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

const addStoreToChain = async (chainId, storeAddress, shopperId) => {
  return new Promise((resolve) => {
    // Database columns: chain_id, store_address, store_created_by (store_id is auto-increment)
    // store_created_by is a foreign key to Shopper.shopper_id
    pool.query("INSERT INTO Store (chain_id, store_address, store_created_by) VALUES (?, ?, ?)", [chainId, storeAddress, shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in addStoreToChain:', error);
        resolve(null);
        return;
      }
      console.log(rows);
      // Return the inserted store_id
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
  let chainId = event.chainId;
  let storeAddress = event.storeAddress;
  let storeCreatedBy = event.storeCreatedBy;
  
  if (chainId === undefined || !storeAddress || !storeCreatedBy) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain ID, store address, and store created by are required' }) };
  }
  
  // Validate chain ID
  chainId = parseInt(chainId);
  if (isNaN(chainId) || chainId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain ID must be a valid positive integer' }) };
  }

  // Validate store address is not empty
  if (storeAddress.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store address cannot be empty' }) };
  }

  // Validate store created by is not empty
  if (storeCreatedBy.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store created by cannot be empty' }) };
  }

  // Check if chain exists
  const chainExistsResult = await chainExists(chainId);
  if (!chainExistsResult) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store chain not found' }) };
  }

  // Get shopper_id from username
  const shopperId = await getShopperId(storeCreatedBy);
  if (!shopperId) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Shopper not found' }) };
  }

  const storeId = await addStoreToChain(chainId, storeAddress, shopperId);
  if (storeId) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Store added to chain successfully!', storeId: storeId, chainId: chainId, storeAddress: storeAddress, storeCreatedBy: storeCreatedBy }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to add store to chain' }) };
  }
};

