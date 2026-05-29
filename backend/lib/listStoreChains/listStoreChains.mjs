import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const getAllStoreChains = async () => {
  return new Promise((resolve) => {
    pool.query("SELECT chain_id, chain_name, chain_url, created_by FROM StoreChain ORDER BY chain_name", [], (error, rows) => {
      if (error) {
        console.error('Database error in getAllStoreChains:', error)
        resolve(null)
        return
      }
      resolve(rows || [])
    })
  })
}

export const handler = async (event) => {
  const storeChains = await getAllStoreChains()
  
  if (storeChains === null) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to retrieve store chains' }) }
  }
  
  return { 
    statusCode: 200, 
    body: JSON.stringify({ 
      state: 'success', 
      message: 'Store chains retrieved successfully', 
      storeChains: storeChains 
    }) 
  }
}

