const { secretKey } = require('../../config/flutterwave');
const userModel = require('../../models/userModel');

const getItemPrice = (item) =>
    item.productId?.sellingPrice ?? item.productId?.price ?? item.price ?? 0;

const getProductId = (item) => item.productId?._id || item.productId;

const paymentController = async (request, response) => {
    if (process.env.ENABLE_ONLINE_PAYMENT !== 'true') {
        return response.status(503).json({
            message: 'Online payments are currently disabled.',
            error: false,
            success: false,
        });
    }

    try {
        const { cartItems, shippingDetails } = request.body;

        if (!Array.isArray(cartItems) || !cartItems.length) {
            return response.status(400).json({
                message: 'Cart items are required.',
                error: true,
                success: false,
            });
        }

        const user = request.userId
            ? await userModel.findOne({ _id: request.userId })
            : null;

        const customerEmail = shippingDetails?.email || user?.email;
        if (!customerEmail) {
            return response.status(400).json({
                message: 'Email is required to complete checkout.',
                error: true,
                success: false,
            });
        }

        const totalAmount = cartItems.reduce((sum, item) => {
            return sum + getItemPrice(item) * item.quantity;
        }, 0);

        const checkoutRef = request.userId || `guest-${Date.now()}`;

        const payload = {
            tx_ref: `teepec-${Date.now()}-${checkoutRef}`,
            amount: totalAmount,
            currency: 'NGN',
            redirect_url: `${process.env.FRONTEND_URL}/success`,
            payment_options: 'card,account,ussd,banktransfer',
            customer: {
                email: customerEmail,
                name: shippingDetails?.name || user?.name || customerEmail,
                phone_number: shippingDetails?.number || user?.number || '',
            },
            customizations: {
                title: 'Teepec Payment',
                description: `Payment for ${cartItems.length} item(s)`,
                logo: `${process.env.FRONTEND_URL}/logo.png`,
            },
            meta: {
                userId: request.userId ? request.userId.toString() : '',
                email: customerEmail,
                name: shippingDetails?.name,
                number: shippingDetails?.number,
                address: shippingDetails?.address,
                note: shippingDetails?.note || '',
                cartItems: JSON.stringify(
                    cartItems.map((item) => ({
                        productId: getProductId(item).toString(),
                        productName: item.productId?.productName || item.name || 'Item',
                        quantity: item.quantity,
                        price: getItemPrice(item),
                    }))
                ),
            },
        };

        let response_data;
        try {
            console.log('Attempting to initiate Flutterwave payment...');

            const flutterwaveResponse = await fetch('https://api.flutterwave.com/v3/payments', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${secretKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            response_data = await flutterwaveResponse.json();
            console.log('Flutterwave response:', response_data);
        } catch (error) {
            console.error('Flutterwave API error:', error);
            throw new Error(`Flutterwave payment initiation failed: ${error.message}`);
        }

        if (response_data.status === 'success') {
            response.status(200).json({
                success: true,
                data: {
                    link: response_data.data.link,
                    tx_ref: payload.tx_ref,
                },
            });
        } else {
            throw new Error(response_data.message || 'Failed to initialize payment');
        }
    } catch (error) {
        response.json({
            message: error.message || error,
            error: true,
            success: false,
        });
    }
};

module.exports = paymentController;
