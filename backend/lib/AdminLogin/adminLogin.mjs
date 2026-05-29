import {config} from './config.mjs'
import mysql from 'mysql2'

var pool = mysql.createPool({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.database
})

const verifyAdminCredentials = async (username, password) => {
  return new Promise((resolve) => {
    let query, params;
    
    if (username) {
      // If username is provided, check both username and password
      query = "SELECT admin_id, username, email, first_name FROM Administrator WHERE username=? AND password_hash=?";
      params = [username, password];
    } else {
      // If username is not provided, check only password (any admin with that password)
      query = "SELECT admin_id, username, email, first_name FROM Administrator WHERE password_hash=?";
      params = [password];
    }
    
    // Note: Passwords are stored in plain text, so we compare directly
    pool.query(query, params, (error, rows) => {
      if (error) {
        console.error('Database error in verifyAdminCredentials:', error);
        resolve(null);
        return;
      }
      if (rows && rows.length > 0) {
        // Credentials match - return admin info (first matching admin)
        resolve(rows[0]);
      } else {
        resolve(null);
      }
    })
  })
}

export const handler = async (event) => {
  let username = event.username;
  let password = event.password;
  
  // Password is required, username is optional
  if (!password) {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Password is required' }) };
  }

  const adminInfo = await verifyAdminCredentials(username, password);
  if (adminInfo) {
    return { 
      statusCode: 200, 
      body: JSON.stringify({ 
        state: 'success', 
        message: 'Successfully logged in as admin!',
        admin: {
          adminId: adminInfo.admin_id,
          username: adminInfo.username,
          email: adminInfo.email,
          firstName: adminInfo.first_name
        }
      }) 
    };
  }
  else {
    return { statusCode: 400, body: JSON.stringify({ state: 'error', message: 'Invalid admin credentials' }) };
  }
};

