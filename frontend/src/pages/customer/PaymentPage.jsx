import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useOrderStore } from '../../stores/orderStore.js';
import { CountdownTimer } from '../../components/ui/CountdownTimer.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatPrice } from '../../utils/formatters.js';
import { simulatePayment } from '../../utils/mockPayment.js';
import { toast } from '../../stores/toastStore.js';
import { useAuthStore } from '../../stores/authStore.js';

export function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const orderId = location.state?.orderId;
  const getOrderById = useOrderStore((s) => s.getOrderById);
  const markPaid = useOrderStore((s) => s.markPaidFromPayment);
  const setFailed = useOrderStore((s) => s.setPaymentFailed);
  const setPending = useOrderStore((s) => s.setPaymentPending);
  const { currentUser } = useAuthStore();

  const [processing, setProcessing] = useState(false);
  const [expiredOpen, setExpiredOpen] = useState(false);
  const [pendingMsg, setPendingMsg] = useState(false);
  const expiredCalled = useRef(false);

  const order = orderId ? getOrderById(orderId) : null;

  useEffect(() => {
    if (!orderId) {
      navigate('/checkout', { replace: true });
    }
  }, [orderId, navigate]);

  const onExpire = useCallback(() => {
    if (expiredCalled.current) return;
    expiredCalled.current = true;
    setExpiredOpen(true);
  }, []);

  const runPayment = async (outcome) => {
    if (!orderId || processing) return;
    setProcessing(true);
    setPendingMsg(false);
    const result = await simulatePayment(outcome);
    setProcessing(false);
    if (result.status === 'SUCCESS') {
      markPaid(orderId, result.reference);
      navigate(`/checkout/confirmation/${orderId}`, { replace: true });
    } else if (result.status === 'FAILED') {
      setFailed(orderId);
      toast('Payment failed. Your reservation has been released.', 'error');
    } else {
      setPending(orderId);
      setPendingMsg(true);
      toast('Payment pending. Complete payment before the timer ends.', 'info');
    }
  };

  if (!order) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <p className="text-center text-xs font-semibold uppercase tracking-wider text-vault-warning">
        [Demo Mode] Simulated payment gateway
      </p>
      <h1 className="mt-2 text-center font-display text-3xl tracking-wide text-vault-text">
        Complete payment
      </h1>
      <p className="mt-2 text-center text-sm text-vault-text-secondary">
        Reservation timer
      </p>
      <div className="mt-4 flex justify-center">
        <CountdownTimer initialSeconds={600} onExpire={onExpire} />
      </div>

      <div className="mt-10 rounded-xl border border-vault-border bg-vault-card p-6">
        <p className="font-mono text-sm text-vault-accent">{order.orderNumber}</p>
        <p className="mt-2 text-2xl font-semibold">
          {formatPrice(order.total)}
        </p>
        <p className="mt-1 text-xs text-vault-text-secondary">
          {currentUser?.email}
        </p>
      </div>

      {processing && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <Spinner className="h-10 w-10" />
          <p className="text-sm text-vault-text-secondary">Processing payment…</p>
        </div>
      )}

      {!processing && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Button
            className="bg-vault-success text-white hover:bg-green-600"
            onClick={() => runPayment('SUCCESS')}
          >
            Simulate Success ✓
          </Button>
          <Button variant="danger" onClick={() => runPayment('FAILED')}>
            Simulate Failure ✗
          </Button>
          <Button
            variant="secondary"
            className="border-vault-warning text-vault-warning"
            onClick={() => runPayment('PENDING')}
          >
            Simulate Pending ⏳
          </Button>
        </div>
      )}

      {pendingMsg && !processing && (
        <p className="mt-6 text-center text-sm text-vault-warning">
          Payment pending. Your reservation will expire if not completed.
        </p>
      )}

      <Modal open={expiredOpen} onClose={() => {}} title="Reservation expired">
        <p className="text-sm text-vault-text-secondary">
          Your reservation has expired. Your cart has been released.
        </p>
        <Button className="mt-4 w-full" onClick={() => navigate('/cart')}>
          Return to Cart
        </Button>
      </Modal>
    </div>
  );
}
