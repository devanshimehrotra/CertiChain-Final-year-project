import app from "./app.js";
import connectDB from "./config/database.js";
import config from "./config/config.js";

const port = process.env.PORT || config.PORT || 4000;

async function startServer() {
  try {
    await connectDB();
    app.listen(port, () => {
      console.log(`App running on port ${port}...`);
    });
  } catch (err) {
    console.error(
      "Failed to start server due to database connection error:",
      err.message,
    );
    process.exit(1);
  }
}

startServer();
