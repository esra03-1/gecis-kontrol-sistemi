const mongoose = require("mongoose");

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (mongoose.connection.readyState === 2 && connectionPromise) return connectionPromise;

  connectionPromise = mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    const connection = await connectionPromise;

    console.log(`MongoDB bağlantısı başarılı: ${connection.connection.host}`);
    return connection.connection;
  } catch (error) {
    connectionPromise = null;
    console.error(`MongoDB bağlantı hatası: ${error.message}`);
    throw error;
  }
};

module.exports = connectDB;
