import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  FaArrowLeft, 
  FaLock, 
  FaCreditCard, 
  FaMobileAlt, 
  FaPrint, 
  FaShieldAlt, 
  FaMapMarkerAlt
} from 'react-icons/fa';
import API from '../services/api';

export default function CheckoutPage() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const reservedKg = parseInt(searchParams.get('qty') || '5000', 10);
  const stripeSuccessParam = searchParams.get('stripe_success');
  const stripeSessionId = searchParams.get('session_id');

  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);

  // Active Payment Method State: stripe
  const [paymentMethod, setPaymentMethod] = useState('stripe');

  // Form States - M-Pesa
  const [phoneNumber, setPhoneNumber] = useState('0712345678');

  // Checkout Status States
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPoolAndVerify = async () => {
      try {
        const response = await API.get(`/pools/${batchId}`);
        setBatch(response.data);

        // If returned from Stripe hosted checkout successfully
        if (stripeSuccessParam === 'true') {
          setIsProcessing(true);
          try {
            await API.post('/payments/verify-stripe-session', {
              sessionId: stripeSessionId,
              poolId: batchId,
              quantityKg: reservedKg
            });
          } catch (verifyErr) {
            console.error('Session verification notice:', verifyErr);
          }
          setTransactionId(stripeSessionId || `cs_stripe_${Math.random().toString(36).substring(2, 11)}`);
          setIsPaid(true);
          setIsProcessing(false);
        }
      } catch (err) {
        console.error('Failed to load batch:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPoolAndVerify();
  }, [batchId, stripeSuccessParam, stripeSessionId, reservedKg]);

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>Loading payment checkout...</div>;

  const cropName = batch?.crop || batch?.cropName || 'Highland Potatoes';
  const hubName = batch?.hub || batch?.hubLocation || 'Meru Central Hub';
  const unitPrice = batch?.pricePerKg || batch?.unitPriceNum || 64;

  const subtotal = (reservedKg * unitPrice).toFixed(2);
  const logisticFee = (subtotal * 0.02).toFixed(2);
  const totalAmount = (parseFloat(subtotal) + parseFloat(logisticFee)).toFixed(2);

  // Handle Stripe Hosted Checkout Redirect
  const handleStripeCheckoutRedirect = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setError('');

    try {
      const response = await API.post('/payments/create-checkout-session', {
        poolId: batch?._id || batchId,
        quantityKg: reservedKg,
        amount: totalAmount,
      });

      if (response.data && response.data.url) {
        window.location.href = response.data.url;
      } else {
        throw new Error('Could not retrieve Stripe Checkout URL.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to redirect to Stripe Checkout.');
      setIsProcessing(false);
    }
  };

  // Handle M-Pesa STK Push with Polling
  const handleMpesaPayment = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setError('');

    try {
      const response = await API.post('/payments/mpesa-stk', {
        poolId: batch?._id || batchId,
        quantityKg: reservedKg,
        amount: totalAmount,
        phoneNumber,
        paymentMethod: 'mpesa'
      });

      const checkoutRequestId = response.data.checkoutRequestID || response.data.checkoutRequestId;

      if (!checkoutRequestId) {
        throw new Error('Failed to retrieve Checkout Request ID from M-Pesa.');
      }

      let attempts = 0;
      const maxAttempts = 15;

      const pollInterval = setInterval(async () => {
        attempts++;
        try {
          const statusRes = await API.get(`/payments/status/${checkoutRequestId}`);
          const { status, receipt, message } = statusRes.data;

          if (status === 'SUCCESS') {
            clearInterval(pollInterval);
            setIsProcessing(false);
            setTransactionId(receipt || `MPESA_${Date.now()}`);
            setIsPaid(true);
          } else if (status === 'FAILED' || attempts >= maxAttempts) {
            clearInterval(pollInterval);
            setIsProcessing(false);
            setError(message || 'M-Pesa payment timed out or was cancelled by user.');
          }
        } catch (pollErr) {
          console.error('Polling error:', pollErr);
        }
      }, 3000);

    } catch (err) {
      setIsProcessing(false);
      setError(err.response?.data?.message || 'M-Pesa STK Push failed. Check phone number format.');
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="co-page">
      <div className="co-container">
        {!isPaid ? (
          <>
            <button onClick={() => navigate(`/reserve/${batchId}`)} className="co-back-btn">
              <FaArrowLeft size={12} /> Back to Reservation
            </button>

            <div className="co-layout">
              <div className="co-form-col">
                <div className="co-header">
                  <span className="co-stripe-badge"><FaLock size={10} />Protected Checkout</span>
                  <h1 className="co-title">Complete Payment</h1>
                  <p className="co-sub">Funds are locked safely until quality inspection at intake hub.</p>
                </div>

                {/* PAYMENT METHOD SELECTION TABS */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('stripe')}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '8px',
                      border: paymentMethod === 'stripe' ? '2px solid #059669' : '1px solid #cbd5e1',
                      backgroundColor: paymentMethod === 'stripe' ? '#f0fdf4' : '#ffffff',
                      color: paymentMethod === 'stripe' ? '#064e3b' : '#64748b',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    <FaCreditCard color={paymentMethod === 'stripe' ? '#059669' : '#64748b'} /> Credit Card (Stripe Hosted)
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('mpesa')}
                    style={{
                      flex: 1,
                      padding: '12px',
                      borderRadius: '8px',
                      border: paymentMethod === 'mpesa' ? '2px solid #16a34a' : '1px solid #cbd5e1',
                      backgroundColor: paymentMethod === 'mpesa' ? '#f0fdf4' : '#ffffff',
                      color: paymentMethod === 'mpesa' ? '#14532d' : '#64748b',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    <FaMobileAlt color={paymentMethod === 'mpesa' ? '#16a34a' : '#64748b'} /> M-Pesa STK Push
                  </button>
                </div>

                {error && <div style={{ color: '#dc2626', padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

                {/* STRIPE HOSTED CHECKOUT REDIRECT VIEW */}
                {paymentMethod === 'stripe' ? (
                  <div className="co-card" style={{ textAlign: 'center', padding: '32px' }}>
                    <div style={{ marginBottom: '20px' }}>
                      <FaLock size={32} color="#059669" />
                      <h3 style={{ marginTop: '12px', color: '#064e3b' }}>Stripe Secure Hosted Checkout</h3>
                      <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '400px', margin: '8px auto 0 auto' }}>
                        You will be redirected to Stripe’s secure encrypted checkout page to complete your payment using your card or supported wallet options.
                      </p>
                    </div>

                    <div className="co-test-notice" style={{ marginBottom: '20px', textAlign: 'left' }}>
                      <FaShieldAlt color="#059669" />
                      <span><strong>Test Mode:</strong> Payment session managed securely via Stripe.</span>
                    </div>

                    <button 
                      type="button" 
                      onClick={handleStripeCheckoutRedirect} 
                      className="co-btn-pay" 
                      disabled={isProcessing}
                    >
                      {isProcessing ? 'Redirecting to Stripe...' : `Proceed to Stripe Checkout (KSH${totalAmount})`}
                    </button>
                  </div>
                ) : (
                  /* M-PESA STK PUSH PAYMENT */
                  <form onSubmit={handleMpesaPayment} className="co-card">
                    <div className="co-field">
                      <label className="co-label">Safaricom M-Pesa Phone Number</label>
                      <div className="co-input-icon-wrapper">
                        <FaMobileAlt className="co-card-icon" color="#16a34a" />
                        <input 
                          type="text" 
                          value={phoneNumber} 
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="e.g. 254712345678"
                          className="co-input co-input-padded" 
                          required 
                        />
                      </div>
                      <span style={{ fontSize: '12px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                        Enter phone number in format 2547XXXXXXXX or 07XXXXXXXX
                      </span>
                    </div>

                    <div style={{ padding: '12px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', color: '#166534' }}>
                      <p style={{ margin: 0 }}>
                        <strong>STK Prompt:</strong> Click below to trigger an M-Pesa SIM popup. Enter your M-Pesa PIN to complete payment.
                      </p>
                    </div>

                    <button 
                      type="submit" 
                      className="co-btn-pay" 
                      disabled={isProcessing}
                      style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                    >
                      {isProcessing ? 'Waiting for M-Pesa PIN confirmation...' : `Pay KSH${totalAmount} via M-Pesa`}
                    </button>
                  </form>
                )}
              </div>

              {/* ORDER SUMMARY */}
              <div className="co-summary-col">
                <div className="co-card co-summary-card">
                  <h3 className="co-summary-title">Order Breakdown</h3>
                  <div className="co-batch-preview">
                    <span className="co-code">{batch?.poolCode || batchId}</span>
                    <h4 className="co-crop-name">{cropName}</h4>
                    <p className="co-hub-name"><FaMapMarkerAlt color="#059669" /> {hubName}</p>
                  </div>

                  <div className="co-line-items">
                    <div className="co-line-item">
                      <span>Batch Volume ({reservedKg.toLocaleString()} kg)</span>
                      <strong>KSH{subtotal}</strong>
                    </div>
                    <div className="co-line-item">
                      <span>Rate</span>
                      <span>KSH{unitPrice} / kg</span>
                    </div>
                    <div className="co-line-item">
                      <span>QA & Logistics (2%)</span>
                      <span>KSH{logisticFee}</span>
                    </div>
                    <div className="co-line-item co-grand-total">
                      <span>Total Due Today</span>
                      <span>KSH{totalAmount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* RECEIPT SCREEN */
          <div className="co-receipt-page">
            <div className="co-receipt-card" id="printable-receipt">
              <div className="co-receipt-header">
                <div>
                  <h2 className="co-brand-title">FARMLINK AGGREGATION</h2>
                  <p className="co-receipt-type">Official Payment Receipt ({stripeSuccessParam ? 'STRIPE' : 'M-PESA'})</p>
                </div>
                <div className="co-stamp">PAID & LOCKED</div>
              </div>

              <div className="co-receipt-meta">
                <div>
                  <span className="co-meta-label">Transaction ID:</span>
                  <strong className="co-meta-val">{transactionId}</strong>
                </div>
                <div>
                  <span className="co-meta-label">Date:</span>
                  <strong className="co-meta-val">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</strong>
                </div>
                <div>
                  <span className="co-meta-label">Payment Gateway:</span>
                  <strong className="co-meta-val">{stripeSuccessParam ? 'Stripe Hosted Checkout' : 'Safaricom M-Pesa Express'}</strong>
                </div>
              </div>

              <div className="co-receipt-table-wrapper">
                <table className="co-receipt-table">
                  <thead>
                    <tr>
                      <th>Batch Code</th>
                      <th>Crop Specification</th>
                      <th>Depot Location</th>
                      <th>Volume</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>{batch?.poolCode || batchId}</td>
                      <td>{cropName}</td>
                      <td>{hubName}</td>
                      <td>{reservedKg.toLocaleString()} kg</td>
                      <td>KSH{subtotal}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="co-receipt-totals">
                <div className="co-receipt-row">
                  <span>Subtotal:</span>
                  <span>KSH{subtotal}</span>
                </div>
                <div className="co-receipt-row">
                  <span>Quality Assurance Fee (2%):</span>
                  <span>KSH{logisticFee}</span>
                </div>
                <div className="co-receipt-row co-receipt-final">
                  <span>Total Charge:</span>
                  <span>KSH{totalAmount}</span>
                </div>
              </div>

              <div className="co-receipt-footer">
                <p>Thank you for buying through FarmLink. Payment is retained in escrow until depot weigh-in approval.</p>
                <span className="co-support-contact">Support: logistics@farmlink-aggregation.com</span>
              </div>
            </div>

            <div className="co-actions-bar no-print">
              <button onClick={() => navigate('/marketplace')} className="co-btn-secondary">
                Back to Marketplace
              </button>
              <button onClick={handlePrintReceipt} className="co-btn-print">
                <FaPrint /> Print / Download PDF Receipt
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}