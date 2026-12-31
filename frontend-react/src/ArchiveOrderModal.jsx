
import React, { useState, useEffect } from "react";
import {
  Archive,
  X,
  AlertTriangle,
  Loader2
} from "lucide-react";
import "./ArchiveOrderModal.css";

export default function ArchiveOrderModal({
  isOpen,
  order,
  onClose,
  onConfirm
}) {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Use the database order_id
  const orderId = order?.order_id;

  const handleArchive = async () => {
    if (loading) return;

    if (!orderId) {
      console.error("Order ID is missing:", order);
      alert("Cannot archive this order: Order ID is missing.");
      return;
    }

    try {
      setLoading(true);

      await onConfirm(orderId);

      onClose();
    } catch (error) {
      console.error("Archive failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="archive-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        className="archive-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-title"
      >
        <button
          className="archive-close"
          onClick={onClose}
          disabled={loading}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        <div className="archive-icon-container">
          <Archive size={30} strokeWidth={2} />
        </div>

        <h2 id="archive-title">
          Archive Order
        </h2>

        <p className="archive-subtitle">
          Are you sure you want to archive this order?
        </p>

        <div className="archive-order-info">
          <span>Order Number</span>
          <strong>#{orderId ?? "Unknown"}</strong>
        </div>

        <div className="archive-warning">
          <AlertTriangle size={19} />
          <p>
            This order will be moved to archived history.
            You can still view it later from Archived Orders.
          </p>
        </div>

        <div className="archive-actions">
          <button
            className="archive-cancel-btn"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            className="archive-confirm-btn"
            onClick={handleArchive}
            disabled={loading || !orderId}
          >
            {loading ? (
              <>
                <Loader2
                  size={18}
                  className="archive-spinner"
                />
                Archiving...
              </>
            ) : (
              <>
                <Archive size={18} />
                Archive Order
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
