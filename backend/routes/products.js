const router = require('express').Router();
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const { search = '', category = '' } = req.query;
    let sql = `SELECT product_id, name, generic_name, category, description, price_etb,
                      stock_quantity, image_url, requires_prescription
               FROM products WHERE is_active = 1`;
    const params = [];
    if (search) {
      sql += ' AND (name LIKE ? OR generic_name LIKE ? OR category LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    sql += ' ORDER BY name ASC';
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load medicines.' });
  }
});

router.get('/categories', async (_req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT DISTINCT category FROM products WHERE is_active = 1 ORDER BY category'
    );
    res.json(rows.map(row => row.category));
  } catch {
    res.status(500).json({ message: 'Could not load categories.' });
  }
});

router.post('/', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const { name, generic_name, category, description, price_etb, stock_quantity, image_url, requires_prescription } = req.body;
    if (!name || !category || price_etb == null || stock_quantity == null) {
      return res.status(400).json({ message: 'Name, category, price and stock are required.' });
    }
    const [result] = await db.execute(
      `INSERT INTO products
       (name, generic_name, category, description, price_etb, stock_quantity, image_url, requires_prescription)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, generic_name || null, category, description || null, price_etb, stock_quantity,
       image_url || null, Boolean(requires_prescription)]
    );
    res.status(201).json({ message: 'Medicine added.', product_id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not add medicine.' });
  }
});

router.put('/:id', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const { name, generic_name, category, description, price_etb, stock_quantity, image_url, requires_prescription } = req.body;
    const [result] = await db.execute(
      `UPDATE products SET name=?, generic_name=?, category=?, description=?, price_etb=?,
       stock_quantity=?, image_url=?, requires_prescription=? WHERE product_id=?`,
      [name, generic_name || null, category, description || null, price_etb, stock_quantity,
       image_url || null, Boolean(requires_prescription), req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Medicine not found.' });
    res.json({ message: 'Medicine updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not update medicine.' });
  }
});

router.delete('/:id', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const [result] = await db.execute('UPDATE products SET is_active=0 WHERE product_id=?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Medicine not found.' });
    res.json({ message: 'Medicine removed from the catalog.' });
  } catch {
    res.status(500).json({ message: 'Could not remove medicine.' });
  }
});

module.exports = router;
