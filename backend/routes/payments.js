const router = require('express').Router();
const db = require('../config/db');
const { authenticate, allowRoles } = require('../middleware/auth');

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// ==========================================
// PAYMENT RECEIPT UPLOAD CONFIGURATION
// ==========================================

const paymentDir = path.join(
  __dirname,
  '..',
  'uploads',
  'payments'
);

fs.mkdirSync(paymentDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, paymentDir);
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
      `payment-${crypto.randomUUID()}${extension}`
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
        new Error('Only JPG, PNG and WEBP receipts are allowed.')
      );
    }

    cb(null, true);
  }
});

function handleReceiptUpload(req, res, next) {
  upload.single('receipt')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        message: err.message || 'Receipt upload failed.'
      });
    }

    next();
  });
}

function deleteUploadedFile(file) {
  if (file) {
    fs.unlink(file.path, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error('Receipt cleanup error:', err);
      }
    });
  }
}

// ==========================================
// PAYMENT RECEIVING ACCOUNTS
// ==========================================

// CUSTOMER: VIEW ACTIVE RECEIVING ACCOUNTS
router.get('/accounts', async (req, res) => {
  try {
    const [accounts] = await db.execute(
      `SELECT
         account_id,
         payment_method,
         account_name,
         account_number,
         account_holder
       FROM Payment_accounts
       WHERE is_active = TRUE
       ORDER BY account_id ASC`
    );

    return res.json(accounts);
  } catch (err) {
    console.error('Load payment accounts error:', err);

    return res.status(500).json({
      message: 'Could not load receiving accounts.'
    });
  }
});

// ADMIN: VIEW ALL RECEIVING ACCOUNTS, INCLUDING INACTIVE ONES
router.get(
  '/accounts/admin',
  authenticate,
  allowRoles('admin'),
  async (_req, res) => {
    try {
      const [accounts] = await db.execute(
        `SELECT
           account_id,
           payment_method,
           account_name,
           account_number,
           account_holder,
           is_active
         FROM Payment_accounts
         ORDER BY account_id ASC`
      );

      return res.json(accounts);
    } catch (err) {
      console.error('Load admin payment accounts error:', err);
      return res.status(500).json({
        message: 'Could not load receiving accounts.'
      });
    }
  }
);

// ADMIN: CREATE A RECEIVING ACCOUNT
router.post(
  '/accounts',
  authenticate,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const {
        payment_method,
        account_name,
        account_number,
        account_holder,
        is_active = true
      } = req.body;

      const allowedMethods = ['Telebirr', 'CBE', 'BOA', 'eBirr'];

      if (!allowedMethods.includes(payment_method)) {
        return res.status(400).json({
          message: 'Choose Telebirr, CBE, BOA or eBirr.'
        });
      }

      if (typeof account_number !== 'string' || !account_number.trim()) {
        return res.status(400).json({
          message: 'Account number is required.'
        });
      }

      if (
        account_number.trim().length > 100 ||
        (account_name != null && (typeof account_name !== 'string' || account_name.length > 150)) ||
        (account_holder != null && (typeof account_holder !== 'string' || account_holder.length > 150)) ||
        typeof is_active !== 'boolean'
      ) {
        return res.status(400).json({
          message: 'Invalid receiving account information.'
        });
      }

      const [result] = await db.execute(
        `INSERT INTO Payment_accounts
           (payment_method, account_name, account_number, account_holder, is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [
          payment_method,
          account_name?.trim() || null,
          account_number.trim(),
          account_holder?.trim() || null,
          is_active
        ]
      );

      return res.status(201).json({
        message: 'Receiving account created successfully.',
        account_id: result.insertId
      });
    } catch (err) {
      console.error('Create receiving account error:', err);

      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          message: 'This receiving account already exists.'
        });
      }

      return res.status(500).json({
        message: 'Could not create receiving account. Check that the Payment_accounts table exists.'
      });
    }
  }
);

// ADMIN: UPDATE RECEIVING ACCOUNT
router.put(
  '/accounts/:id',
  authenticate,
  allowRoles('admin'),
  async (req, res) => {
    try {
      const accountId = Number(req.params.id);

      const {
        account_name,
        account_number,
        account_holder,
        is_active
      } = req.body;

      if (
        !Number.isInteger(accountId) ||
        accountId <= 0
      ) {
        return res.status(400).json({
          message: 'Invalid account ID.'
        });
      }

      if (
        typeof account_number !== 'string' ||
        !account_number.trim()
      ) {
        return res.status(400).json({
          message: 'Account number is required.'
        });
      }

      if (
        account_number.trim().length > 100 ||
        (account_name != null && (typeof account_name !== 'string' || account_name.length > 150)) ||
        (account_holder != null && (typeof account_holder !== 'string' || account_holder.length > 150)) ||
        typeof is_active !== 'boolean'
      ) {
        return res.status(400).json({
          message: 'Invalid account information.'
        });
      }

      const [result] = await db.execute(
        `UPDATE Payment_accounts
         SET account_name = ?,
             account_number = ?,
             account_holder = ?,
             is_active = ?
         WHERE account_id = ?`,
        [
          account_name?.trim() || null,
          account_number.trim(),
          account_holder?.trim() || null,
          is_active,
          accountId
        ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: 'Receiving account not found.'
        });
      }

      return res.json({
        message: 'Receiving account updated successfully.'
      });

    } catch (err) {
      console.error('Update receiving account error:', err);

      return res.status(500).json({
        message: 'Could not update receiving account.'
      });
    }
  }
);

// ==========================================
// CUSTOMER: SUBMIT MANUAL PAYMENT
// ==========================================

router.post(
  '/submit',
  authenticate,
  handleReceiptUpload,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const orderId = Number(req.body.order_id);
      const paymentMethod = req.body.payment_method;

      const transactionReference =
        typeof req.body.transaction_reference === 'string'
          ? req.body.transaction_reference.trim()
          : '';

      const allowedMethods = [
        'Telebirr',
        'CBE',
        'BOA',
        'eBirr'
      ];

      if (
        !Number.isInteger(orderId) ||
        orderId <= 0 ||
        !allowedMethods.includes(paymentMethod)
      ) {
        deleteUploadedFile(req.file);

        return res.status(400).json({
          message: 'Invalid order ID or payment method.'
        });
      }

      if (!req.file && !transactionReference) {
        return res.status(400).json({
          message: 'Upload a payment receipt or provide a transaction reference.'
        });
      }

      const [orders] = await db.execute(
        `SELECT
           order_id,
           user_id,
           total_amount,
           order_status
         FROM orders
         WHERE order_id = ? AND user_id = ?`,
        [orderId, userId]
      );

      if (orders.length === 0) {
        deleteUploadedFile(req.file);

        return res.status(404).json({
          message: 'Order not found in your account.'
        });
      }

      const order = orders[0];

      if (order.order_status === 'Cancelled') {
        deleteUploadedFile(req.file);

        return res.status(400).json({
          message: 'Payment cannot be submitted for a cancelled order.'
        });
      }

      const [existing] = await db.execute(
        `SELECT payment_id
         FROM Payments
         WHERE order_id = ?
           AND payment_status IN ('Pending', 'Submitted', 'Verified')
         LIMIT 1`,
        [orderId]
      );

      if (existing.length > 0) {
        deleteUploadedFile(req.file);

        return res.status(409).json({
          message: 'A payment has already been submitted or verified for this order.'
        });
      }

      const receiptFilename = req.file
        ? req.file.filename
        : null;

      const [result] = await db.execute(
        `INSERT INTO Payments (
           order_id,
           payment_method,
           payment_type,
           amount_etb,
           transaction_reference,
           receipt_url,
           payment_status
         )
         VALUES (?, ?, 'Manual', ?, ?, ?, 'Submitted')`,
        [
          orderId,
          paymentMethod,
          order.total_amount,
          transactionReference || null,
          receiptFilename
        ]
      );

      return res.status(201).json({
        message: 'Payment submitted successfully. Waiting for admin verification.',
        payment_id: result.insertId,
        order_id: orderId,
        amount_etb: order.total_amount,
        payment_method: paymentMethod,
        payment_status: 'Submitted'
      });

    } catch (err) {
      deleteUploadedFile(req.file);

      console.error('Submit payment error:', err);

      return res.status(500).json({
        message: 'Could not submit payment.'
      });
    }
  }
);

// ==========================================
// CUSTOMER: VIEW OWN PAYMENTS
// ==========================================

router.get(
  '/my-payments',
  authenticate,
  async (req, res) => {
    try {
      const [payments] = await db.execute(
        `SELECT
           p.payment_id,
           p.order_id,
           p.payment_method,
           p.payment_type,
           p.amount_etb,
           p.transaction_reference,
           p.payment_status,
           p.admin_note,
           p.created_at,
           p.paid_at
         FROM Payments p
         JOIN orders o ON p.order_id = o.order_id
         WHERE o.user_id = ?
         ORDER BY p.created_at DESC`,
        [req.user.id]
      );

      return res.json(payments);

    } catch (err) {
      console.error('Customer payments error:', err);

      return res.status(500).json({
        message: 'Could not load your payments.'
      });
    }
  }
);

// ==========================================
// ADMIN: VIEW ALL PAYMENTS
// ==========================================

router.get(
  '/',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (_req, res) => {
    try {
      const [payments] = await db.execute(
        `SELECT
           p.*,
           o.customer_name,
           o.phone
         FROM Payments p
         JOIN orders o ON p.order_id = o.order_id
         ORDER BY p.created_at DESC`
      );

      return res.json(payments);

    } catch (err) {
      console.error('Admin payments error:', err);

      return res.status(500).json({
        message: 'Could not load payments.'
      });
    }
  }
);

// ==========================================
// ADMIN: VIEW PAYMENT RECEIPT
// ==========================================

router.get(
  '/:id/receipt',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    try {
      const paymentId = Number(req.params.id);

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        return res.status(400).json({
          message: 'Invalid payment ID.'
        });
      }

      const [payments] = await db.execute(
        `SELECT receipt_url
         FROM Payments
         WHERE payment_id = ?`,
        [paymentId]
      );

      if (
        payments.length === 0 ||
        !payments[0].receipt_url
      ) {
        return res.status(404).json({
          message: 'Payment receipt not found.'
        });
      }

      const filename = path.basename(payments[0].receipt_url);
      const filePath = path.join(paymentDir, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: 'Receipt file does not exist.'
        });
      }

      return res.sendFile(filePath);

    } catch (err) {
      console.error('View receipt error:', err);

      return res.status(500).json({
        message: 'Could not open payment receipt.'
      });
    }
  }
);

// ==========================================
// ADMIN: VERIFY OR REJECT PAYMENT
// ==========================================

router.put(
  '/:id/review',
  authenticate,
  allowRoles('admin', 'pharmacist'),
  async (req, res) => {
    const connection = await db.getConnection();

    try {
      const paymentId = Number(req.params.id);

      const { payment_status, admin_note } = req.body;

      if (!Number.isInteger(paymentId) || paymentId <= 0) {
        return res.status(400).json({
          message: 'Invalid payment ID.'
        });
      }

      if (!['Verified', 'Rejected'].includes(payment_status)) {
        return res.status(400).json({
          message: 'Choose Verified or Rejected.'
        });
      }

      const note =
        typeof admin_note === 'string'
          ? admin_note.trim()
          : '';

      if (payment_status === 'Rejected' && !note) {
        return res.status(400).json({
          message: 'Please provide a reason for rejecting this payment.'
        });
      }

      await connection.beginTransaction();

      const [payments] = await connection.execute(
        `SELECT
           payment_id,
           order_id,
           payment_status
         FROM Payments
         WHERE payment_id = ?
         FOR UPDATE`,
        [paymentId]
      );

      if (payments.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          message: 'Payment not found.'
        });
      }

      const payment = payments[0];

      if (payment.payment_status !== 'Submitted') {
        await connection.rollback();

        return res.status(400).json({
          message: 'Only submitted payments can be reviewed.'
        });
      }

      if (payment_status === 'Verified') {
        const [orders] = await connection.execute(
          `SELECT order_status
           FROM orders
           WHERE order_id = ?
           FOR UPDATE`,
          [payment.order_id]
        );

        if (orders.length === 0) {
          await connection.rollback();

          return res.status(404).json({
            message: 'Associated order not found.'
          });
        }

        if (orders[0].order_status === 'Cancelled') {
          await connection.rollback();

          return res.status(400).json({
            message: 'A payment for a cancelled order cannot be verified.'
          });
        }
      }

      await connection.execute(
        `UPDATE Payments
         SET payment_status = ?,
             admin_note = ?,
             paid_at = CASE
               WHEN ? = 'Verified' THEN CURRENT_TIMESTAMP
               ELSE NULL
             END
         WHERE payment_id = ?`,
        [
          payment_status,
          note || null,
          payment_status,
          paymentId
        ]
      );

      // Confirm an order after its payment is verified.
      // Do not overwrite an order that is already Processing or Delivered.
      if (payment_status === 'Verified') {
        await connection.execute(
          `UPDATE orders
           SET order_status = 'Confirmed'
           WHERE order_id = ?
             AND order_status = 'Pending'`,
          [payment.order_id]
        );
      }

      await connection.commit();

      return res.json({
        message: `Payment ${payment_status.toLowerCase()} successfully.`,
        payment_id: paymentId,
        order_id: payment.order_id,
        payment_status
      });

    } catch (err) {
      await connection.rollback();

      console.error('Payment review error:', err);

      return res.status(500).json({
        message: 'Could not review payment.'
      });

    } finally {
      connection.release();
    }
  }
);

module.exports = router;