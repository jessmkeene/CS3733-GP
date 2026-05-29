import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const adminExists = async (username) => {
  return new Promise((resolve) => {
    pool.query("SELECT * FROM Administrator WHERE username=?", [username], (error, rows) => {
      if (error) {
        console.error('Database error in adminExists:', error);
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

const insertAdmin = async (username, email, firstName) => {
  return new Promise((resolve) => {
    // password_hash will automatically use the default value from the database
    pool.query("INSERT INTO Administrator (username, email, first_name) VALUES (?, ?, ?)", [username, email, firstName], (error, rows) => {
      if (error) {
        console.error('Database error in insertAdmin:', error);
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
  let email = event.email;
  let firstName = event.firstName || event.first_name;
  
  if (!username || !email) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username and email are required' }) };
  }
  
  // Validate username is not empty
  if (username.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Username cannot be empty' }) };
  }

  // Validate email is not empty
  if (email.trim().length === 0) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Email cannot be empty' }) };
  }

  const result1 = await adminExists(username);
  if (result1) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Admin username already exists' }) };
  }

  const result2 = await insertAdmin(username, email, firstName);
  if (result2) {
    return { statusCode: 200, body: JSON.stringify({ state: 'success', message: 'Admin account created successfully!', username: username, email: email, firstName: firstName }) };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Failed to create admin account' }) };
  }
};

