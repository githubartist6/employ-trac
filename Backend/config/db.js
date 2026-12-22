const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`Database Connected: ${conn.connection.host}`);
  } catch (error) {
    console.log("MongoDB connection failed", error.message);
    process.exit(1);
  }
};

const isConnected = () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  } else {
    return false;
  }
};

module.exports = { connectDB, isConnected };
