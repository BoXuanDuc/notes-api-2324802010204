
require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./db');

const PORT = process.env.PORT || 3000;

connectDB(process.env.MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API dang chay tai cong ${PORT}`);
    });
  })
  .catch((err) => {
    console.error(
      'Khong ket noi duoc co so du lieu:',
      err.message
    );

    process.exit(1);
  });
async function startServer() {
  try {
    await connectDB(process.env.MONGODB_URI);

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server đang chạy tại cổng ${PORT}`);
    });
  } catch (err) {
    console.error('Không thể khởi động server:', err.message);
    process.exit(1);
  }
}

startServer();