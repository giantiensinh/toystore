import app from './app';
import { env } from './config/env';

const PORT = env.PORT;

// Lắng nghe trên 0.0.0.0 để cho phép kết nối từ các thiết bị khác trong mạng
// (điện thoại thật, emulator, v.v.)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 ToyStore API Server is running on port ${PORT}`);
  console.log(`📝 Environment: ${env.NODE_ENV}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 API v1: http://localhost:${PORT}/api/v1`);
  console.log(`📱 Để kết nối từ điện thoại thật, dùng IP máy tính thay vì localhost`);
  console.log(`   Ví dụ: http://192.168.1.100:${PORT}/api/v1`);
});
