
const router = require('express').Router();
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ==========================================
// MEDICINE IMAGE UPLOAD CONFIGURATION
// ==========================================

const uploadDir = path.join(
  __dirname,
  '..',
  'uploads',
  'medicines'
);

fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },

  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const uniqueName =
      'medicine-' +
      Date.now() +
      '-' +
      Math.round(Math.random() * 1000000) +
      extension;

    cb(null, uniqueName);
  }
});

const imageFilter = (_req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG and WEBP images are allowed.'));
  }
};

const upload = multer({
  storage,
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// ==========================================
// UPLOAD MEDICINE IMAGE
// ==========================================

router.post(
  '/upload-image',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  (req, res) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          message: err.message || 'Image upload failed.'
        });
      }

      if (!req.file) {
        return res.status(400).json({
          message: 'Please select a medicine image.'
        });
      }

      const imageUrl =
        '/uploads/medicines/' + req.file.filename;

      res.status(201).json({
        message: 'Medicine image uploaded successfully.',
        image_url: imageUrl
      });
    });
  }
);

// ==========================================
// GET ALL MEDICINES
// ==========================================

router.get('/', async (req, res) => {
  try {
    const { search = '', category = '' } = req.query;

    let sql = `
      SELECT
        product_id,
        name,
        generic_name,
        category,
        description,
        price_etb,
        stock_quantity,
        image_url,
        requires_prescription,
        expiry_date
      FROM products
      WHERE is_active = 1
    `;

    const params = [];

    if (search) {
      sql += `
        AND (
          name LIKE ?
          OR generic_name LIKE ?
          OR category LIKE ?
        )
      `;

      params.push(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`
      );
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
    res.status(500).json({
      message: 'Could not load medicines.'
    });
  }
});

// ==========================================
// GET MEDICINE CATEGORIES
// ==========================================

router.get('/categories', async (_req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT DISTINCT category
       FROM products
       WHERE is_active = 1
       ORDER BY category`
    );

    res.json(rows.map(row => row.category));

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'Could not load categories.'
    });
  }
});

// ==========================================
// ADD NEW MEDICINE
// ==========================================

router.post(
  '/',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const {
        name,
        generic_name,
        category,
        description,
        price_etb,
        stock_quantity,
        image_url,
        requires_prescription,
        expiry_date
      } = req.body;

      if (
        !name ||
        !category ||
        price_etb == null ||
        stock_quantity == null
      ) {
        return res.status(400).json({
          message: 'Name, category, price and stock are required.'
        });
      }

      const [result] = await db.execute(
        `INSERT INTO products (
          name,
          generic_name,
          category,
          description,
          price_etb,
          stock_quantity,
          image_url,
          requires_prescription,
          expiry_date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          generic_name || null,
          category,
          description || null,
          price_etb,
          stock_quantity,
          image_url || null,
          Boolean(requires_prescription),
          expiry_date || null
        ]
      );

      res.status(201).json({
        message: 'Medicine added successfully.',
        product_id: result.insertId
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: 'Could not add medicine.'
      });
    }
  }
);

// ==========================================
// UPDATE MEDICINE
// ==========================================

router.put(
  '/:id',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const {
        name,
        generic_name,
        category,
        description,
        price_etb,
        stock_quantity,
        image_url,
        requires_prescription,
        expiry_date
      } = req.body;

      const [result] = await db.execute(
        `UPDATE products SET
          name = ?,
          generic_name = ?,
          category = ?,
          description = ?,
          price_etb = ?,
          stock_quantity = ?,
          image_url = ?,
          requires_prescription = ?,
          expiry_date = ?
        WHERE product_id = ?`,
        [
          name,
          generic_name || null,
          category,
          description || null,
          price_etb,
          stock_quantity,
          image_url || null,
          Boolean(requires_prescription),
          expiry_date || null,
          req.params.id
        ]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          message: 'Medicine not found.'
        });
      }

      res.json({
        message: 'Medicine updated successfully.'
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: 'Could not update medicine.'
      });
    }
  }
);

// ==========================================
// REMOVE MEDICINE
// ==========================================

router.delete(
  '/:id',
  authenticate,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const [result] = await db.execute(
        'UPDATE products SET is_active = 0 WHERE product_id = ?',
        [req.params.id]
      );

      if (!result.affectedRows) {
        return res.status(404).json({
          message: 'Medicine not found.'
        });
      }

      res.json({
        message: 'Medicine removed from the catalog.'
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({
        message: 'Could not remove medicine.'
      });
    }
  }
);

module.exports = router;
