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

const getShopperLists = async (shopperId) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM ShoppingList WHERE shopper_id=?", [shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in getShopperLists:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const getShopperReceipts = async (shopperId) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM Receipt WHERE shopper_id=?", [shopperId], (error, rows) => {
      if (error) {
        console.error('Database error in getShopperReceipts:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const getShopperInfo = async (username) => {
  return new Promise((resolve) => {
    pool.query("SELECT username, email, first_name FROM Shopper WHERE username=?", [username], (error, rows) => {
      if (error) {
        console.error('Database error in getShopperInfo:', error);
        resolve(null);
        return;
      }
      if (rows && rows.length > 0) {
        resolve(rows[0]);
      } else {
        resolve(null);
      }
    })
  })
}

export const handler = async (event) => {
  const accountUsername = event?.accountUsername;

  if (!accountUsername) {
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Shopper not logged in' })
    };
  }

  try {
    // Get shopper_id from username
    const shopperId = await getShopperId(accountUsername);
    if (!shopperId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Shopper not found' })
      };
    }

    const shopperInfo = await getShopperInfo(accountUsername);
    if (!shopperInfo) {
      return {
        statusCode: 400,
        body: JSON.stringify({ state: 'error', message: 'Shopper not found' })
      };
    }

    const lists = await getShopperLists(shopperId);
    const receipts = await getShopperReceipts(shopperId);

    const responseBody = {
      state: 'success',
      username: accountUsername,
      shopperInfo: shopperInfo,
      lists: lists,
      receipts: receipts,
      summary: {
        totalLists: lists.length,
        totalReceipts: receipts.length
      }
    };

    return {
      statusCode: 200,
      body: JSON.stringify(responseBody)
    };
  } catch (error) {
    console.error('Error in viewShopperDashboard handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Internal server error' })
    };
  }
};

