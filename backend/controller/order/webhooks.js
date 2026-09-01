const flw = require('../../config/flutterwave');
const secretHash = flw.secretHash;
const addToCartModel = require('../../models/cartProduct');
const checkoutModel = require('../../models/checkoutModel');
const orderModel = require('../../models/orderProductModel');
const UserModel = require('../../models/userModel');
const { sendPaymentSuccessEmail, sendPaymentSuccessNotificationToAdmin } = require('../../mailtrap/emails');

const webhooks = async (request, response) => {
    const signature = request.headers['verif-hash'];

    if (!signature || signature !== secretHash) {
        response.status(401).send('Unauthorized');
        return;
    }

    const payload = request.body;

    try {
        const transactionId = payload.data?.id;

        if (!transactionId) {
            response.status(400).send('Invalid payload');
            return;
        }

        const verifyResponse = await flw.Transaction.verify({ id: transactionId });

        if (verifyResponse.status === 'success' && verifyResponse.data.status === 'successful') {
            const transactionData = verifyResponse.data;
            const meta = payload.data?.meta || transactionData.meta || {};

            let productDetails = [];
            if (meta.cartItems) {
                try {
                    const cartItems = JSON.parse(meta.cartItems);
                    productDetails = cartItems.map((item) => ({
                        productId: item.productId,
                        name: item.productName,
                        price: item.price,
                        quantity: item.quantity,
                    }));
                } catch (err) {
                    console.error('Error parsing cartItems:', err);
                }
            }

            const paymentId = (transactionData.id || transactionId).toString();
            const orderUserId = meta.userId || transactionData.meta?.userId || null;
            const normalizedUserId = orderUserId === '' ? null : orderUserId;

            const existingCheckout = await checkoutModel.findOne({
                $or: [
                    { 'paymentDetails.paymentId': paymentId },
                    { 'paymentDetails.tx_ref': transactionData.tx_ref },
                ],
            });

            if (existingCheckout) {
                return response.status(200).json({
                    success: true,
                    message: 'Webhook already processed',
                });
            }

            const cartItemsForCheckout = productDetails.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                price: item.price,
            }));

            await checkoutModel.create({
                name: meta.name || transactionData.customer?.name,
                number: meta.number || transactionData.customer?.phone_number,
                address: meta.address || 'N/A',
                note: meta.note || '',
                cartItems: cartItemsForCheckout,
                totalPrice: transactionData.amount || payload.data?.amount,
                paymentMethod: transactionData.payment_type || 'Flutterwave',
                status: 'Paid',
                adminConfirmed: true,
                userId: normalizedUserId,
                paymentDetails: {
                    paymentId,
                    tx_ref: transactionData.tx_ref,
                    payment_method_type: transactionData.payment_type || 'card',
                    payment_status: transactionData.status || 'successful',
                },
            });

            const existingOrder = await orderModel.findOne({
                'paymentDetails.paymentId': paymentId,
            });

            if (existingOrder) {
                return response.status(200).json({
                    success: true,
                    message: 'Webhook already processed',
                });
            }

            const orderDetails = {
                productDetails,
                email: transactionData.customer?.email || payload.data?.customer?.email,
                userId: normalizedUserId,
                paymentDetails: {
                    paymentId,
                    payment_method_type: transactionData.payment_type || 'card',
                    payment_status: transactionData.status || 'successful',
                },
                shipping_options: [],
                totalAmount: transactionData.amount || payload.data?.amount,
            };

            const saveOrder = await new orderModel(orderDetails).save();

            if (saveOrder?._id && normalizedUserId) {
                await addToCartModel.deleteMany({ userId: normalizedUserId });
            }

            try {
                const paymentData = {
                    transactionId: paymentId,
                    paymentMethod: transactionData.payment_type || 'Flutterwave Card',
                    amount: transactionData.amount || payload.data?.amount,
                    paymentDate: new Date().toLocaleString(),
                    orderId: saveOrder._id,
                    customerEmail: transactionData.customer?.email || payload.data?.customer?.email,
                    itemCount: productDetails.length,
                };

                if (meta.userId) {
                    const user = await UserModel.findById(meta.userId);
                    if (user?.email) {
                        await sendPaymentSuccessEmail(user.email, paymentData);
                    }
                }

                await sendPaymentSuccessNotificationToAdmin(paymentData);
            } catch (emailError) {
                console.error('Error sending payment success emails from webhook:', emailError);
            }

            return response.status(200).json({
                success: true,
                message: 'Webhook processed successfully',
            });
        }

        return response.status(400).json({
            success: false,
            message: 'Transaction verification failed',
        });
    } catch (err) {
        console.error('Webhook Error:', err);
        response.status(400).send(`webhook Error: ${err.message}`);
    }
};

module.exports = webhooks;
