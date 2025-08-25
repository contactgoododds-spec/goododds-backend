const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const emailjs = require('@emailjs/nodejs');

const router = express.Router();

// Rate limiting for contact form
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: {
    error: 'Too many contact form submissions from this IP',
    retryAfter: 'Please try again in 1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Input validation
const validateContactForm = [
  body('user_name').trim().isLength({ min: 2, max: 100 }).escape(),
  body('user_email').isEmail().normalizeEmail(),
  body('message').trim().isLength({ min: 10, max: 1000 }).escape()
];

// Contact endpoint
router.post('/contact', contactLimiter, validateContactForm, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { user_name, user_email, message } = req.body;

    console.log(`📧 Contact form submission from: ${user_email}`);

    const emailResponse = await emailjs.send(
      process.env.EMAILJS_SERVICE_ID,
      process.env.EMAILJS_TEMPLATE_ID,
      {
        user_name,
        user_email,
        message,
        to_email: process.env.CONTACT_EMAIL,
        reply_to: user_email,
        timestamp: new Date().toLocaleString('en-GB')
      },
      {
        publicKey: process.env.EMAILJS_PUBLIC_KEY,
        privateKey: process.env.EMAILJS_PRIVATE_KEY
      }
    );

    console.log('✅ Email sent successfully:', emailResponse.status);

    res.json({ 
      success: true, 
      message: 'Thank you for your message! We\'ll get back to you soon.' 
    });

  } catch (error) {
    console.error('❌ Contact form error:', error);
    res.status(500).json({ 
      error: 'Failed to send message', 
      message: 'Please try again later.' 
    });
  }
});

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ 
    message: 'Contact API is working!',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;