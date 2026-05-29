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
      } 
      else {
        resolve(null);
      }
    })
  })
}

const chainExists = async (storeName) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM StoreChain WHERE chain_name=?", [storeName], (error, rows) => {
      if (error) {
        console.error('Database error in chainExists:', error);
        resolve(false);
        return;
      }
      if (rows && rows.length > 0) {
        resolve(true);
      } 
      else {
        resolve(false);
      }
    })
  })
}

const insertStoreChain = async (chainName, chainUrl, createdBy) => {
  return new Promise((resolve) => {
    pool.query("INSERT INTO StoreChain (chain_name, chain_url, created_by) VALUES (?, ?, ?)", [chainName, chainUrl, createdBy], (error, rows) => {
      if (error) {
        console.error('Database error in insertStoreChain:', error);
        resolve(null);
        return;
      }
      console.log(rows);
      // Return the inserted chain_id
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
  // Accept both naming conventions: chainName/chainUrl or storeName/storeURL
  let chainName = event.chainName || event.chain_name || event.storeName;
  let chainUrl = event.chainUrl || event.chain_url || event.storeURL;
  let createdBy = event.createdBy; // shopper_id directly
  let username = event.username; // or username to look up shopper_id
  
  if (!chainName || !chainUrl) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain name and URL are required' }) };
  }
  
  // Validate chain name is not empty
  if (chainName.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain name cannot be empty' }) };
  }

  // Validate URL format (basic check)
  try {
    new URL(chainUrl);
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain URL must be a valid URL' }) };
  }

  // Get shopper_id if username is provided instead of createdBy
  if (!createdBy && username) {
    createdBy = await getShopperId(username);
    if (!createdBy) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username not found' }) };
    }
  }

  // Validate that createdBy (shopper_id) is provided
  if (!createdBy) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Created by (shopper_id or username) is required' }) };
  }

  const result1 = await chainExists(chainName);
  if (result1) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store chain already exists' }) };
  }

  const chainId = await insertStoreChain(chainName, chainUrl, createdBy);
  if (chainId) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Store chain created successfully!', chainId: chainId, chainName: chainName, chainUrl: chainUrl }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to create store chain' }) };
  }
};
