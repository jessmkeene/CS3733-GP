import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const userExists = async (username) => {
return new Promise((resolve) => {
  pool.query("SELECT * FROM Shopper WHERE username=?", [username], (error, rows) => {
    if (error) {
      console.error('Database error in userExists:', error);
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

const insertUser = async (username, password) => {
  return new Promise((resolve) => {
    pool.query("INSERT INTO Shopper (username, password_hash) VALUES (?, ?)", [username, password], (error, rows) => {
      if (error) {
        console.error('Database error in insertUser:', error);
        resolve(false);
        return;
      }
      console.log(rows);
      if (rows && rows.affectedRows == 1) {
        resolve(true);
      } 
      else {
        resolve(false);
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let password = event.password;
  
  if (!username || !password) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username and password are required' }) };
  }
  
  if (!/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password) || password.length < 8) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Password must have special character and be at least 8 characters' }) };
  }
  const result1 = await userExists(username);
  if (result1) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username already exists' }) };
  }

  const result2 = await insertUser(username, password);
  if (result2) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Account created successfully!' }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to create account' }) };
  }
};
