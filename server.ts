import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AuthController,
  MenuController,
  ReservationController,
  StudentController,
  authMiddleware,
  adminOnly
} from './src/core/adapters/controllers';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // OWASP protection: Prevent parameter pollution & large payloads (DoS)
  app.use(express.json({ limit: '20kb' }));
  app.use(express.urlencoded({ extended: true, limit: '20kb' }));

  // CORS Headers
  app.use((req, res, next) => {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // -----------------------------------------
  // Auth API
  // -----------------------------------------
  app.post('/api/auth/register', AuthController.register);
  app.post('/api/auth/login', AuthController.login);
  app.get('/api/auth/me', authMiddleware as any, AuthController.getMe as any);

  // -----------------------------------------
  // Menu/Food API
  // -----------------------------------------
  app.get('/api/menu', MenuController.getMenu);
  app.post('/api/menu', authMiddleware as any, adminOnly as any, MenuController.addMenuItem as any);
  app.put('/api/menu/:id', authMiddleware as any, adminOnly as any, MenuController.updateMenuItem as any);
  app.delete('/api/menu/:id', authMiddleware as any, adminOnly as any, MenuController.deleteMenuItem as any);

  // -----------------------------------------
  // Reservation API
  // -----------------------------------------
  app.post('/api/reservations/place', authMiddleware as any, ReservationController.placeReservation as any);
  app.post('/api/reservations/cancel/:id', authMiddleware as any, ReservationController.cancelReservation as any);
  app.get('/api/reservations/my', authMiddleware as any, ReservationController.getMyReservations as any);
  app.post('/api/reservations/claim/:id', authMiddleware as any, adminOnly as any, ReservationController.claimReservation as any);
  app.get('/api/reservations/all', authMiddleware as any, adminOnly as any, ReservationController.getAllReservations as any);

  // -----------------------------------------
  // Students & Financials Counter
  // -----------------------------------------
  app.post('/api/students/topup', authMiddleware as any, StudentController.topUp as any);
  app.get('/api/students/all', authMiddleware as any, adminOnly as any, StudentController.listAllStudents as any);

  // -----------------------------------------
  // Vite Middleware or Static Assets fallback
  // -----------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Standard react SPA routing fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[CAA-NHS Food Reserve] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server boot failure:', err);
});
