import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = Number(process.env.PORT || 5000);

const startServer = async () => {
  try {
    console.log("Starting PeopleDesk backend...");

    console.log("Connecting to Amazon RDS...");

    await connectDB();

    console.log("Database connection successful");

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log("==============================");

      console.log("PeopleDesk backend started");

      console.log(`Server running on port ${PORT}`);

      console.log(`Health: http://localhost:${PORT}/api/health`);

      console.log("==============================");
    });

    server.on("error", (error) => {
      console.error("Server error:", error.message);
      console.error("Error code:", error.code);
      process.exit(1);
    });
  } catch (error) {
    console.error("==============================");

    console.error("SERVER STARTUP FAILED");

    console.error("Error name:", error.name);
    console.error("Error code:", error.code);
    console.error("Error message:", error.message);

    console.error("==============================");

    process.exit(1);
  }
};

startServer();
