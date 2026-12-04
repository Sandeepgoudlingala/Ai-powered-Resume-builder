import app from '../src/app.js';
import connectDB from '../src/config/db.config.js';

export default async function handler(req, res) {
  try {
    await connectDB();
    app(req, res);
  } catch (error) {
    console.error('Serverless request failed:', error.message);
    res.status(500).json({
      success: false,
      message: 'The service is temporarily unavailable.',
    });
  }
}
