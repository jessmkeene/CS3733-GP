import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const verifyAdminPassword = async (password) => {
  return new Promise((resolve) => {
    pool.query("SELECT admin_id FROM Administrator WHERE password_hash=?", [password], (error, rows) => {
      if (error) {
        console.error('Database error in verifyAdminPassword:', error);
        resolve(false);
        return;
      }
      resolve(rows && rows.length > 0);
    })
  })
}

const getSalesByStoreChain = async () => {
  return new Promise((resolve) => {
    // Get sales aggregated by store chain
    pool.query(`
      SELECT 
        sc.chain_id,
        sc.chain_name,
        sc.chain_url,
        COALESCE(SUM(r.total_amount), 0) as total_sales
      FROM StoreChain sc
      LEFT JOIN Store s ON sc.chain_id = s.chain_id
      LEFT JOIN Receipt r ON s.store_id = r.store_id
      GROUP BY sc.chain_id, sc.chain_name, sc.chain_url
      ORDER BY sc.chain_id
    `, (error, rows) => {
      if (error) {
        console.error('Database error in getSalesByStoreChain:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const getSalesByStoreInChain = async (chainId) => {
  return new Promise((resolve) => {
    // Get sales for each individual store within a chain
    pool.query(`
      SELECT 
        s.store_id,
        s.store_address,
        COALESCE(SUM(r.total_amount), 0) as total_sales
      FROM Store s
      LEFT JOIN Receipt r ON s.store_id = r.store_id
      WHERE s.chain_id = ?
      GROUP BY s.store_id, s.store_address
      ORDER BY s.store_id
    `, [chainId], (error, rows) => {
      if (error) {
        console.error('Database error in getSalesByStoreInChain:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  // Check admin authentication
  const isAdminAuthenticated = event.isAdmin || event.adminSession;
  const adminPassword = event.adminPassword || event.password;

  if (!isAdminAuthenticated) {
    if (!adminPassword) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Admin authentication required. Please sign in as admin or provide admin password.' })
      };
    }

    const passwordIsValid = await verifyAdminPassword(adminPassword);
    if (!passwordIsValid) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Invalid admin credentials' })
      };
    }
  }

  try {
    // Get all store chains with their total sales
    const chains = await getSalesByStoreChain();
    
    // For each chain, get the breakdown by individual stores
    const chainsWithStoreBreakdown = await Promise.all(
      chains.map(async (chain) => {
        const stores = await getSalesByStoreInChain(chain.chain_id);
        return {
          chainId: chain.chain_id,
          chainName: chain.chain_name,
          chainUrl: chain.chain_url,
          totalSales: parseFloat(chain.total_sales),
          stores: stores.map(store => ({
            storeId: store.store_id,
            storeAddress: store.store_address,
            totalSales: parseFloat(store.total_sales)
          }))
        };
      })
    );

    const responseBody = {
      state: 'success',
      report: {
        storeChains: chainsWithStoreBreakdown,
        summary: {
          totalChains: chainsWithStoreBreakdown.length,
          totalSales: chainsWithStoreBreakdown.reduce((sum, chain) => sum + chain.totalSales, 0)
        }
      }
    };

    return {
      statusCode: 200,
      body: JSON.stringify(responseBody)
    };
  } catch (error) {
    console.error('Error in storeChainSalesReport handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Failed to generate sales report' })
    };
  }
};

