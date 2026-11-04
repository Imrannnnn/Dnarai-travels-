import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import { connectDb } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import passengerRoutes from './routes/passengers.routes.js';
import bookingRoutes from './routes/bookings.routes.js';
import notificationRoutes from './routes/notifications.routes.js';
import portalRoutes from './routes/portal.routes.js';
import agencyRoutes from './routes/agency.routes.js';
import blogRoutes from './routes/blog.routes.js';
import timeRoutes from './routes/time.routes.js';
import invoiceRoutes from './routes/invoices.routes.js';
import quotationRoutes from './routes/quotation.routes.js';
import seoRoutes from './routes/seo.routes.js';
import scheduleRoutes from './routes/schedules.routes.js';
import dutyRoutes from './routes/duties.routes.js';
import travelCardRoutes from './routes/travelCard.routes.js';


import { startSchedulers } from './jobs/scheduler.js';
import { getTransporter } from './services/EmailService.js';
import { AgendaService } from './services/AgendaService.js';

dotenv.config();

const app = express();

app.use(helmet());

// ---------- CORS Setup ----------
const allowedOrigins = [
  'http://localhost:5173',                  // local dev
  "https://dnaraitravels.com",             //production 
  "https://www.dnaraitravels.com"           //alternate production
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true); // allow non-browser requests (Postman, cron jobs)
    if (!allowedOrigins.includes(origin)) {
      return callback(new Error(`CORS policy: Origin ${origin} not allowed`), false);
    }
    return callback(null, true);
  },
  credentials: true
}));
// --------------------------------


// Trust the first proxy (Netlify)
app.set('trust proxy', 1);

app.use(express.json({ limit: '50mb' }));
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
}));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/passengers', passengerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/agency', agencyRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/time', timeRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/duties', dutyRoutes);
app.use('/api/travel-cards', travelCardRoutes);
app.use('/', seoRoutes);



app.use(errorHandler);

async function main() {
  try {
    await connectDb();
    
    // Initialize & start Agenda job queue
    await AgendaService.start();
    // Run self-healing sync for future bookings
    await AgendaService.syncFutureBookingsJobs();

    startSchedulers();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`[backend] SUCCESS: Server is running on port ${PORT}`);
    });
  } catch (err) {
    if (err.name === 'MongooseServerSelectionError') {
      console.error('\n[backend] FATAL ERROR: Could not connect to MongoDB Atlas.');
      console.error('[backend] REASON: ReplicaSetNoPrimary. This usually means your IP is not whitelisted in Atlas.');
      console.error('[backend] ACTION: Please go to MongoDB Atlas -> Network Access -> Add Current IP Address.\n');
    } else {
      console.error('[backend] fatal error during startup', err);
    }
    process.exit(1);
  }
}


app.get("/test-email", async (req, res) => {
  try {
    const transporter = getTransporter();
    if (!transporter) return res.status(500).send("Transporter not configured");

    const info = await transporter.sendMail({
      from: process.env.EMAIL,
      to: "imrannasiruofficial@gmail.com",
      subject: "SMTP Test Success 🚀",
      text: "If you got this, email system is working perfectly."
    });

    console.log("EMAIL SENT SUCCESSFULLY", info);
    res.send({ message: "Email sent", info });
  } catch (err) {
    console.log("EMAIL FAILED:", err);
    res.status(500).send(err.message);
  }
});

main();
