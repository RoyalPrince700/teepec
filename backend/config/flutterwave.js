const Flutterwave = require('flutterwave-node-v3');

const shouldEnablePayments = process.env.ENABLE_ONLINE_PAYMENT === 'true';
const useLiveKeys =
    process.env.NODE_ENV === 'production' ||
    process.env.FLUTTERWAVE_USE_LIVE === 'true';

const publicKey = useLiveKeys
    ? process.env.FLUTTERWAVE_PUBLIC_KEY_LIVE || process.env.FLUTTERWAVE_PUBLIC_KEY
    : process.env.FLUTTERWAVE_PUBLIC_KEY || process.env.FLUTTERWAVE_PUBLIC_KEY_LIVE;

const secretKey = useLiveKeys
    ? process.env.FLUTTERWAVE_SECRET_KEY_LIVE || process.env.FLUTTERWAVE_SECRET_KEY
    : process.env.FLUTTERWAVE_SECRET_KEY || process.env.FLUTTERWAVE_SECRET_KEY_LIVE;

const secretHash = useLiveKeys
    ? process.env.FLUTTERWAVE_SECRET_HASH_LIVE || process.env.FLUTTERWAVE_SECRET_HASH
    : process.env.FLUTTERWAVE_SECRET_HASH || process.env.FLUTTERWAVE_SECRET_HASH_LIVE;

let flw = null;

if (shouldEnablePayments) {
    if (!publicKey || !secretKey) {
        console.error('[FLW] Flutterwave keys missing while ENABLE_ONLINE_PAYMENT is true.');
    } else {
        flw = new Flutterwave(publicKey, secretKey);
        console.log(`[FLW] Flutterwave initialized in ${useLiveKeys ? 'LIVE' : 'TEST'} mode.`);
    }
}

const exportModule = flw || {};
exportModule.secretKey = secretKey;
exportModule.secretHash = secretHash;
exportModule.useLiveKeys = useLiveKeys;
module.exports = exportModule;
