
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads', 'prescriptions');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `prescription-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    cb(null, allowed.includes(file.mimetype));
  }
});

const notify = async (userId, orderId, title, message) => {
  if (!userId) return;

  await db.execute(
    `INSERT INTO notifications (user_id, order_id, title, message)
     VALUES (?, ?, ?, ?)`,
    [userId, orderId || null, title, message]
  );
};

const emitAdminOrderNotification = (order) => {
  const io = router.io;
  if (io) {
    io.emit('new-order', {
      order_id: order.order_id,
      customer_name: order.customer_name,
      total_amount: order.total_amount,
      order_date: order.order_date
    });
  }
};

const parseItems = (items) => {
  if (typeof items === 'string') items = JSON.parse(items);

  if (!Array.isArray(items) || !items.length) {
    throw new Error('Your order must contain at least one medicine.');
  }

  return items.map(item => {
    const product_id = Number(item.product_id);
    const quantity = Number(item.quantity);

    if (!Number.isInteger(product_id) || product_id <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error('Invalid medicine or quantity.');
    }

    return { product_id, quantity };
  });
};

// PLACE ORDER
router.post('/', authenticate, upload.single('prescription'), async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      customer_name,
      phone,
      delivery_address
    } = req.body;

    if (!customer_name || !phone || !delivery_address) {
      return res.status(400).json({
        message: 'Customer name, phone and delivery address are required.'
      });
    }

    const items = parseItems(req.body.items);

    await connection.beginTransaction();

    let total = 0;
    let requiresPrescription = false;
    const orderItems = [];

    for (const item of items) {
      const [products] = await connection.execute(
        `SELECT product_id, name, price_etb, stock_quantity,
                requires_prescription, dosage_instructions
         FROM products
         WHERE product_id = ? AND is_active = 1
         FOR UPDATE`,
        [item.product_id]
      );

      if (!products.length) throw new Error('A selected medicine is unavailable.');

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}.`);
      }

      total += Number(product.price_etb) * item.quantity;

      if (product.requires_prescription) requiresPrescription = true;

      orderItems.push({
        ...item,
        unit_price: product.price_etb,
        dosage_instructions: product.dosage_instructions
      });
    }

    const prescriptionStatus = requiresPrescription
      ? (req.file ? 'Pending Review' : 'Required')
      : 'Not Required';

    const prescriptionFile = req.file
      ? `/uploads/prescriptions/${req.file.filename}`
      : null;

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id, customer_name, phone, delivery_address,
        total_amount, order_status, prescription_file,
        prescription_status, is_archived
      ) VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?, 0)`,
      [
        req.user.id,
        customer_name,
        phone,
        delivery_address,
        total,
        prescriptionFile,
        prescriptionStatus
      ]
    );

    const orderId = orderResult.insertId;

    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, quantity, unit_price,
          dosage_instructions
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.quantity,
          item.unit_price,
          item.dosage_instructions
        ]
      );

      await connection.execute(
        `UPDATE products
         SET stock_quantity = stock_quantity - ?
         WHERE product_id = ?`,
        [item.quantity, item.product_id]
      );
    }

    await connection.commit();

    await notify(
      req.user.id,
      orderId,
      'Order received',
      `Your order #${orderId} has been received and is pending confirmation.`
    );

    emitAdminOrderNotification({
      order_id: orderId,
      customer_name,
      total_amount: total,
      order_date: new Date()
    });

    res.status(201).json({
      message: 'Order placed successfully.',
      order_id: orderId,
      total_amount: total,
      currency: 'ETB',
      prescription_status: prescriptionStatus
    });

  } catch (error) {
    await connection.rollback();

    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }

    res.status(400).json({ message: error.message || 'Could not place order.' });

  } finally {
    connection.release();
  }
});

// CUSTOMER ORDER HISTORY
router.get('/my-orders', authenticate, async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT *
       FROM orders
       WHERE user_id = ? AND is_archived = 0
       ORDER BY order_date DESC`,
      [req.user.id]
    );

    for (const order of orders) {
      const [items] = await db.execute(
        `SELECT oi.*, p.name, p.image_url
         FROM order_items oi
         JOIN products p ON p.product_id = oi.product_id
         WHERE oi.order_id = ?`,
        [order.order_id]
      );

      order.items = items;
    }

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load orders.' });
  }
});

// ADMIN ORDER HISTORY
router.get('/', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const archived = req.query.archived === 'true' ? 1 : 0;

    const [orders] = await db.execute(
      `SELECT *
       FROM orders
       WHERE is_archived = ?
       ORDER BY order_date DESC`,
      [archived]
    );

    for (const order of orders) {
      const [items] = await db.execute(
        `SELECT oi.*, p.name, p.image_url
         FROM order_items oi
         JOIN products p ON p.product_id = oi.product_id
         WHERE oi.order_id = ?`,
        [order.order_id]
      );

      order.items = items;
    }

    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load orders.' });
  }
});

// EDIT PENDING CUSTOMER ORDER
router.put('/:id/edit', authenticate, async (req, res) => {
  const connection = await db.getConnection();

  try {
    const orderId = Number(req.params.id);
    const items = parseItems(req.body.items);

    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT * FROM orders
       WHERE order_id = ? AND user_id = ?
       FOR UPDATE`,
      [orderId, req.user.id]
    );

    if (!orders.length) throw new Error('Order not found.');

    const order = orders[0];

    if (order.order_status !== 'Pending' || order.is_archived) {
      throw new Error('Only pending orders can be edited.');
    }

    const [oldItems] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    );

    // Restore previous stock.
    for (const item of oldItems) {
      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
    }

    await connection.execute('DELETE FROM order_items WHERE order_id = ?', [orderId]);

    let total = 0;
    let needsPrescription = false;

    for (const item of items) {
      const [products] = await connection.execute(
        `SELECT product_id, name, price_etb, stock_quantity,
                requires_prescription, dosage_instructions
         FROM products
         WHERE product_id = ? AND is_active = 1
         FOR UPDATE`,
        [item.product_id]
      );

      if (!products.length) throw new Error('A selected medicine is unavailable.');

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}.`);
      }

      total += Number(product.price_etb) * item.quantity;
      if (product.requires_prescription) needsPrescription = true;

      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, quantity, unit_price, dosage_instructions
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.quantity,
          product.price_etb,
          product.dosage_instructions
        ]
      );

      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
    }

    const prescriptionStatus = needsPrescription
      ? (order.prescription_file ? order.prescription_status : 'Required')
      : 'Not Required';

    await connection.execute(
      `UPDATE orders
       SET customer_name = ?,
           phone = ?,
           delivery_address = ?,
           total_amount = ?,
           prescription_status = ?
       WHERE order_id = ?`,
      [
        req.body.customer_name || order.customer_name,
        req.body.phone || order.phone,
        req.body.delivery_address || order.delivery_address,
        total,
        prescriptionStatus,
        orderId
      ]
    );

    await connection.commit();

    await notify(
      req.user.id,
      orderId,
      'Order updated',
      `Your pending order #${orderId} has been updated.`
    );

    res.json({ message: 'Order updated successfully.', total_amount: total });

  } catch (error) {
    await connection.rollback();
    res.status(400).json({ message: error.message || 'Could not update order.' });
  } finally {
    connection.release();
  }
});

// REORDER A PREVIOUS ORDER
router.post('/:id/reorder', authenticate, async (req, res) => {
  const connection = await db.getConnection();

  try {
    const oldOrderId = Number(req.params.id);

    await connection.beginTransaction();

    const [oldOrders] = await connection.execute(
      `SELECT * FROM orders
       WHERE order_id = ? AND user_id = ?`,
      [oldOrderId, req.user.id]
    );

    if (!oldOrders.length) throw new Error('Previous order not found.');

    const [oldItems] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [oldOrderId]
    );

    if (!oldItems.length) throw new Error('This order has no items.');

    let total = 0;
    let needsPrescription = false;
    const newItems = [];

    for (const item of oldItems) {
      const [products] = await connection.execute(
        `SELECT product_id, name, price_etb, stock_quantity,
                requires_prescription, dosage_instructions
         FROM products
         WHERE product_id = ? AND is_active = 1
         FOR UPDATE`,
        [item.product_id]
      );

      if (!products.length) {
        throw new Error('A medicine from the previous order is no longer available.');
      }

      const product = products[0];

      if (product.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}.`);
      }

      total += Number(product.price_etb) * item.quantity;
      if (product.requires_prescription) needsPrescription = true;

      newItems.push({
        product_id: product.product_id,
        quantity: item.quantity,
        price: product.price_etb,
        dosage: product.dosage_instructions
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO orders (
        user_id, customer_name, phone, delivery_address,
        total_amount, order_status, prescription_status, is_archived
      ) VALUES (?, ?, ?, ?, ?, 'Pending', ?, 0)`,
      [
        req.user.id,
        oldOrders[0].customer_name,
        oldOrders[0].phone,
        oldOrders[0].delivery_address,
        total,
        needsPrescription ? 'Required' : 'Not Required'
      ]
    );

    const newOrderId = result.insertId;

    for (const item of newItems) {
      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, quantity, unit_price, dosage_instructions
        ) VALUES (?, ?, ?, ?, ?)`,
        [newOrderId, item.product_id, item.quantity, item.price, item.dosage]
      );

      await connection.execute(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?',
        [item.quantity, item.product_id]
      );
    }

    await connection.commit();

    await notify(
      req.user.id,
      newOrderId,
      'Order reordered',
      `Your previous order has been placed again as order #${newOrderId}.`
    );

    emitAdminOrderNotification({
      order_id: newOrderId,
      customer_name: oldOrders[0].customer_name,
      total_amount: total,
      order_date: new Date()
    });

    res.status(201).json({
      message: 'Previous order placed again.',
      order_id: newOrderId,
      total_amount: total
    });

  } catch (error) {
    await connection.rollback();
    res.status(400).json({ message: error.message || 'Could not reorder.' });
  } finally {
    connection.release();
  }
});

// ADMIN ARCHIVE ORDER
router.patch('/:id/archive', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE orders
       SET is_archived = 1,
           archived_at = NOW(),
           archived_by = ?
       WHERE order_id = ? AND is_archived = 0`,
      [req.user.id, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Order not found or already archived.' });
    }

    res.json({ message: 'Order archived successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not archive order.' });
  }
});

// ADMIN RESTORE ORDER
router.patch('/:id/restore', authenticate, allowRoles('admin'), async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE orders
       SET is_archived = 0,
           archived_at = NULL,
           archived_by = NULL
       WHERE order_id = ? AND is_archived = 1`,
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Archived order not found.' });
    }

    res.json({ message: 'Order restored successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not restore order.' });
  }
});

// UPDATE ORDER STATUS
router.put('/:id/status', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Confirmed', 'Processing', 'Delivered', 'Cancelled'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const [orders] = await db.execute(
      'SELECT * FROM orders WHERE order_id = ? AND is_archived = 0',
      [req.params.id]
    );

    if (!orders.length) return res.status(404).json({ message: 'Order not found.' });

    const order = orders[0];

    if (
      ['Confirmed', 'Processing', 'Delivered'].includes(status) &&
      ['Required', 'Pending Review', 'Rejected'].includes(order.prescription_status)
    ) {
      return res.status(400).json({
        message: 'Prescription must be approved before processing this order.'
      });
    }

    await db.execute(
      'UPDATE orders SET order_status = ? WHERE order_id = ?',
      [status, req.params.id]
    );

    await notify(
      order.user_id,
      order.order_id,
      'Order status updated',
      `Your order #${order.order_id} is now ${status}.`
    );

    res.json({ message: 'Order status updated successfully.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not update order status.' });
  }
});

// GET PRESCRIPTION
router.get('/:id/prescription', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const [orders] = await db.execute(
      'SELECT prescription_file FROM orders WHERE order_id = ?',
      [req.params.id]
    );

    if (!orders.length || !orders[0].prescription_file) {
      return res.status(404).json({ message: 'Prescription not found.' });
    }

    const filename = path.basename(orders[0].prescription_file);
    const filePath = path.join(uploadDir, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Prescription file is missing.' });
    }

    res.sendFile(filePath);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load prescription.' });
  }
});

// REVIEW PRESCRIPTION
router.put('/:id/prescription-review', authenticate, allowRoles('admin', 'pharmacist'), async (req, res) => {
  try {
    const { status, notes } = req.body;
    const allowed = ['Approved', 'Rejected'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid prescription review status.' });
    }

    const [orders] = await db.execute(
      'SELECT * FROM orders WHERE order_id = ?',
      [req.params.id]
    );

    if (!orders.length) return res.status(404).json({ message: 'Order not found.' });

    const order = orders[0];

    await db.execute(
      `UPDATE orders
       SET prescription_status = ?,
           prescription_reviewed_by = ?,
           prescription_reviewed_at = NOW(),
           prescription_notes = ?
       WHERE order_id = ?`,
      [status, req.user.id, notes || null, req.params.id]
    );

    await notify(
      order.user_id,
      order.order_id,
      'Prescription reviewed',
      `Your prescription for order #${order.order_id} was ${status.toLowerCase()}.`
    );

    res.json({ message: `Prescription ${status.toLowerCase()} successfully.` });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not review prescription.' });
  }
});

// CUSTOMER NOTIFICATIONS
router.get('/notifications', authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load notifications.' });
  }
});

router.get('/notifications/unread-count', authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
      [req.user.id]
    );

    res.json({ count: rows[0].count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load notification count.' });
  }
});

router.patch('/notifications/:notificationId/read', authenticate, async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE notifications SET is_read = 1
       WHERE notification_id = ? AND user_id = ?`,
      [req.params.notificationId, req.user.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    res.json({ message: 'Notification marked as read.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not update notification.' });
  }
});

router.patch('/notifications/read-all', authenticate, async (req, res) => {
  try {
    await db.execute(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
      [req.user.id]
    );

    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not update notifications.' });
  }
});

module.exports = router;
