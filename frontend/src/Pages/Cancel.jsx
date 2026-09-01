import React from 'react';
import { FaCircleXmark } from 'react-icons/fa6';
import { Link } from 'react-router-dom';

const Cancel = () => {
  return (
    <div className="container mx-auto mt-4 px-4 pt-20 pb-20 max-w-3xl">
      <div className="mb-8 border-b-2 border-slate-100 pb-8 text-center">
        <span className="inline-flex items-center rounded-none bg-orange-600 px-3 py-1 text-[10px] font-black uppercase tracking-[0.3em] text-white">
          Cancelled
        </span>
        <h1 className="mt-6 text-3xl font-black uppercase tracking-tighter text-slate-950 sm:text-5xl leading-none">
          Payment Cancelled
        </h1>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-slate-500">
          Your payment was not completed. Your cart is still saved.
        </p>
      </div>

      <div className="border-2 border-slate-100 bg-white p-10 sm:p-14 text-center">
        <FaCircleXmark className="mx-auto text-slate-500" size={96} aria-hidden />

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link
            to="/checkout"
            className="w-full sm:w-auto bg-slate-950 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-white transition-colors hover:bg-orange-600"
          >
            Try Checkout Again
          </Link>
          <Link
            to="/cart"
            className="w-full sm:w-auto border-2 border-slate-300 px-8 py-4 text-sm font-black uppercase tracking-[0.2em] text-slate-500 transition-colors hover:bg-slate-950 hover:text-white hover:border-slate-950"
          >
            Back to Cart
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Cancel;
