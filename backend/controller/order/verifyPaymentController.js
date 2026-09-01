const flw = require('../../config/flutterwave');
const orderModel = require('../../models/orderProductModel');
const checkoutModel = require('../../models/checkoutModel');
const addToCartModel = require('../../models/cartProduct');
const UserModel = require('../../models/userModel');
const {
    sendPaymentSuccessEmail,
    sendPaymentSuccessNotificationToAdmin,
    sendUserOrderConfirmationEmail,
    sendOrderNotificationEmail,
} = require('../../mailtrap/emails');

const sendCheckoutEmails = async ({ savedCheckout, transactionData, meta, userId, guestEmail, cartItemsForCheckout }) => {
    const paymentData = {
        transactionId: transactionData.id.toString(),
        paymentMethod: transactionData.payment_type || 'Flutterwave',
        amount: transactionData.amount,
        paymentDate: new Date().toLocaleString(),
        orderId: savedCheckout._id,
        customerEmail: guestEmail,
        itemCount: cartItemsForCheckout.length,
    };

    if (userId) {
        const user = await UserModel.findById(userId);
        if (user?.email) {
            await sendPaymentSuccessEmail(user.email, paymentData);
            await sendUserOrderConfirmationEmail(user.email, savedCheckout._id, { userId });
        }
    } else if (guestEmail) {
        await sendPaymentSuccessEmail(guestEmail, paymentData);
    }

    await sendPaymentSuccessNotificationToAdmin(paymentData);

    const adminRecipients = [];
    if (process.env.ADMINEMAIL1) adminRecipients.push(process.env.ADMINEMAIL1);
    if (process.env.ADMINEMAIL2) adminRecipients.push(process.env.ADMINEMAIL2);
    if (
        process.env.ADMIN_NOTIFICATION_EMAIL &&
        !adminRecipients.includes(process.env.ADMIN_NOTIFICATION_EMAIL)
    ) {
        adminRecipients.push(process.env.ADMIN_NOTIFICATION_EMAIL);
    }
    if (adminRecipients.length === 0) adminRecipients.push('admin@teepec.com');

    await sendOrderNotificationEmail(adminRecipients, {
        name: savedCheckout.name,
        number: savedCheckout.number,
        address: savedCheckout.address,
        note: savedCheckout.note || 'N/A',
        paymentMethod: transactionData.payment_type || 'Flutterwave',
        total: `₦${savedCheckout.totalPrice}`,
        cartItems: savedCheckout.cartItems,
    });
};

const verifyFlutterwaveTransaction = async ({ transaction_id, tx_ref }) => {
    if (transaction_id) {
        return flw.Transaction.verify({ id: transaction_id });
    }

    if (tx_ref) {
        return flw.Transaction.verify_by_tx({ tx_ref });
    }

    throw new Error('Transaction reference is required');
};

const verifyPaymentController = async (request, response) => {
    if (process.env.ENABLE_ONLINE_PAYMENT !== 'true') {
        return response.status(503).json({
            message: 'Online payments are currently disabled.',
            success: false,
            error: false,
        });
    }

    try {
        const { transaction_id, tx_ref, redirect_status } = request.body;

        if (!transaction_id && !tx_ref) {
            return response.status(400).json({
                message: 'Transaction reference is required',
                success: false,
                paymentStatus: redirect_status === 'cancelled' ? 'cancelled' : 'failed',
                error: true,
            });
        }

        const existingCheckoutQuery = [];
        if (transaction_id) {
            existingCheckoutQuery.push({ 'paymentDetails.paymentId': transaction_id.toString() });
        }
        if (tx_ref) {
            existingCheckoutQuery.push({ 'paymentDetails.tx_ref': tx_ref });
        }

        const existingCheckout = existingCheckoutQuery.length
            ? await checkoutModel.findOne({ $or: existingCheckoutQuery })
            : null;

        if (existingCheckout) {
            return response.json({
                message: 'Order already processed',
                success: true,
                paymentStatus: 'successful',
                data: existingCheckout,
            });
        }

        let verifyResponse;
        try {
            verifyResponse = await verifyFlutterwaveTransaction({ transaction_id, tx_ref });
        } catch (verifyError) {
            const fallbackStatus =
                redirect_status === 'cancelled' || redirect_status === 'canceled'
                    ? 'cancelled'
                    : 'failed';

            return response.status(200).json({
                success: false,
                paymentStatus: fallbackStatus,
                message:
                    fallbackStatus === 'cancelled'
                        ? 'Payment was not completed.'
                        : 'Unable to verify payment. Please try again.',
            });
        }

        const transactionData = verifyResponse?.data;
        const paymentStatus = transactionData?.status;

        if (verifyResponse.status !== 'success' || !transactionData) {
            return response.status(200).json({
                success: false,
                paymentStatus: redirect_status === 'cancelled' ? 'cancelled' : 'failed',
                message: verifyResponse.message || 'Payment verification failed',
            });
        }

        if (paymentStatus === 'pending') {
            return response.status(200).json({
                success: false,
                paymentStatus: 'pending',
                message:
                    'Your payment is being processed. We will confirm your order once payment is received.',
                data: {
                    tx_ref: transactionData.tx_ref,
                    payment_type: transactionData.payment_type,
                },
            });
        }

        if (paymentStatus !== 'successful') {
            return response.status(200).json({
                success: false,
                paymentStatus: paymentStatus || 'cancelled',
                message:
                    paymentStatus === 'failed'
                        ? 'Payment failed. Please try again.'
                        : 'Payment was not completed.',
            });
        }

        const meta = transactionData.meta || {};
        const orderUserId = meta.userId || request.userId || null;
        const normalizedUserId = orderUserId === '' ? null : orderUserId;

        let cartItemsForCheckout = [];
        if (meta.cartItems) {
            try {
                const parsedCartItems = JSON.parse(meta.cartItems);
                cartItemsForCheckout = parsedCartItems.map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                    price: item.price,
                }));
            } catch (err) {
                console.error('Error parsing cartItems:', err);
            }
        }

        const checkoutData = {
            name: meta.name || transactionData.customer?.name,
            number: meta.number || transactionData.customer?.phone_number,
            address: meta.address || 'N/A',
            note: meta.note || '',
            cartItems: cartItemsForCheckout,
            totalPrice: transactionData.amount,
            paymentMethod: transactionData.payment_type || 'Flutterwave',
            status: 'Paid',
            adminConfirmed: true,
            userId: normalizedUserId,
            paymentDetails: {
                paymentId: transactionData.id.toString(),
                tx_ref: transactionData.tx_ref,
                payment_method_type: transactionData.payment_type || 'card',
                payment_status: transactionData.status || 'successful',
            },
        };

        const savedCheckout = await new checkoutModel(checkoutData).save();

        const orderDetails = {
            productDetails: cartItemsForCheckout,
            email: transactionData.customer?.email,
            userId: normalizedUserId,
            paymentDetails: checkoutData.paymentDetails,
            shipping_options: [],
            totalAmount: transactionData.amount,
        };

        const existingOrder = await orderModel.findOne({
            'paymentDetails.paymentId': checkoutData.paymentDetails.paymentId,
        });

        if (!existingOrder) {
            await new orderModel(orderDetails).save();
        }

        if (savedCheckout?._id && normalizedUserId) {
            await addToCartModel.deleteMany({ userId: normalizedUserId });
        }

        try {
            await sendCheckoutEmails({
                savedCheckout,
                transactionData,
                meta,
                userId: normalizedUserId,
                guestEmail: meta.email || transactionData.customer?.email,
                cartItemsForCheckout,
            });
        } catch (emailError) {
            console.error('[SUCCESS PAGE] Error sending payment success emails:', emailError);
        }

        return response.status(200).json({
            success: true,
            paymentStatus: 'successful',
            message: 'Order placed successfully',
            data: savedCheckout,
        });
    } catch (error) {
        console.error('Verify Payment Error:', error);
        response.status(500).json({
            message: error.message || error,
            error: true,
            success: false,
            paymentStatus: 'failed',
        });
    }
};

module.exports = verifyPaymentController;
