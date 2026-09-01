const crypto = require('crypto');

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

const shouldEnablePayments = process.env.ENABLE_ONLINE_PAYMENT === 'true';
const secretKey = process.env.PAYSTACK_SECRET_KEY;

if (shouldEnablePayments && !secretKey) {
    console.error('[PAYSTACK] Secret key missing while ENABLE_ONLINE_PAYMENT is true.');
}

const ensurePaystackConfigured = () => {
    if (!secretKey) {
        throw new Error('Paystack secret key is not configured.');
    }
};

const paystackRequest = async (path, options = {}) => {
    ensurePaystackConfigured();

    const response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
    });

    const data = await response.json();

    if (!response.ok || data.status !== true) {
        throw new Error(data.message || 'Paystack request failed.');
    }

    return data;
};

const initializeTransaction = (payload) => {
    return paystackRequest('/transaction/initialize', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
};

const verifyTransaction = (reference) => {
    return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`, {
        method: 'GET',
    });
};

const verifyWebhookSignature = (rawBody, signature) => {
    if (!secretKey || !rawBody || !signature) {
        return false;
    }

    const hash = crypto
        .createHmac('sha512', secretKey)
        .update(rawBody)
        .digest('hex');

    return hash === signature;
};

module.exports = {
    initializeTransaction,
    verifyTransaction,
    verifyWebhookSignature,
};
