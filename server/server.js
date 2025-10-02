const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");
const crypto = require("crypto");
const oracledb = require("oracledb");

// Initialize Oracle Client for Thick mode (required for Oracle 11g)
oracledb.initOracleClient({ libDir: "C:\\oracle\\instantclient_19_28" });

// Database configuration
const dbConfig = {
  user: "system",
  password: "a12345",
  connectString: "localhost:1521/XE",
};

// Create HTTP server
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Set CORS headers if needed
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Cookie");

  if (method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Serve static files
  if (pathname.startsWith("/public/")) {
    const filePath = path.join(__dirname, "..", pathname);
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("File not found");
      } else {
        const ext = path.extname(filePath);
        const contentType =
          {
            ".html": "text/html",
            ".css": "text/css",
            ".js": "application/javascript",
            ".png": "image/png",
            ".jpg": "image/jpeg",
          }[ext] || "text/plain";
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
      }
    });
    return;
  }

  // Parse request body for POST/PUT
  let body = "";
  req.on("data", (chunk) => {
    body += chunk.toString();
  });

  req.on("end", async () => {
    try {
      const data = body ? JSON.parse(body) : {};

      // Route handling
      if (pathname === "/" && method === "GET") {
        serveFile(res, "../public/index.html");
      } else if (pathname === "/login" && method === "GET") {
        serveFile(res, "../public/login.html");
      } else if (pathname === "/signup" && method === "GET") {
        serveFile(res, "../public/signup.html");
      } else if (pathname === "/dashboard" && method === "GET") {
        // Check session
        const user = await getUserFromSession(req);
        if (!user || user.role !== "customer") {
          res.writeHead(302, { Location: "/login" });
          res.end();
          return;
        }
        serveFile(res, "../public/dashboard.html");
      } else if (pathname === "/admin/login" && method === "GET") {
        serveFile(res, "../public/admin-login.html");
      } else if (pathname === "/admin" && method === "GET") {
        const user = await getUserFromSession(req);
        if (!user || user.role !== "admin") {
          res.writeHead(302, { Location: "/admin/login" });
          res.end();
          return;
        }
        serveFile(res, "../public/admin-dashboard.html");
      } else if (pathname === "/api/login" && method === "POST") {
        await handleLogin(res, data);
      } else if (pathname === "/api/signup" && method === "POST") {
        await handleSignup(res, data);
      } else if (pathname === "/api/logout" && method === "POST") {
        await handleLogout(res, req);
      } else if (pathname === "/api/admin/customers" && method === "GET") {
        await handleGetCustomers(res, req);
      } else if (pathname === "/api/admin/customers" && method === "POST") {
        await handleAddCustomer(res, data, req);
      } else if (
        pathname.match(/^\/api\/admin\/customers\/\d+$/) &&
        method === "PUT"
      ) {
        const id = pathname.split("/").pop();
        await handleUpdateCustomer(res, id, data, req);
      } else if (
        pathname.match(/^\/api\/admin\/customers\/\d+$/) &&
        method === "DELETE"
      ) {
        const id = pathname.split("/").pop();
        await handleDeleteCustomer(res, id, req);
      } else if (pathname === "/api/admin/meters" && method === "GET") {
        await handleGetMeters(res, req);
      } else if (pathname === "/api/admin/meters" && method === "POST") {
        await handleAddMeter(res, data, req);
      } else if (
        pathname.match(/^\/api\/admin\/meters\/\d+$/) &&
        method === "PUT"
      ) {
        const id = pathname.split("/").pop();
        await handleUpdateMeter(res, id, data, req);
      } else if (
        pathname.match(/^\/api\/admin\/meters\/\d+$/) &&
        method === "DELETE"
      ) {
        const id = pathname.split("/").pop();
        await handleDeleteMeter(res, id, req);
      } else if (pathname === "/api/admin/bills" && method === "GET") {
        await handleGetBills(res, req);
      } else if (pathname === "/api/admin/bills" && method === "POST") {
        await handleGenerateBill(res, data, req);
      } else if (pathname === "/api/customer/bills" && method === "GET") {
        await handleGetCustomerBills(res, req);
      } else if (pathname === "/api/customer/pay" && method === "POST") {
        await handlePayBill(res, data, req);
      } else {
        // Add more routes here
        res.writeHead(404);
        res.end("Not Found");
      }
    } catch (err) {
      console.error(err);
      res.writeHead(500);
      res.end("Internal Server Error");
    }
  });
});

// Helper function to serve files
function serveFile(res, filePath) {
  const fullPath = path.join(__dirname, filePath);
  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("File not found");
    } else {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(data);
    }
  });
}

// Session management
async function getUserFromSession(req) {
  const cookies = parseCookies(req);
  const token = cookies.session_token;
  if (!token) return null;

  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(
      `SELECT u.id, u.email, u.role, u.name FROM powerpay_sessions s JOIN powerpay_users u ON s.user_id = u.id WHERE s.session_token = :token AND s.expiry > SYSTIMESTAMP`,
      { token }
    );
    return result.rows[0]
      ? {
          id: result.rows[0][0],
          email: result.rows[0][1],
          role: result.rows[0][2],
          name: result.rows[0][3],
        }
      : null;
  } catch (err) {
    console.error(err);
    return null;
  } finally {
    if (connection) await connection.close();
  }
}

function parseCookies(req) {
  const cookies = {};
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    cookieHeader.split(";").forEach((cookie) => {
      const [name, value] = cookie.trim().split("=");
      cookies[name] = value;
    });
  }
  return cookies;
}

// Auth handlers
async function handleLogin(res, data) {
  const { email, password } = data;
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(
      `SELECT id, password_hash, salt, role, name FROM powerpay_users WHERE email = :email`,
      { email }
    );
    if (result.rows.length === 0) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: "Invalid credentials" }));
      return;
    }
    const [id, hash, salt, role, name] = result.rows[0];
    const inputHash = crypto
      .createHash("sha256")
      .update(password + salt)
      .digest("hex");
    if (inputHash !== hash) {
      res.writeHead(401);
      res.end(JSON.stringify({ error: "Invalid credentials" }));
      return;
    }
    // Generate session token
    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    await connection.execute(
      `INSERT INTO powerpay_sessions (session_token, user_id, expiry) VALUES (:token, :user_id, :expiry)`,
      { token, user_id: id, expiry }
    );
    await connection.commit();
    res.setHeader(
      "Set-Cookie",
      `session_token=${token}; HttpOnly; Secure; Path=/; Max-Age=86400`
    );
    res.writeHead(200);
    res.end(JSON.stringify({ success: true, role, name, email }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleSignup(res, data) {
  const { email, password, name, contact, address } = data;
  const validRole = "customer"; // Default to customer for regular signups

  // Basic validation
  if (!email || !password || !name) {
    res.writeHead(400);
    res.end(
      JSON.stringify({ error: "Email, password, and name are required" })
    );
    return;
  }

  const salt = crypto.randomBytes(32).toString("hex");
  const hash = crypto
    .createHash("sha256")
    .update(password + salt)
    .digest("hex");
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);

    // Check if email already exists
    const checkResult = await connection.execute(
      `SELECT id FROM powerpay_users WHERE email = :email`,
      { email }
    );
    if (checkResult.rows.length > 0) {
      res.writeHead(409);
      res.end(JSON.stringify({ error: "Email already exists" }));
      return;
    }

    await connection.execute(
      `INSERT INTO powerpay_users (email, password_hash, salt, role, name, contact, address) VALUES (:email, :hash, :salt, :role, :name, :contact, :address)`,
      { email, hash, salt, role: validRole, name, contact, address }
    );
    await connection.commit();
    res.writeHead(201);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    if (err.errorNum === 1) {
      // ORA-00001: unique constraint violated
      res.writeHead(409);
      res.end(JSON.stringify({ error: "Email already exists" }));
    } else {
      res.writeHead(500);
      res.end(JSON.stringify({ error: "Server error" }));
    }
  } finally {
    if (connection) await connection.close();
  }
}

async function handleLogout(res, req) {
  const cookies = parseCookies(req);
  const token = cookies.session_token;
  if (token) {
    let connection;
    try {
      connection = await oracledb.getConnection(dbConfig);
      await connection.execute(
        `DELETE FROM powerpay_sessions WHERE session_token = :token`,
        { token }
      );
      await connection.commit();
    } catch (err) {
      console.error(err);
    } finally {
      if (connection) await connection.close();
    }
  }
  res.setHeader(
    "Set-Cookie",
    "session_token=; HttpOnly; Secure; Path=/; Max-Age=0"
  );
  res.writeHead(200);
  res.end(JSON.stringify({ success: true }));
}

// Admin customer management
async function handleGetCustomers(res, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(
      `SELECT id, name, email, contact, address FROM powerpay_users WHERE role = 'customer'`
    );
    res.writeHead(200);
    res.end(
      JSON.stringify(
        result.rows.map((row) => ({
          id: row[0],
          name: row[1],
          email: row[2],
          contact: row[3],
          address: row[4],
        }))
      )
    );
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleAddCustomer(res, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { name, email, contact, address } = data;
  const salt = crypto.randomBytes(32).toString("hex");
  const hash = crypto
    .createHash("sha256")
    .update("defaultpassword" + salt)
    .digest("hex"); // Default password
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `INSERT INTO powerpay_users (email, password_hash, salt, role, name, contact, address) VALUES (:email, :hash, :salt, 'customer', :name, :contact, :address)`,
      { email, hash, salt, name, contact, address }
    );
    await connection.commit();
    res.writeHead(201);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleUpdateCustomer(res, id, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { name, email, contact, address } = data;
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `UPDATE powerpay_users SET name = :name, email = :email, contact = :contact, address = :address WHERE id = :id AND role = 'customer'`,
      { name, email, contact, address, id }
    );
    await connection.commit();
    res.writeHead(200);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleDeleteCustomer(res, id, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `DELETE FROM powerpay_users WHERE id = :id AND role = 'customer'`,
      { id }
    );
    await connection.commit();
    res.writeHead(200);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

// Admin meter management
async function handleGetMeters(res, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(`
      SELECT m.id, m.meter_id, m.customer_id, m.type, m.installation_date, u.name as customer_name
      FROM powerpay_meters m LEFT JOIN powerpay_users u ON m.customer_id = u.id
    `);
    res.writeHead(200);
    res.end(
      JSON.stringify(
        result.rows.map((row) => ({
          id: row[0],
          meter_id: row[1],
          customer_id: row[2],
          type: row[3],
          installation_date: row[4],
          customer_name: row[5],
        }))
      )
    );
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleAddMeter(res, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { customer_id, type, installation_date } = data;
  const customerIdNum = customer_id ? Number(customer_id) : null;
  const meter_id = "METER" + Date.now() + Math.floor(Math.random() * 1000);
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `INSERT INTO powerpay_meters (meter_id, customer_id, type, installation_date) VALUES (:meter_id, :customer_id, :type, TO_DATE(:install_date, 'YYYY-MM-DD'))`,
      {
        meter_id,
        customer_id: customerIdNum,
        type,
        install_date: installation_date,
      }
    );
    await connection.commit();
    res.writeHead(201);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleUpdateMeter(res, id, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { meter_id, customer_id, type, installation_date } = data;
  const customerIdNum = customer_id ? Number(customer_id) : null;
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `UPDATE powerpay_meters SET meter_id = :meter_id, customer_id = :customer_id, type = :type, installation_date = TO_DATE(:install_date, 'YYYY-MM-DD') WHERE id = :id`,
      {
        meter_id,
        customer_id: customerIdNum,
        type,
        install_date: installation_date,
        id,
      }
    );
    await connection.commit();
    res.writeHead(200);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleDeleteMeter(res, id, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    await connection.execute(`DELETE FROM powerpay_meters WHERE id = :id`, {
      id,
    });
    await connection.commit();
    res.writeHead(200);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

// Billing system
function calculateBill(units) {
  let slab0_100 = 0,
    slab101_200 = 0,
    slab201_300 = 0,
    slab301_plus = 0;
  let remaining = units;
  if (remaining > 300) {
    slab301_plus = (remaining - 300) * 8.5;
    remaining = 300;
  }
  if (remaining > 200) {
    slab201_300 = (remaining - 200) * 6;
    remaining = 200;
  }
  if (remaining > 100) {
    slab101_200 = (remaining - 100) * 4.5;
    remaining = 100;
  }
  slab0_100 = remaining * 3;
  const subtotal = slab0_100 + slab101_200 + slab201_300 + slab301_plus;
  const fixed = 50;
  const vat = (subtotal + fixed) * 0.05;
  const total = subtotal + fixed + vat;
  return {
    slab0_100,
    slab101_200,
    slab201_300,
    slab301_plus,
    subtotal,
    vat,
    total,
  };
}

async function handleGetBills(res, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(`
      SELECT b.id, b.customer_id, b.meter_id, b.month_year, b.units_consumed, b.total_amount, b.status, u.name as customer_name
      FROM powerpay_bills b JOIN powerpay_users u ON b.customer_id = u.id
    `);
    res.writeHead(200);
    res.end(
      JSON.stringify(
        result.rows.map((row) => ({
          id: row[0],
          customer_id: row[1],
          meter_id: row[2],
          month_year: row[3],
          units_consumed: row[4],
          total_amount: row[5],
          status: row[6],
          customer_name: row[7],
        }))
      )
    );
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleGenerateBill(res, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "admin") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { customer_id, meter_id, month_year, units_consumed } = data;
  const customerIdNum = Number(customer_id);
  const meterIdStr = meter_id;
  let unitsNum = parseFloat(units_consumed);
  if (isNaN(unitsNum)) unitsNum = 0;
  const calc = calculateBill(unitsNum);

  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    console.log("Database connection established for bill generation");

    // Get the meter database id from meter_id string
    const meterResult = await connection.execute(
      `SELECT id FROM powerpay_meters WHERE meter_id = :meter_id`,
      { meter_id: meterIdStr }
    );
    if (meterResult.rows.length === 0) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "Invalid meter ID" }));
      return;
    }
    const meterDbId = meterResult.rows[0][0];
    await connection.execute(
      `INSERT INTO powerpay_bills (customer_id, meter_id, month_year, units_consumed, fixed_charge, slab_0_100, slab_101_200, slab_201_300, slab_301_plus, subtotal, vat_tax, total_amount)
       VALUES (:customer_id, :meter_id, :month_year, :units, 50, :s0, :s1, :s2, :s3, :sub, :vat, :total_amount)`,
      {
        customer_id: customerIdNum,
        meter_id: meterDbId,
        month_year,
        units: unitsNum,
        s0: calc.slab0_100,
        s1: calc.slab101_200,
        s2: calc.slab201_300,
        s3: calc.slab301_plus,
        sub: calc.subtotal,
        vat: calc.vat,
        total_amount: calc.total,
      }
    );
    await connection.commit();
    res.writeHead(201);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handleGetCustomerBills(res, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "customer") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(
      `SELECT id, meter_id, month_year, units_consumed, total_amount, status FROM powerpay_bills WHERE customer_id = :id ORDER BY month_year DESC`,
      { id: user.id }
    );
    res.writeHead(200);
    res.end(
      JSON.stringify(
        result.rows.map((row) => ({
          id: row[0],
          meter_id: row[1],
          month_year: row[2],
          units_consumed: row[3],
          total_amount: row[4],
          status: row[5],
        }))
      )
    );
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

async function handlePayBill(res, data, req) {
  const user = await getUserFromSession(req);
  if (!user || user.role !== "customer") {
    res.writeHead(403);
    res.end(JSON.stringify({ error: "Forbidden" }));
    return;
  }
  const { bill_id } = data;
  const billIdNum = Number(bill_id);
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    // Check if bill belongs to user and is unpaid
    const billResult = await connection.execute(
      `SELECT total_amount FROM powerpay_bills WHERE id = :id AND customer_id = :customer_id AND status = 'unpaid'`,
      { id: billIdNum, customer_id: user.id }
    );
    if (billResult.rows.length === 0) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "Invalid bill" }));
      return;
    }
    const amount = billResult.rows[0][0];
    // Mark as paid
    await connection.execute(
      `UPDATE powerpay_bills SET status = 'paid' WHERE id = :id`,
      { id: billIdNum }
    );
    // Insert payment
    await connection.execute(
      `INSERT INTO powerpay_payments (bill_id, amount) VALUES (:bill_id, :amount)`,
      { bill_id: billIdNum, amount }
    );
    await connection.commit();
    res.writeHead(200);
    res.end(JSON.stringify({ success: true }));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end(JSON.stringify({ error: "Server error" }));
  } finally {
    if (connection) await connection.close();
  }
}

// Start server
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
