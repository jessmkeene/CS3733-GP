import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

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

const getStoresInChain = async (chainId) => {
  return new Promise((resolve) => {
    pool.query("SELECT store_id FROM Store WHERE chain_id=?", [chainId], (error, rows) => {
      if (error) {
        console.error('Database error in getStoresInChain:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const deleteStoresInChain = async (chainId) => {
  return new Promise((resolve) => {
    pool.query("DELETE FROM Store WHERE chain_id=?", [chainId], (error, rows) => {
      if (error) {
        console.error('Database error in deleteStoresInChain:', error);
        resolve(false);
        return;
      }
      resolve(true);
    })
  })
}

const deleteStoreChain = async (chainId) => {
  return new Promise((resolve) => {
    pool.query("DELETE FROM StoreChain WHERE chain_id=?", [chainId], (error, rows) => {
      if (error) {
        console.error('Database error in deleteStoreChain:', error);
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
  let chainId = event.chainId;
  
  if (chainId === undefined) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain ID is required' }) };
  }
  
  // Validate chain ID
  chainId = parseInt(chainId);
  if (isNaN(chainId) || chainId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain ID must be a valid positive integer' }) };
  }

  // Check if chain exists
  const chainExistsResult = await chainExists(chainId);
  if (!chainExistsResult) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Store chain not found' }) };
  }

  // First, delete all stores in the chain (to handle foreign key constraints)
  const storesDeleted = await deleteStoresInChain(chainId);
  if (!storesDeleted) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to delete stores in chain' }) };
  }

  // Then delete the chain
  const result = await deleteStoreChain(chainId);
  if (result) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Store chain removed successfully!', chainId: chainId }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to remove store chain' }) };
  }
};

