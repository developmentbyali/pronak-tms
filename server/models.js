const { getPool } = require('./db');

// Loads table CRUD operations
const createLoad = async (data) => {
  const pool = getPool();
  const [result] = await pool.execute(
    'INSERT INTO loads (name, status) VALUES (?, ?)',
    [data.name, data.status || null]
  );
  return { id: result.insertId, ...data };
};

const getLoads = async () => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM loads');
  return rows;
};

const getLoadById = async (id) => {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM loads WHERE id = ?', [id]);
  return rows[0] || null;
};

const updateLoad = async (id, data) => {
  const pool = getPool();
  await pool.execute(
    'UPDATE loads SET name = ?, status = ? WHERE id = ?',
    [data.name, data.status, id]
  );
  return getLoadById(id);
};

const deleteLoad = async (id) => {
  const pool = getPool();
  await pool.execute('DELETE FROM loads WHERE id = ?', [id]);
  return true;
};

module.exports = { createLoad, getLoads, getLoadById, updateLoad, deleteLoad };
