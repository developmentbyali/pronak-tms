const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config({ path: __dirname + '/.env' });

const MYSQL_HOST = process.env.MYSQL_HOST || 'localhost';
const MYSQL_PORT = process.env.MYSQL_PORT || 3306;
const MYSQL_USER = process.env.MYSQL_USER || 'root';
const MYSQL_PASSWORD = process.env.MYSQL_PASSWORD || '';
const MYSQL_DATABASE = process.env.MYSQL_DATABASE || 'pronak_tms';

let pool;
const connect = async () => {
  pool = mysql.createPool({
    host: MYSQL_HOST,
    port: MYSQL_PORT,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  // Test connection
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    console.log('Connected to MySQL:', MYSQL_DATABASE);
  } catch (err) {
    console.error('MySQL connection error:', err);
    process.exit(1);
  }
};

const getPool = () => pool;

module.exports = { connect, getPool };
