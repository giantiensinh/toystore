/**
 * Mock Server Entry Point
 * Chạy: npm run dev:mock
 */
import 'dotenv/config';
import app from './app-mock';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🚀 ToyStore Mock Server running on port ${PORT}`);
  console.log(`🔗 Health: http://localhost:${PORT}/health`);
  console.log(`🔗 API:    http://localhost:${PORT}/api/v1`);
  console.log(`\n📋 Tài khoản mặc định:`);
  console.log(`   Admin: admin@toystore.com / admin123`);
  console.log(`   User:  user@toystore.com  / user123`);
});
