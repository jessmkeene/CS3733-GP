import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getListItems = async (listId) => {
  return new Promise((resolve) => {
    pool.query("SELECT item_name, price, estimated_quantity FROM ShoppingListItem WHERE list_id=?", [listId], (error, rows) => {
      if (error) {
        console.error('Database error in getListItems:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const getListInfo = async (listId) => {
  return new Promise((resolve) => {
    pool.query("SELECT list_id, list_name, shopper_id FROM ShoppingList WHERE list_id=?", [listId], (error, rows) => {
      if (error) {
        console.error('Database error in getListInfo:', error);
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

const findItemInReceipts = async (itemName) => {
  return new Promise((resolve) => {
    // Query ReceiptItem table to find stores that have sold this item
    // Join with Receipt to get store_id, then join with Store to get store and chain info
    pool.query(`
      SELECT 
        ri.item_name,
        ri.item_price,
        ri.item_quantity,
        r.store_id,
        s.store_address,
        s.chain_id,
        sc.chain_name,
        sc.chain_url,
        COUNT(*) as purchase_count,
        AVG(ri.item_price) as avg_price
      FROM ReceiptItem ri
      INNER JOIN Receipt r ON ri.receipt_id = r.receipt_id
      INNER JOIN Store s ON r.store_id = s.store_id
      LEFT JOIN StoreChain sc ON s.chain_id = sc.chain_id
      WHERE LOWER(ri.item_name) LIKE LOWER(?)
      GROUP BY r.store_id, ri.item_name, s.store_address, s.chain_id, sc.chain_name, sc.chain_url
      ORDER BY purchase_count DESC, avg_price ASC
    `, [`%${itemName}%`], (error, rows) => {
      if (error) {
        console.error('Database error in findItemInReceipts:', error);
        resolve([]);
        return;
      }
      resolve(rows || []);
    })
  })
}

const computeStoreOptions = async (listItems) => {
  const storeOptions = {};
  
  for (const item of listItems) {
    const itemName = item.item_name;
    const stores = await findItemInReceipts(itemName);
    
    for (const store of stores) {
      const storeId = store.store_id;
      
      if (!storeOptions[storeId]) {
        storeOptions[storeId] = {
          store_id: storeId,
          store_address: store.store_address,
          chain_id: store.chain_id,
          chain_name: store.chain_name,
          chain_url: store.chain_url,
          items: [],
          total_estimated_cost: 0,
          items_found: 0,
          total_items_in_list: listItems.length
        };
      }
      
      // Calculate estimated cost for this item at this store
      const estimatedCost = parseFloat(store.avg_price) * parseInt(item.estimated_quantity);
      
      storeOptions[storeId].items.push({
        item_name: item.item_name,
        list_price: item.price,
        list_quantity: item.estimated_quantity,
        store_avg_price: parseFloat(store.avg_price),
        estimated_cost: estimatedCost,
        purchase_count: store.purchase_count
      });
      
      storeOptions[storeId].total_estimated_cost += estimatedCost;
      storeOptions[storeId].items_found += 1;
    }
  }
  
  // Convert to array and sort by items found (descending) and total cost (ascending)
  return Object.values(storeOptions).sort((a, b) => {
    if (b.items_found !== a.items_found) {
      return b.items_found - a.items_found;
    }
    return a.total_estimated_cost - b.total_estimated_cost;
  });
}

const computeChainOptions = async (listItems) => {
  const chainOptions = {};
  
  for (const item of listItems) {
    const itemName = item.item_name;
    const stores = await findItemInReceipts(itemName);
    
    for (const store of stores) {
      if (!store.chain_id) continue;
      
      const chainId = store.chain_id;
      
      if (!chainOptions[chainId]) {
        chainOptions[chainId] = {
          chain_id: chainId,
          chain_name: store.chain_name,
          chain_url: store.chain_url,
          stores: new Set(),
          items: [],
          total_estimated_cost: 0,
          items_found: 0,
          total_items_in_list: listItems.length
        };
      }
      
      chainOptions[chainId].stores.add(store.store_id);
      
      // Check if we already added this item for this chain
      const existingItem = chainOptions[chainId].items.find(i => i.item_name === item.item_name);
      if (!existingItem) {
        const estimatedCost = parseFloat(store.avg_price) * parseInt(item.estimated_quantity);
        
        chainOptions[chainId].items.push({
          item_name: item.item_name,
          list_price: item.price,
          list_quantity: item.estimated_quantity,
          chain_avg_price: parseFloat(store.avg_price),
          estimated_cost: estimatedCost,
          purchase_count: store.purchase_count
        });
        
        chainOptions[chainId].total_estimated_cost += estimatedCost;
        chainOptions[chainId].items_found += 1;
      }
    }
  }
  
  // Convert Set to array length and convert to array
  const result = Object.values(chainOptions).map(chain => ({
    ...chain,
    store_count: chain.stores.size,
    stores: Array.from(chain.stores)
  }));
  
  // Sort by items found (descending) and total cost (ascending)
  return result.sort((a, b) => {
    if (b.items_found !== a.items_found) {
      return b.items_found - a.items_found;
    }
    return a.total_estimated_cost - b.total_estimated_cost;
  });
}

export const handler = async (event) => {
  let listId = event.listId;
  
  if (listId === undefined) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List ID is required' }) };
  }
  
  // Validate list ID
  listId = parseInt(listId);
  if (isNaN(listId) || listId <= 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'List ID must be a valid positive integer' }) };
  }
  
  try {
    // Get list information
    const listInfo = await getListInfo(listId);
    if (!listInfo) {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Shopping list not found' }) };
    }
    
    // Get all items in the list
    const listItems = await getListItems(listId);
    if (listItems.length === 0) {
      return { 
        statusCode: 200, 
        body: JSON.stringify({ 
          state: 'success', 
          message: 'Shopping list is empty', 
          listId: listId,
          listName: listInfo.list_name,
          options: {
            stores: [],
            chains: []
          }
        }) 
      };
    }
    
    // Compute options for stores and chains
    const storeOptions = await computeStoreOptions(listItems);
    const chainOptions = await computeChainOptions(listItems);
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        state: 'success',
        message: 'Options computed successfully',
        listId: listId,
        listName: listInfo.list_name,
        totalItems: listItems.length,
        options: {
          stores: storeOptions,
          chains: chainOptions,
          summary: {
            total_stores: storeOptions.length,
            total_chains: chainOptions.length,
            best_store: storeOptions.length > 0 ? {
              store_id: storeOptions[0].store_id,
              store_address: storeOptions[0].store_address,
              chain_name: storeOptions[0].chain_name,
              items_found: storeOptions[0].items_found,
              total_estimated_cost: storeOptions[0].total_estimated_cost
            } : null,
            best_chain: chainOptions.length > 0 ? {
              chain_id: chainOptions[0].chain_id,
              chain_name: chainOptions[0].chain_name,
              items_found: chainOptions[0].items_found,
              total_estimated_cost: chainOptions[0].total_estimated_cost,
              store_count: chainOptions[0].store_count
            } : null
          }
        }
      })
    };
  } catch (error) {
    console.error('Error in optionsForShoppingList handler:', error);
    return {
      statusCode: 400,
      body: JSON.stringify({ state: 'error', message: 'Internal server error' })
    };
  }
};

