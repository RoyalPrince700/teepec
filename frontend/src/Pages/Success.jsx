import React, { useEffect, useState } from 'react';
import { FaCircleCheck, FaClock, FaCircleXmark } from 'react-icons/fa6';
import { Link, useLocation } from 'react-router-dom';
import SummaryApi from '../common';
import { toast } from 'react-toastify';
import { clearLocalCart } from '../helpers/localAddToCart';

const STATUS = {
  LOADING: 'loading',
  SUCCESS: 'successful',
  PENDING: 'pending',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
  ERROR: 'error',
};

const statusConfig = {
  [STATUS.LOADING]: {
    badge: 'Payment',
    title: 'Checking Payment',
    description: 'Please wait while we confirm your payment status.',
    icon: null,
    accent: 'text-slate-950',
    border: 'border-slate-950',
  },
  [STATUS.SUCCESS]: {
    badge: 'Confirmed',
    title: 'Order Confirmed',
    description: 'Your payment was successful and your order has been placed.',
    icon: FaCircleCheck,
    accent: 'text-orange-600',
    border: 'border-orange-600',
  },
  [STATUS.PENDING]: {
    badge: 'Processing',
    title: 'Payment Processing',
    description:
      'Your bank transfer is being processed. We will confirm your order once payment is received. This can take a few minutes.',
    icon: FaClock,
    accent: 'text-slate-950',
    border: 'border-slate-950',
  },
  [STATUS.CANCELLED]: {
    badge: 'Cancelled',
    title: 'Payment Not Completed',
    description: 'You did not complete the payment. Your cart is still saved — you can try again when ready.',
    icon: FaCircleXmark,
    accent: 'text-slate-500',
    border: 'border-slate-300',
  },
  [STATUS.FAILED]: {
    badge: 'Failed',
    title: 'Payment Failed',
    description: 'Something went wrong with your payment. Please try checkout again.',
    icon: FaCircleXmark,
    accent: 'text-red-600',
    border: 'border-red-600',
  },
  [STATUS.ERROR]: {
    badge: 'Error',
    title: 'Verification Error',
    description: 'We could not verify your payment right now. Please contact support if you were charged.',
    icon: FaCircleXmark,
    accent: 'text-red-600',
    border: 'border-red-600',
  },
};

const Success = () => {
  const location = useLocation();
  const [pageStatus, setPageStatus] = useState(STATUS.LOADING);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyPayment = async () => {
      const searchParams = new URLSearchParams(location.search);
      const transaction_id = searchParams.get('transaction_id');
      const tx_ref = searchParams.get('tx_ref');
      const redirect_status = searchParams.get('status');

      if (!transaction_id && !tx_ref) {
        setPageStatus(
          redirect_status === 'cancelled' || redirect_status === 'canceled'
            ? STATUS.CANCELLED
            : STATUS.ERROR
        );
        setMessage('No payment reference was found.');
        return;
      }

      try {
        const response = await fetch(SummaryApi.verifyPayment.url, {
          method: SummaryApi.verifyPayment.method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            transaction_id,
            tx_ref,
            redirect_status,
          }),
          credentials: 'include',
        });

        const data = await response.json();

        if (data.success && data.paymentStatus === 'successful') {
          clearLocalCart();
          setPageStatus(STATUS.SUCCESS);
          toast.success('Order confirmed!');
          return;
        }

        if (data.paymentStatus === 'pending') {
          setPageStatus(STATUS.PENDING);
          setMessage(data.message || '');
          return;
        }

        if (data.paymentStatus === 'cancelled') {
          setPageStatus(STATUS.CANCELLED);
          setMessage(data.message || '');
          return;
        }

        if (data.paymentStatus === 'failed') {
          setPageStatus(STATUS.FAILED);
          setMessage(data.message || '');
          return;
        }

        setPageStatus(STATUS.ERROR);
        setMessage(data.message || 'Unable to verify payment.');
      } catch (error) {
        console.error('[SUCCESS PAGE] Verification API error:', error);
        setPageStatus(STATUS.ERROR);
        setMessage('Error confirming payment.');
        toast.error('Error confirming payment');
      }
    };

    verifyPayment();
  }, [location]);

  const config = statusConfig[pageStatus] || statusConfig[STATUS.ERROR];
  const Icon = config.icon;
  const isLoading = pageStatus === STATUS.LOADING;

  return (
    <div className="container mx-auto mt-4 px-4 pt-20 pb-20 max-w-3xl">
      <div className="mb-8 border-b-2 border-slate-100 pb-8 text-center">
        <span className="inline-flex items-center rounded-none bg-orange-600 px-3 py-1 text-[10px] font-black uppercase tracking-[0.3em] text-white">
          {config.badge}
        </span>
        <h1 className="mt-6 text-3xl font-black uppercase tracking-tighter text-slate-950 sm:text-5xl leading-none">
          {isLoading ? 'Checking Payment' : config.title}
        </h1>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-slate-500">
          {isLoading ? config.description : message || config.description}
        </p>
      </div>

      <div className="border-2 border-slate-100 bg-white p-10 sm:p-14 text-center">
        {isLoading ? (
          <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-slate-100 border-t-orange-600" />
        ) : (
          Icon && (
            <Icon
              className={`mx-auto ${config.accent}`}
              size={96}
              aria-hidden
            />
          )
        )}

        {!isLoading && (
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            {pageStatus === STATUS.SUCCESS && (
              <>
                <Link
                  to="/order"
                  className="w-full sm:w-auto bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-orange-600"
                >
                  See Order
                </Link>
                <Link
                  to="/"
                  className={`w-full sm:w-auto border-2 ${config.border} px-8 py-4 text-sm font-black uppercase tracking-[0.2em] ${config.accent} transition-colors hover:bg-slate-950 hover:text-white hover:border-slate-950`}
                >
                  Continue Shopping
                </Link>
              </>
            )}

            {(pageStatus === STATUS.CANCELLED || pageStatus === STATUS.FAILED) && (
              <>
                <Link
                  to="/checkout"
                  className="w-full sm:w-auto bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-orange-600"
                >
                  Try Checkout Again
                </Link>
                <Link
                  to="/cart"
                  className={`w-full sm:w-auto border-2 ${config.border} px-8 py-4 text-sm font-black uppercase tracking-[0.2em] ${config.accent} transition-colors hover:bg-slate-950 hover:text-white hover:border-slate-950`}
                >
                  Back to Cart
                </Link>
              </>
            )}

            {pageStatus === STATUS.PENDING && (
              <>
                <Link
                  to="/"
                  className="w-full sm:w-auto bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-orange-600"
                >
                  Continue Shopping
                </Link>
                <Link
                  to="/contact-us"
                  className={`w-full sm:w-auto border-2 ${config.border} px-8 py-4 text-sm font-black uppercase tracking-[0.2em] ${config.accent} transition-colors hover:bg-slate-950 hover:text-white hover:border-slate-950`}
                >
                  Contact Support
                </Link>
              </>
            )}

            {pageStatus === STATUS.ERROR && (
              <>
                <Link
                  to="/checkout"
                  className="w-full sm:w-auto bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-orange-600"
                >
                  Try Again
                </Link>
                <Link
                  to="/contact-us"
                  className={`w-full sm:w-auto border-2 ${config.border} px-8 py-4 text-sm font-black uppercase tracking-[0.2em] ${config.accent} transition-colors hover:bg-slate-950 hover:text-white hover:border-slate-950`}
                >
                  Contact Support
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Success;
