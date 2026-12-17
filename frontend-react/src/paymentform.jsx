
import { useEffect, useMemo, useState } from 'react';
import './PaymentForm.css';

const API_URL = 'http://localhost:3000/api';

function PaymentForm({ token, order, onBack, onSuccess }) {
  const [paymentMethod, setPaymentMethod] = useState('Telebirr');
  const [transactionReference, setTransactionReference] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const [receivingAccounts, setReceivingAccounts] = useState([]);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  // LOAD ACTIVE RECEIVING ACCOUNTS
  useEffect(() => {
    let isMounted = true;

    async function loadReceivingAccounts() {
      try {
        setAccountsLoading(true);
        setAccountsError('');

        const response = await fetch(
          `${API_URL}/payments/accounts`,
          {
            headers: {
              ...(token
                ? { Authorization: `Bearer ${token}` }
                : {})
            }
          }
        );

        const data = await response.json().catch(() => []);

        if (!response.ok) {
          throw new Error(
            data.message ||
            'Could not load pharmacy receiving accounts.'
          );
        }

        if (!Array.isArray(data)) {
          throw new Error(
            'The receiving-account service returned invalid data.'
          );
        }

        if (isMounted) {
          setReceivingAccounts(data);
        }
      } catch (error) {
        if (isMounted) {
          setAccountsError(
            error.message ||
            'Unable to load receiving accounts.'
          );
        }
      } finally {
        if (isMounted) {
          setAccountsLoading(false);
        }
      }
    }

    loadReceivingAccounts();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // FIND ACCOUNT FOR SELECTED PAYMENT METHOD
  const selectedAccount = useMemo(
    () => receivingAccounts.find(
      account =>
        account.payment_method === paymentMethod
    ),
    [receivingAccounts, paymentMethod]
  );

  // COPY ACCOUNT NUMBER
  async function copyAccountNumber() {
    if (!selectedAccount?.account_number) return;

    try {
      await navigator.clipboard.writeText(
        selectedAccount.account_number
      );

      setCopyMessage('Account number copied.');
    } catch {
      setCopyMessage(
        'Copy is unavailable. Please copy the number manually.'
      );
    }
  }

  // SUBMIT PAYMENT
  async function submitPayment(event) {
    event.preventDefault();

    if (!receipt && !transactionReference.trim()) {
      setMessage(
        'Enter a transaction reference or upload a receipt.'
      );
      return;
    }

    if (receipt) {
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
      ];

      if (!allowedTypes.includes(receipt.type)) {
        setMessage(
          'Only JPG, PNG and WEBP receipts are allowed.'
        );
        return;
      }

      if (receipt.size > 5 * 1024 * 1024) {
        setMessage(
          'Receipt image must not exceed 5 MB.'
        );
        return;
      }
    }

    try {
      setLoading(true);
      setMessage('');

      const formData = new FormData();

      formData.append('order_id', order.order_id);
      formData.append('payment_method', paymentMethod);

      formData.append(
        'transaction_reference',
        transactionReference.trim()
      );

      if (receipt) {
        formData.append('receipt', receipt);
      }

      const response = await fetch(
        `${API_URL}/payments/submit`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || 'Payment submission failed.'
        );
      }

      setMessage(
        'Payment information submitted successfully. Waiting for admin verification.'
      );

      if (onSuccess) {
        onSuccess(data);
      }
    } catch (error) {
      setMessage(
        error.message || 'Could not submit payment.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="payment-page">
      <div className="payment-card">

        <button
          type="button"
          className="payment-back"
          onClick={onBack}
        >
          ← Back
        </button>

        <div className="payment-heading">
          <span className="payment-heading-icon">
            🔒
          </span>

          <h1>Complete Your Payment</h1>

          <p className="payment-description">
            Choose a payment method, transfer the exact amount
            to the pharmacy account shown below, then submit
            your transaction details.
          </p>
        </div>

        {/* ORDER SUMMARY */}
        <div className="payment-order-summary">
          <div>
            <p>Order Number</p>
            <strong>#{order.order_id}</strong>
          </div>

          <div>
            <p>Total Amount</p>
            <strong>
              ETB {Number(order.total_amount).toFixed(2)}
            </strong>
          </div>
        </div>

        <form onSubmit={submitPayment}>

          {/* PAYMENT METHOD */}
          <label htmlFor="payment-method">
            1. Select Payment Method
          </label>

          <select
            id="payment-method"
            value={paymentMethod}
            onChange={event => {
              setPaymentMethod(event.target.value);
              setCopyMessage('');
              setMessage('');
            }}
          >
            <option value="Telebirr">Telebirr</option>
            <option value="CBE">
              Commercial Bank of Ethiopia (CBE)
            </option>
            <option value="BOA">
              Bank of Abyssinia (BOA)
            </option>
            <option value="eBirr">eBirr</option>
          </select>

          {/* RECEIVING ACCOUNT DETAILS */}
          <section
            className="receiving-account-panel"
            aria-live="polite"
          >
            <div className="receiving-account-title">
              <span>🏦</span>

              <div>
                <h2>Pharmacy Receiving Account</h2>
                <p>Send your payment to this account</p>
              </div>
            </div>

            {accountsLoading ? (
              <p className="account-status">
                Loading receiving account...
              </p>
            ) : accountsError ? (
              <div className="account-warning">
                <p>{accountsError}</p>

                <button
                  type="button"
                  onClick={() => window.location.reload()}
                >
                  Reload page
                </button>
              </div>
            ) : !selectedAccount ||
              !selectedAccount.account_number ? (
              <div className="account-warning">
                <strong>
                  Account details are not available yet.
                </strong>

                <p>
                  The administrator has not added a receiving
                  account for {paymentMethod}. Please choose
                  another method or contact the pharmacy.
                </p>
              </div>
            ) : (
              <>
                <div className="receiving-account-details">

                  <div>
                    <span>Payment service / Bank</span>

                    <strong>
                      {selectedAccount.account_name ||
                        selectedAccount.payment_method}
                    </strong>
                  </div>

                  <div className="account-number-row">
                    <div>
                      <span>Account number</span>

                      <strong className="account-number">
                        {selectedAccount.account_number}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="copy-account-button"
                      onClick={copyAccountNumber}
                    >
                      Copy
                    </button>
                  </div>

                  <div>
                    <span>Account holder</span>

                    <strong>
                      {selectedAccount.account_holder ||
                        'Not provided'}
                    </strong>
                  </div>

                </div>

                {copyMessage && (
                  <p className="account-copy-message">
                    {copyMessage}
                  </p>
                )}
              </>
            )}

            <div className="payment-amount-reminder">
              Transfer exactly{' '}
              <strong>
                ETB {Number(order.total_amount).toFixed(2)}
              </strong>
              {' '}for order{' '}
              <strong>#{order.order_id}</strong>.
            </div>

          </section>

          {/* TRANSACTION REFERENCE */}
          <label htmlFor="transaction-reference">
            2. Transaction Reference
          </label>

          <input
            id="transaction-reference"
            type="text"
            placeholder="Enter transaction reference"
            value={transactionReference}
            onChange={event =>
              setTransactionReference(event.target.value)
            }
          />

          {/* RECEIPT UPLOAD */}
          <label htmlFor="payment-receipt">
            3. Upload Payment Receipt
          </label>

          <input
            id="payment-receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={event => {
              setReceipt(
                event.target.files?.[0] || null
              );
              setMessage('');
            }}
          />

          <small className="payment-help-text">
            You may provide a transaction reference,
            a receipt image, or both. Accepted images:
            JPG, PNG and WEBP, maximum 5 MB.
          </small>

          {receipt && (
            <p className="payment-file-name">
              Selected file: {receipt.name}

              <button
                type="button"
                className="remove-payment-file"
                onClick={() => {
                  setReceipt(null);

                  const input = document.getElementById(
                    'payment-receipt'
                  );

                  if (input) input.value = '';
                }}
              >
                Remove
              </button>
            </p>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={loading || accountsLoading}
            className="payment-submit"
          >
            {loading
              ? 'Submitting...'
              : 'Submit Payment for Verification'}
          </button>

          {message && (
            <p
              className={`payment-message ${
                message.toLowerCase().includes('successfully')
                  ? 'payment-message-success'
                  : 'payment-message-error'
              }`}
              role="status"
            >
              {message}
            </p>
          )}

        </form>

        <p className="payment-security-note">
          🔐 Your payment will remain pending until the
          pharmacy administrator verifies the submitted details.
        </p>

      </div>
    </div>
  );
}

export default PaymentForm;
