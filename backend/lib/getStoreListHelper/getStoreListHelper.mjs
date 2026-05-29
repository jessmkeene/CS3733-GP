import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getStoreList = async (chainId) => {
  return new Promise((resolve) => {
    let query;
    let params;
    
    if (chainId) {
      // Get stores for a specific chain
      query = "SELECT store_id, chain_id, store_address, store_created_by FROM Store WHERE chain_id=? ORDER BY store_id";
      params = [chainId];
    } else {
      // Get all stores
      query = "SELECT store_id, chain_id, store_address, store_created_by FROM Store ORDER BY chain_id, store_id";
      params = [];
    }
    
    pool.query(query, params, (error, rows) => {
      if (error) {
        console.error('Database error in getStoreList:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  let chainId = event.chainId;

  // chainId is optional - if provided, filter by chain, otherwise return all stores
  if (chainId !== undefined) {
    chainId = parseInt(chainId);
    if (isNaN(chainId) || chainId <= 0) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Chain ID must be a valid positive integer' }) };
    }
  }

  const stores = await getStoreList(chainId);

  return {
    statusCode: 200,
    body: JSON.stringify({
      state: 'success',
      chainId: chainId || null,
      stores: stores
    })
  };
};

