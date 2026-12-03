
const router = require('express').Router();
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ==========================================
// PRESCRIPTION UPLOAD CONFIGURATION
// ==========================================

const prescriptionDir = path.join(
  __dirname,
  '..',
  'uploads',
  'prescriptions'
);

fs.mkdirSync(prescriptionDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, prescriptionDir);
  },

  filename: (_req, file, cb) => {
    const extensions = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    };

    const extension = extensions[file.mimetype];

    cb(
      null,
      `prescription-${Date.now()}-${Math.round(Math.random() * 1000000)}${extension}`
    );
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new Error('Only JPG, PNG and WEBP prescription images are allowed.')
      );
    }

    cb(null, true);
  }
});

function handlePrescriptionUpload(req, res, next) {
  upload.single('prescription')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        message: err.message || 'Prescription upload failed.'
      });
    }

    next();
  });
}

function deleteUploadedFile(file) {
  if (file) {
    fs.unlink(file.path, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error('Could not remove uploaded file:', err);
      }
    });
  }
}

// ==========================================
// CUSTOMER NOTIFICATION HELPER
// ==========================================

async function createNotification(userId, orderId, title, message) {
  try {
    await db.execute(
      `INSERT INTO notifications
       (user_id, order_id, title, message)
       VALUES (?, ?, ?, ?)`,
      [userId, orderId, title, message]
    );
  } catch (err) {
    console.error('Notification creation error:', err);
  }
}

// ==========================================
// CUSTOMER: PLACE AN ORDER
// ==========================================

router.post(
  '/',
  authenticate,
  handlePrescriptionUpload,
  async (req, res) => {
    let connection;

    try {
      const customerName = (
        req.body.customer_name ||
        req.body.customerName ||
        req.body.full_name ||
        req.body.name ||
        ''
      ).trim();

      const phone = (
        req.body.phone ||
        req.body.phone_number ||
        ''
      ).trim();

      const deliveryAddress = (
        req.body.delivery_address ||
        req.body.deliveryAddress ||
        req.body.address ||
        ''
      ).trim();

      let items = req.body.items || req.body.cart;

      if (typeof items === 'string') {
        try {
          items = JSON.parse(items);
        } catch {
          deleteUploadedFile(req.file);

          return res.status(400).json({
            message: 'Invalid order items format.'
          });
        }
      }

      const userId = req.user && req.user.id;

      if (!userId) {
        deleteUploadedFile(req.file);

        return res.status(401).json({
          message: 'Please log in before placing an order.'
        });
      }

      if (
        !customerName ||
        !phone ||
        !deliveryAddress ||
        !Array.isArray(items) ||
        items.length === 0
      ) {
        console.log('ORDER BODY:', req.body);
        console.log('PARSED ITEMS:', items);

        deleteUploadedFile(req.file);

        return res.status(400).json({
          message: 'Please provide customer details and medicines.',
          received: {
            customerName: Boolean(customerName),
            phone: Boolean(phone),
            deliveryAddress: Boolean(deliveryAddress),
            itemsReceived: Array.isArray(items),
            itemCount: Array.isArray(items) ? items.length : 0
          }
        });
      }

      connection = await db.getConnection();
      await connection.beginTransaction();

      let totalAmount = 0;
      let requiresPrescription = false;

      const orderItems = [];

      // VALIDATE MEDICINES AND CHECK STOCK

      for (const item of items) {
        const productId = Number(
          item.product_id || item.productId || item.id
        );

        const quantity = Number(item.quantity);

        if (
          !Number.isInteger(productId) ||
          !Number.isInteger(quantity) ||
          productId <= 0 ||
          quantity <= 0
        ) {
          throw new Error('Invalid medicine or quantity.');
        }

        const [products] = await connection.execute(
          `SELECT
             product_id,
             price_etb,
             stock_quantity,
             requires_prescription
           FROM products
           WHERE product_id = ? AND is_active = 1
           FOR UPDATE`,
          [productId]
        );

        if (products.length === 0) {
          throw new Error(`Medicine ID ${productId} was not found.`);
        }

        const product = products[0];

        if (Number(product.stock_quantity) < quantity) {
          throw new Error(
            `Not enough stock for medicine ID ${productId}.`
          );
        }

        if (Number(product.requires_prescription) === 1) {
          requiresPrescription = true;
        }

        const price = Number(product.price_etb);

        totalAmount += price * quantity;

        orderItems.push({
          product_id: productId,
          quantity,
          price
        });
      }

      // CHECK PRESCRIPTION REQUIREMENT

      if (requiresPrescription && !req.file) {
        throw new Error(
          'This order contains prescription-required medicine. Please upload your prescription.'
        );
      }

      const prescriptionFile = req.file
        ? `/uploads/prescriptions/${req.file.filename}`
        : null;

      const prescriptionStatus = requiresPrescription
        ? 'Pending'
        : 'Not Required';

      // CREATE ORDER

      const [orderResult] = await connection.execute(
        `INSERT INTO orders (
           user_id,
           customer_name,
           phone,
           delivery_address,
           total_amount,
           prescription_file,
           prescription_status
         )
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          customerName,
          phone,
          deliveryAddress,
          totalAmount,
          prescriptionFile,
          prescriptionStatus
        ]
      );

      const orderId = orderResult.insertId;

      // SAVE ORDER ITEMS AND REDUCE STOCK

      for (const item of orderItems) {
        await connection.execute(
          `INSERT INTO order_items (
             order_id,
             product_id,
             quantity,
             unit_price
           )
           VALUES (?, ?, ?, ?)`,
          [
            orderId,
            item.product_id,
            item.quantity,
            item.price
          ]
        );

        await connection.execute(
          `UPDATE products
           SET stock_quantity = stock_quantity - ?
           WHERE product_id = ?`,
          [item.quantity, item.product_id]
        );
      }

      // COMMIT TRANSACTION

      await connection.commit();

      // NOTIFY CUSTOMER

      await createNotification(
        userId,
        orderId,
        'Order placed successfully',
        `Your order #${orderId} has been received. Current status: Pending.`
      );

      return res.status(201).json({
        message: 'Order placed successfully!',
        order_id: orderId,
        total_amount: totalAmount,
        currency: 'ETB',
        prescription_status: prescriptionStatus
      });

    } catch (err) {
      if (connection) {
        await connection.rollback();
      }

      deleteUploadedFile(req.file);

      console.error('Place order error:', err);

      return res.status(400).json({
        message: err.message || 'Could not place order.'
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// ==========================================
// CUSTOMER: VIEW OWN ORDER HISTORY
// ==========================================

router.get(
  '/my-orders',
  authenticate,
  async (req, res) => {
    try {
      const userId = req.user.id;

      const [orders] = await db.execute(
        `SELECT
           order_id,
           customer_name,
           phone,
           delivery_address,
           total_amount,
           order_status,
           order_date,
           prescription_status,
           prescription_notes
         FROM orders
         WHERE user_id = ?
         ORDER BY order_date DESC`,
        [userId]
      );

      for (const order of orders) {
        const [items] = await db.execute(
          `SELECT
             oi.product_id,
             p.name,
             oi.quantity,
             oi.unit_price
           FROM order_items oi
           JOIN products p
             ON oi.product_id = p.product_id
           WHERE oi.order_id = ?`,
          [order.order_id]
        );

        order.items = items;
      }

      return res.json(orders);

    } catch (err) {
      console.error('Customer order history error:', err);

      return res.status(500).json({
        message: 'Could not load your order history.'
      });
    }
  }
);

// ==========================================
// ADMIN / PHARMACIST: VIEW ALL ORDERS
// ==========================================

router.get(
  '/',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const [orders] = await db.execute(
        `SELECT *
         FROM orders
         ORDER BY order_date DESC`
      );

      for (const order of orders) {
        const [items] = await db.execute(
          `SELECT
             oi.product_id,
             p.name,
             oi.quantity,
             oi.unit_price
           FROM order_items oi
           JOIN products p
             ON oi.product_id = p.product_id
           WHERE oi.order_id = ?`,
          [order.order_id]
        );

        order.items = items;
      }

      return res.json(orders);

    } catch (err) {
      console.error('Load orders error:', err);

      return res.status(500).json({
        message: 'Could not load customer orders.'
      });
    }
  }
);

// ==========================================
// ADMIN / PHARMACIST: UPDATE ORDER STATUS
// ==========================================

router.put(
  '/:id/status',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const orderId = Number(req.params.id);
      const status = req.body.order_status || req.body.status;

      const allowedStatuses = [
        'Pending',
        'Confirmed',
        'Processing',
        'Delivered',
        'Cancelled'
      ];

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          message: 'Invalid order ID.'
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid order status.'
        });
      }

      const [orders] = await db.execute(
        `SELECT user_id, prescription_status
         FROM orders
         WHERE order_id = ?`,
        [orderId]
      );

      if (orders.length === 0) {
        return res.status(404).json({
          message: 'Order not found.'
        });
      }

      const prescriptionStatus = orders[0].prescription_status;

      if (
        ['Confirmed', 'Processing', 'Delivered'].includes(status) &&
        !['Approved', 'Not Required'].includes(prescriptionStatus)
      ) {
        return res.status(400).json({
          message: 'This order cannot be processed until its prescription is approved.'
        });
      }

      await db.execute(
        `UPDATE orders
         SET order_status = ?
         WHERE order_id = ?`,
        [status, orderId]
      );

      await createNotification(
        orders[0].user_id,
        orderId,
        'Order status updated',
        `Your order #${orderId} status is now ${status}.`
      );

      return res.json({
        message: 'Order status updated successfully.',
        order_id: orderId,
        order_status: status
      });

    } catch (err) {
      console.error('Update order status error:', err);

      return res.status(500).json({
        message: 'Could not update order status.'
      });
    }
  }
);


// ==========================================
// ADMIN / PHARMACIST: VIEW PRESCRIPTION
// ==========================================

router.get(
  '/:id/prescription',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const orderId = Number(req.params.id);

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          message: 'Invalid order ID.'
        });
      }

      const [orders] = await db.execute(
        `SELECT prescription_file
         FROM orders
         WHERE order_id = ?`,
        [orderId]
      );

      if (
        orders.length === 0 ||
        !orders[0].prescription_file
      ) {
        return res.status(404).json({
          message: 'Prescription not found.'
        });
      }

      const filename = path.basename(
        orders[0].prescription_file.replace(/\\/g, '/')
      );

      const filePath = path.join(
        prescriptionDir,
        filename
      );

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: 'Prescription image file does not exist.'
        });
      }

      return res.sendFile(filePath);

    } catch (err) {
      console.error('View prescription error:', err);

      return res.status(500).json({
        message: 'Could not open prescription.'
      });
    }
  }
);


// ==========================================
// ADMIN / PHARMACIST: REVIEW PRESCRIPTION
// ==========================================

router.put(
  '/:id/prescription-review',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const orderId = Number(req.params.id);

      const {
        prescription_status,
        prescription_notes
      } = req.body;

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
          message: 'Invalid order ID.'
        });
      }

      if (!['Approved', 'Rejected'].includes(prescription_status)) {
        return res.status(400).json({
          message: 'Choose Approved or Rejected.'
        });
      }

      const [orders] = await db.execute(
        `SELECT user_id, prescription_status, prescription_file
         FROM orders
         WHERE order_id = ?`,
        [orderId]
      );

      if (orders.length === 0) {
        return res.status(404).json({
          message: 'Order not found.'
        });
      }

      if (
        !orders[0].prescription_file ||
        orders[0].prescription_status === 'Not Required'
      ) {
        return res.status(400).json({
          message: 'This order has no prescription to review.'
        });
      }

      await db.execute(
        `UPDATE orders
         SET prescription_status = ?,
             prescription_reviewed_by = ?,
             prescription_reviewed_at = CURRENT_TIMESTAMP,
             prescription_notes = ?
         WHERE order_id = ?`,
        [
          prescription_status,
          req.user.id,
          prescription_notes || null,
          orderId
        ]
      );

      const prescriptionTitle =
        prescription_status === 'Approved'
          ? 'Prescription approved'
          : 'Prescription rejected';

      const prescriptionMessage =
        prescription_status === 'Approved'
          ? `Your prescription for order #${orderId} has been approved.`
          : `Your prescription for order #${orderId} was rejected. Notes: ${prescription_notes || 'Please contact the pharmacy.'}`;

      await createNotification(
        orders[0].user_id,
        orderId,
        prescriptionTitle,
        prescriptionMessage
      );

      return res.json({
        message: `Prescription ${prescription_status.toLowerCase()} successfully.`,
        order_id: orderId,
        prescription_status
      });

    } catch (err) {
      console.error('Prescription review error:', err);

      return res.status(500).json({
        message: 'Could not review prescription.'
      });
    }
  }
);

// ==========================================
// CUSTOMER: VIEW NOTIFICATIONS
// ==========================================

router.get('/notifications', authenticate, async (req, res) => {
  try {
    const [notifications] = await db.execute(
      `SELECT
         notification_id,
         order_id,
         title,
         message,
         is_read,
         created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    return res.json(notifications);

  } catch (err) {
    console.error('Load notifications error:', err);

    return res.status(500).json({
      message: 'Could not load notifications.'
    });
  }
});

// ==========================================
// CUSTOMER: UNREAD NOTIFICATION COUNT
// ==========================================

router.get(
  '/notifications/unread-count',
  authenticate,
  async (req, res) => {
    try {
      const [rows] = await db.execute(
        `SELECT COUNT(*) AS unread_count
         FROM notifications
         WHERE user_id = ? AND is_read = FALSE`,
        [req.user.id]
      );

      return res.json({
        unread_count: Number(rows[0].unread_count || 0)
      });

    } catch (err) {
      console.error('Unread notification count error:', err);

      return res.status(500).json({
        message: 'Could not load unread notification count.'
      });
    }
  }
);

// ==========================================
// CUSTOMER: MARK ONE NOTIFICATION AS READ
// ==========================================

router.patch(
  '/notifications/:notificationId/read',
  authenticate,
  async (req, res) => {
    try {
      const notificationId = Number(req.params.notificationId);

      if (!Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({
          message: 'Invalid notification ID.'
        });
      }

      const [result] = await db.execute(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE notification_id = ? AND user_id = ?`,
        [notificationId, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: 'Notification not found.'
        });
      }

      return res.json({
        message: 'Notification marked as read.'
      });

    } catch (err) {
      console.error('Mark notification read error:', err);

      return res.status(500).json({
        message: 'Could not update notification.'
      });
    }
  }
);

// ==========================================
// CUSTOMER: MARK ALL NOTIFICATIONS AS READ
// ==========================================

router.patch(
  '/notifications/read-all',
  authenticate,
  async (req, res) => {
    try {
      await db.execute(
        `UPDATE notifications
         SET is_read = TRUE
         WHERE user_id = ? AND is_read = FALSE`,
        [req.user.id]
      );

      return res.json({
        message: 'All notifications marked as read.'
      });

    } catch (err) {
      console.error('Mark all notifications read error:', err);

      return res.status(500).json({
        message: 'Could not update notifications.'
      });
    }
  }
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
