require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.static('public'));
app.use(express.json());
app.use(session({
    secret: 'secret',
    resave: false,
    saveUninitialized: false
}));

// Better Database Connection Logging
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/simple_auth')
  .then(() => console.log('✅ MongoDB connected SUCCESSFULLY'))
  .catch(err => {
      console.error('❌ MongoDB CONNECTION FAILED:', err.message);
      console.error('   -> Is MongoDB running?');
  });

const User = mongoose.model('User', new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}));

//app.get('/', (req, res) => res.send('Server is working'));

// DEBUG SIGNUP ROUTE
app.post('/signup', async (req, res) => {
    try {
        console.log("Attempting to register:", req.body);
        
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).send('ERROR: Missing email or password');
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await User.create({ email, password: hashedPassword });
        
        console.log("User created successfully!");
        res.status(201).send('User registered');
    } catch (err) {
        // SEND THE REAL ERROR TO THE USER
        console.error("REGISTRATION ERROR:", err.message);
        
        if (err.code === 11000) {
            return res.status(400).send('ERROR: This email is ALREADY USED. Try a different one.');
        }
        
        res.status(500).send('DATABASE ERROR: ' + err.message);
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).send('Invalid credentials');
        }
        req.session.userId = user._id;
        res.send('Logged in successfully');
    } catch (err) { res.status(500).send('Server error: ' + err.message); }
});

app.listen(3000, () => console.log('🚀 Server running on http://localhost:3000'));