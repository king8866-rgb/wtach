// nodemon restart trigger
const port = 4000;
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const path = require("path");
const cors = require("cors");
const stripe = require("stripe")("sk_test_51OuULfSB65tZzIAMHKmFqYHGJSelbjNshjDfNhKNg14GQaoz98ONcT5L59BFlWUTZbqGIpvKTfL5XhhAUYrJBYax00iyBEpc2D");
const crypto = require('crypto');
const nodemailer = require('nodemailer');

app.use(express.json());
app.use(cors());

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err, origin) => {
    console.error('Uncaught Exception:', err, 'at:', origin);
});

// Database Connection With MongoDB
mongoose.connect("mongodb://localhost:27017/abdullah")

// function generatePasswordResetToken() {
//   // Generate a random token using Node.js crypto module
//   return crypto.randomBytes(20).toString('hex');
// }


// async function sendPasswordResetEmail(email, token) {
//   // Create a Nodemailer transporter
//   const transporter = nodemailer.createTransport({
//     host: 'smtp.ethereal.email',
//     port: 587,
//     auth: {
//         user: 'lelia.cartwright11@ethereal.email',
//         pass: 'NcDSYqZzHnjpkx4CYk'
//     }
// });

//   // Set up email data
//   let mailOptions = {
//     from: 'Abdullah <lelia.cartwright11@ethereal.email>',
//     to: email,
//     subject: 'Password Reset',
//     text: `To reset your password, click on the following link: http://localhost:3000/reset_password?token=${token}`,
//     html: `<p>To reset your password, click on the following link: <a href="http://localhost:3000/reset_password?token=${token}">Reset Password</a></p>`
//   };

//   // Send email
//   await transporter.sendMail(mailOptions);
// }

app.post('/api/create-checkout-session', async (req, res) => {
    console.log("Create Checkout Session Body:", JSON.stringify(req.body, null, 2));
    const { products, cartItems, address, currency = 'inr' } = req.body;

    if (!address || !address.street || !address.city || !address.postalCode) {
        return res.status(400).json({ error: 'Please provide a complete shipping address in your profile.' });
    }

    // Ensure country is a 2-letter code for Stripe
    const countryCode = (address.country && address.country.length === 2) ? address.country.toUpperCase() : (currency === 'inr' ? 'IN' : 'US');

    // Check if the currency is non-INR and the address is in India
    if (currency !== 'inr' && countryCode === 'IN') {
        return res.status(400).json({ error: 'Non-INR transactions in India should have shipping/billing address outside India.' });
    }

    const lineItems = [];
    for (const product of products) {
        const quantity = cartItems[product.id] || 0;
        if (quantity < 1) {
            continue;
        }

        const lineItem = {
            price_data: {
                currency: currency.toUpperCase(),
                product_data: {
                    name: product.name,
                },
                unit_amount: Math.round(product.new_price * 100),
            },
            quantity: quantity
        };
        lineItems.push(lineItem);
    }

    try {
        let customer;
        if (currency === 'inr') {
            // For INR transactions, the shipping address can be in India
            customer = await stripe.customers.create({
                name: `${address.firstName} ${address.lastName}`,
                address: {
                    line1: address.street,
                    city: address.city,
                    state: address.state,
                    postal_code: address.postalCode,
                    country: countryCode,
                },
                shipping: {
                    name: `${address.firstName} ${address.lastName}`,
                    address: {
                        line1: address.street,
                        city: address.city,
                        state: address.state,
                        postal_code: address.postalCode,
                        country: countryCode,
                    },
                }
            });
        } else {
            customer = await stripe.customers.create({
                name: `${address.firstName} ${address.lastName}`,
                address: {
                    line1: address.street,
                    city: address.city,
                    state: address.state,
                    postal_code: address.postalCode,
                    country: countryCode,
                },
                shipping: {
                    name: `${address.firstName} ${address.lastName}`,
                    address: {
                        line1: address.street,
                        city: address.city,
                        state: address.state,
                        postal_code: address.postalCode,
                        country: countryCode,
                    },
                }
            });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: 'http://localhost:3000/success',
            cancel_url: 'http://localhost:3000/cancel',

            shipping_options: [
                {
                    shipping_rate_data: {
                        type: 'fixed_amount',
                        fixed_amount: {
                            amount: 0,
                            currency: currency.toUpperCase(),
                        },
                        display_name: 'Free shipping',
                        delivery_estimate: {
                            minimum: {
                                unit: 'business_day',
                                value: 5,
                            },
                            maximum: {
                                unit: 'business_day',
                                value: 7,
                            },
                        },
                    },
                },
            ],
            customer: customer.id,
            currency: currency.toUpperCase(),
            payment_intent_data: {
                shipping: {
                    name: `${address.firstName} ${address.lastName}`,
                    address: {
                        line1: address.street,
                        city: address.city,
                        state: address.state,
                        postal_code: address.postalCode,
                        country: countryCode,
                    },
                },
            },
        });

        res.json({ id: session.id });
    } catch (error) {
        console.error("Stripe Session Error Details:", JSON.stringify(error, null, 2));
        res.status(500).json({ error: error.message || "Failed to create checkout session" });
    }
});

//Image Storage Engine 
const storage = multer.diskStorage({
    destination: './upload/images',
    filename: (req, file, cb) => {
        console.log(file);
        return cb(null, `${file.fieldname}_${Date.now()}${path.extname(file.originalname)}`)
    }
})


// app.post('/reset_password', async (req, res) => {
//   const token = req.query.token; // Extract token from URL query parameter
//   const { password } = req.body;

//   try {
//     // Find the user by the reset token
//     const user = await Users.findOne({ resetPasswordToken: token });

//     if (!user) {
//       return res.status(404).json({ error: 'Invalid or expired token' });
//     }

//     // Check if the token has expired
//     if (user.resetPasswordExpires < Date.now()) {
//       return res.status(400).json({ error: 'Token has expired' });
//     }

//     // Update the user's password and clear the reset token and expiry
//     user.password = password;
//     user.resetPasswordToken = undefined;
//     user.resetPasswordExpires = undefined;
//     await user.save();

//     res.json({ message: 'Password has been reset successfully' });
//   } catch (error) {
//     console.error('Error resetting password:', error);
//     res.status(500).json({ error: 'An error occurred while processing your request' });
//   }
// });


// app.post('/forgot_password', async (req, res) => {
//   const { email } = req.body;
// console.log(email);
//   try {
//   //   // Check if the email exists in the database
//     const user = await Users.findOne({ email });
//     // console.log(user);
//     if (!user) {
//       return res.status(404).json({ error: 'Email address not found' });
//     }

//   //   // Generate a password reset token (you can use libraries like crypto or jsonwebtoken)
//     const token = generatePasswordResetToken();
// console.log(token);
//   //   // Update the user document in the database with the password reset token and expiry time
//     user.resetPasswordToken = token;
//     user.resetPasswordExpires = Date.now() + 3600000; // Token expires in 1 hour
//     await user.save();

//   //   // Send the password reset email with a link containing the token
//     sendPasswordResetEmail(email, token);

//     // Respond with a success message
//     res.json({ message: 'Password reset instructions have been sent to your email address' });
//   } catch (error) {
//     console.error('Error sending password reset email:', error);
//     res.status(500).json({ error: 'An error occurred while processing your request' });
//   }
// });


const upload = multer({ storage: storage })
app.post("/upload", upload.single('product'), (req, res) => {
    res.json({
        success: 1,
        image_url: `http://localhost:4000/images/${req.file.filename}`
    })
})
app.use('/images', express.static('upload/images'));

// MiddleWare to fetch user from database
const fetchuser = async (req, res, next) => {
    const token = req.header("auth-token");
    if (!token) {
        return res.status(401).send({ errors: "Please authenticate using a valid token" });
    }
    try {
        const data = jwt.verify(token, "secret_ecom");
        req.user = data.user;
        next();
    } catch (error) {
        return res.status(401).send({ errors: "Please authenticate using a valid token" });
    }
};

app.post('/addtoorder', fetchuser, async (req, res) => {
    let userData = await Users.findOne({ _id: req.user.id });
    if (!userData) {
        return res.status(404).json({ error: "User not found" });
    }

    const { productsInCart, cartItems, itemId, qun } = req.body;

    // De-duplication: Check if an identical order was placed in the last 10 seconds
    const tenSecondsAgo = new Date(Date.now() - 10000);
    const recentOrder = await Order.findOne({
        userId: req.user.id,
        date: { $gt: tenSecondsAgo }
    });

    if (recentOrder) {
        console.log("Duplicate order attempt blocked for user:", userData.name);
        return res.json({ success: true, message: "Order already recorded recently (de-duplicated)." });
    }

    if (!productsInCart || !Array.isArray(productsInCart)) {
        return res.status(400).json({ error: "Missing or invalid productsInCart" });
    }

    // Record individual Order for Dashboard Tracking
    const orderItems = productsInCart.map(product => ({
        productId: product.id,
        name: product.name,
        price: product.new_price,
        quantity: cartItems[product.id]
    }));

    const totalAmount = orderItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    // Generate a random tracking ID (e.g., # ZMJ82D9)
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let randomId = '# ';
    for (let i = 0; i < 7; i++) {
        randomId += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    // Calculate expected arrival (7 days from now)
    const arrivalDate = new Date();
    arrivalDate.setDate(arrivalDate.getDate() + 7);
    const expectedArrival = arrivalDate.toLocaleDateString('en-GB'); // dd/mm/yyyy

    const newOrder = new Order({
        userId: req.user.id,
        userName: userData.name,
        userEmail: userData.email,
        items: orderItems,
        totalAmount: totalAmount,
        trackingId: randomId,
        expectedArrival: expectedArrival,
    });

    await newOrder.save();

    // Legacy aggregated mapping for backward compatibility
    if (itemId && Array.isArray(itemId)) {
        itemId.forEach((id, i) => {
            userData.OderData[id] = (userData.OderData[id] || 0) + qun[i];
        });
    }

    await Users.findOneAndUpdate({ _id: req.user.id }, { OderData: userData.OderData });
    res.json({ success: true, message: "Order recorded successfully" });
});

app.get('/allorders', async (req, res) => {
    try {
        const orders = await Order.find({}).sort({ date: -1 });
        res.json(orders);
    } catch (error) {
        console.error("Error fetching all orders:", error);
        res.status(500).json({ error: "Failed to fetch orders" });
    }
});

app.get("/myorders", fetchuser, async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.user.id }).sort({ date: -1 });
        res.json({ success: true, orders });
    } catch (error) {
        console.error("Error fetching my orders:", error);
        res.status(500).json({ success: false, error: "Failed to fetch orders" });
    }
});

app.post("/updateorderstatus", async (req, res) => {
    const { orderId, status } = req.body;
    try {
        await Order.findOneAndUpdate({ _id: orderId }, { status: status });
        res.json({ success: true, message: "Order status updated successfully" });
    } catch (error) {
        console.error("Error updating order status:", error);
        res.status(500).json({ success: false, error: "Failed to update status" });
    }
});
// Schema for creating user model
const Users = mongoose.model("Users", {
    name: {
        type: String,
    },
    email: {
        type: String,
        unique: true,
    },
    password: {
        type: String,
    },
    address: {
        type: Object,
        default: {}
    },
    cartData: {
        type: Object,
    },
    OderData: {
        type: Object,
    },
    date: {
        type: Date,
        default: Date.now,
    },
});

// Schema for creating Product
const Product = mongoose.model("Product", {
    id: {
        type: Number,
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    image: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    new_price: {
        type: Number
    },
    old_price: {
        type: Number
    },
    date: {
        type: Date,
        default: Date.now,
    },

    avilable: {
        type: Boolean,
        default: true,
    },
});

// Schema for creating Order detail
const Order = mongoose.model("Order", {
    userId: { type: String },
    userName: { type: String },
    userEmail: { type: String },
    items: { type: Array },
    totalAmount: { type: Number },
    status: { type: String, default: "Confirmed" },
    trackingId: { type: String },
    expectedArrival: { type: String },
    date: { type: Date, default: Date.now }
});

app.get("/getUsers", (req, res) => {
    Users.find()
        .then(users => res.json(users))
        .catch(err => res.json(err));
});


app.get("/", (req, res) => {
    res.send("Root");
});

//Create an endpoint at ip/login for login the user and giving auth-token
app.post('/login', async (req, res) => {
    console.log("Login");
    let success = false;
    let user = await Users.findOne({ email: req.body.email });
    if (user) {
        const passCompare = req.body.password === user.password;
        if (passCompare) {
            const data = {
                user: {
                    id: user._id,
                    name: user.name
                }
            }
            success = true;
            let names = user.name;
            console.log(user.id);
            console.log(user.name);
            const token = jwt.sign(data, 'secret_ecom');
            res.json({ success, token, names });
        }
        else {
            return res.status(400).json({ success: success, errors: "please try with correct email/password" })
        }
    }
    else {
        return res.status(400).json({ success: success, errors: "please try with correct email/password" })
    }
})

//Create an endpoint at ip/auth for regestring the user in data base & sending token
app.post('/signup', async (req, res) => {
    console.log("Sign Up");
    let success = false;
    let check = await Users.findOne({ email: req.body.email });
    if (check) {
        return res.status(400).json({ success: success, errors: "existing user found with this email" });
    }
    let cart = {};
    for (let i = 0; i < 300; i++) {
        cart[i] = 0;
    }
    const user = new Users({
        name: req.body.username,
        email: req.body.email,
        password: req.body.password,
        cartData: cart,
        OderData: cart,
    });
    await user.save();
    const data = {
        user: {
            id: user._id,
            name: user.name
        }
    }

    const token = jwt.sign(data, 'secret_ecom');
    success = true;
    let names = user.name;

    res.json({ success, token, names })
})

app.get("/allproducts", async (req, res) => {
    let products = await Product.find({});
    console.log("All Products");
    res.send(products);
});

app.get("/newcollections", async (req, res) => {
    let products = await Product.find({});
    let newcollection = products.slice(1).slice(-4);
    console.log("New Collections");
    res.send(newcollection);
});

app.get("/smartwatchs", async (req, res) => {
    let products = await Product.find({ category: "smartwatch" });
    let popular_in_smartwatch = products.slice(0, 4);
    console.log("Popular In smartwatch");
    res.send(popular_in_smartwatch);
});

//Create an endpoint for saving the product in cart
app.post('/addtocart', fetchuser, async (req, res) => {
    console.log("Add Cart");
    let userData = await Users.findOne({ _id: req.user.id });
    if (!userData) {
        return res.status(404).send("User not found");
    }
    userData.cartData[req.body.itemId] += 1;
    await Users.findOneAndUpdate({ _id: req.user.id }, { cartData: userData.cartData });
    res.send("Added")
})


//Create an endpoint for saving the product in cart
app.post('/removefromcart', fetchuser, async (req, res) => {
    console.log("Remove Cart");
    let userData = await Users.findOne({ _id: req.user.id });
    if (!userData) {
        return res.status(404).send("User not found");
    }
    if (userData.cartData[req.body.itemId] != 0) {
        userData.cartData[req.body.itemId] -= 1;
    }
    await Users.findOneAndUpdate({ _id: req.user.id }, { cartData: userData.cartData });
    res.send("Removed");
})

//Create an endpoint for clearing the product from cart
app.post('/clearcart', fetchuser, async (req, res) => {
    console.log("Clear Cart");
    let cart = {};
    for (let i = 0; i < 300; i++) {
        cart[i] = 0;
    }
    await Users.findOneAndUpdate({ _id: req.user.id }, { cartData: cart });
    res.send("Cleared");
})

//Create an endpoint for saving the product in cart
app.post('/getcart', fetchuser, async (req, res) => {
    console.log("Get Cart");
    let userData = await Users.findOne({ _id: req.user.id });
    if (!userData) {
        return res.status(404).json({ error: "User not found" });
    }
    res.json(userData.cartData);

})
app.post('/getorder', fetchuser, async (req, res) => {
    console.log("Get Order");
    let userData = await Users.findOne({ _id: req.user.id });
    if (!userData) {
        return res.status(404).json({ error: "User not found" });
    }
    res.json(userData.OderData);

})

// Save address for a user
app.post('/saveaddress', fetchuser, async (req, res) => {
    console.log("Save Address");
    try {
        const { address } = req.body;
        let userData = await Users.findOne({ _id: req.user.id });
        if (!userData) {
            return res.status(404).json({ error: "User not found" });
        }
        userData.address = address;
        await Users.findOneAndUpdate({ _id: req.user.id }, { address: userData.address });
        res.json({ success: true, message: "Address saved successfully" });
    } catch (error) {
        res.status(500).json({ error: "Server error saving address" });
    }
});

// Get address for a user
app.get('/getaddress', fetchuser, async (req, res) => {
    console.log("Get Address");
    try {
        let userData = await Users.findOne({ _id: req.user.id });
        if (!userData) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json({ success: true, address: userData.address || null });
    } catch (error) {
        res.status(500).json({ error: "Server error fetching address" });
    }
});

app.post("/addproduct", async (req, res) => {
    let products = await Product.find({});
    let id;
    if (products.length > 0) {
        let last_product_array = products.slice(-1);
        let last_product = last_product_array[0];
        id = last_product.id + 1;
    }
    else { id = 1; }
    const product = new Product({
        id: id,
        name: req.body.name,
        image: req.body.image,
        category: req.body.category,
        new_price: req.body.new_price,
        old_price: req.body.old_price,
    });
    console.log(product);
    await product.save();
    console.log("Saved");
    res.json({ success: true, name: req.body.name })
});

app.post("/removeproduct", async (req, res) => {
    const product = await Product.findOneAndDelete({ id: req.body.id });
    console.log("Removed");
    res.json({ success: true, name: req.body.name })
});


app.post("/removeuser", async (req, res) => {
    const users = await Users.findOneAndDelete({ email: req.body.email });
    console.log("Removed user");
    res.json({ success: true, name: req.body.name })
});

app.post("/updateproduct", async (req, res) => {
    const { id, name, image, category, new_price, old_price } = req.body;
    try {
        const product = await Product.findOneAndUpdate(
            { id: id },
            { name, image, category, new_price, old_price },
            { new: true }
        );
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }
        console.log("Updated Product");
        res.json({ success: true, name: name });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error updating product" });
    }
});

app.post("/updateuser", async (req, res) => {
    const { email, name } = req.body;
    try {
        const user = await Users.findOneAndUpdate(
            { email: email },
            { name: name },
            { new: true }
        );
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        console.log("Updated User");
        res.json({ success: true, name: name });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error updating user" });
    }
});

app.listen(port, (error) => {
    if (!error) console.log("Server Running on port " + port);
    else console.log("Error : ", error);
});
