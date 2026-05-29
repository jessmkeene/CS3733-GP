import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const passMatches = async (username, password) => {
  return new Promise((resolve) => {
    pool.query("SELECT password_hash FROM Shopper WHERE username=?", [username], (error, rows) => {
      if (error) {
        console.error('Database error in passMatches:', error);
        resolve(false);
        return;
      }
      if (rows && rows.length > 0) {
        // Compare the stored password_hash with the provided password
        // Note: RegisterAccount stores passwords in plain text, so we compare directly
        const storedPassword = rows[0].password_hash;
        if (storedPassword === password) {
          resolve(true);
        } else {
          resolve(false);
        }
      } else {
        resolve(false);
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let password = event.password;
  
  if (!username || !password) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username and password are required' }) }
  }

  const result = await passMatches(username, password);
    if (result) {
      return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Successfully logged in!', username: username }) }
    }
    else {
      return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Invalid credentials' }) }
    }
}
