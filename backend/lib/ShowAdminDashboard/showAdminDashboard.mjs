import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getTotalShoppers = async () => {
  return new Promise((resolve) => {
    pool.query("SELECT COUNT(*) as count FROM Shopper", (error, rows) => {
      if (error) {
        console.error('Database error in getTotalShoppers:', error);
        resolve(0);
        return;
      }
      resolve(rows && rows.length > 0 ? rows[0].count : 0);
    })
  })
}

const getTotalStores = async () => {
  return new Promise((resolve) => {
    pool.query("SELECT COUNT(*) as count FROM Store", (error, rows) => {
      if (error) {
        console.error('Database error in getTotalStores:', error);
        resolve(0);
        return;
      }
      resolve(rows && rows.length > 0 ? rows[0].count : 0);
    })
  })
}

const getTotalSales = async () => {
  return new Promise((resolve) => {
    pool.query("SELECT COALESCE(SUM(total_amount), 0) as total FROM Receipt", (error, rows) => {
      if (error) {
        console.error('Database error in getTotalSales:', error);
        resolve(0);
        return;
      }
      resolve(rows && rows.length > 0 ? parseFloat(rows[0].total) : 0);
    })
  })
}

const getSalesByStoreChain = async () => {
  return new Promise((resolve) => {
    // Aggregate sales by store chain
    pool.query(`
      SELECT 
        sc.chain_id,
        sc.chain_name,
        COALESCE(SUM(r.total_amount), 0) as total_sales
      FROM StoreChain sc
      LEFT JOIN Store s ON sc.chain_id = s.chain_id
      LEFT JOIN Receipt r ON s.store_id = r.store_id
      GROUP BY sc.chain_id, sc.chain_name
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

const getSalesByStore = async () => {
  return new Promise((resolve) => {
    // Aggregate sales by individual store, including chain information
    pool.query(`
      SELECT 
        s.store_id,
        s.chain_id,
        sc.chain_name,
        s.store_address,
        COALESCE(SUM(r.total_amount), 0) as total_sales
      FROM Store s
      LEFT JOIN StoreChain sc ON s.chain_id = sc.chain_id
      LEFT JOIN Receipt r ON s.store_id = r.store_id
      GROUP BY s.store_id, s.chain_id, sc.chain_name, s.store_address
      ORDER BY s.chain_id, s.store_id
    `, (error, rows) => {
      if (error) {
        console.error('Database error in getSalesByStore:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

export const handler = async (event) => {
  try {
    const totalShoppers = await getTotalShoppers();
    const totalStores = await getTotalStores();
    const totalSales = await getTotalSales();
    const salesByChain = await getSalesByStoreChain();
    const salesByStore = await getSalesByStore();

    const responseBody = {
      state: 'success',
      dashboard: {
        totalShoppers: totalShoppers,
        totalStores: totalStores,
        totalSales: totalSales
      },
      salesByStoreChain: salesByChain,
      salesByStore: salesByStore
    };

    return {
      statusCode: 200,
      body: JSON.stringify(responseBody)
    };
  } catch (error) {
    console.error('Error in showAdminDashboard handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Internal server error' })
    };
  }
};

