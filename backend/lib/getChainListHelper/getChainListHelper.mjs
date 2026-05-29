import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getChainList = async () => {
  return new Promise((resolve) => {
    pool.query("SELECT chain_id, chain_name, chain_url, created_by FROM StoreChain ORDER BY chain_name", [], (error, rows) => {
      if (error) {
        console.error('Database error in getChainList:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  const chains = await getChainList();

  return {
    statusCode: 200,
    body: JSON.stringify({
      state: 'success',
      chains: chains
    })
  };
};

