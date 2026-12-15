import "dotenv/config";
import app from "./app.js";
import { testConnection } from "./config/db.js";
const port = Number(process.env.PORT || 5000);
try { await testConnection(); app.listen(port, () => console.log(`PeopleDesk API listening on ${port}`)); }
catch (err) { console.error("Database connection failed:", err.message); process.exit(1); }
