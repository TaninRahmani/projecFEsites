const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
const session = require("express-session");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

const PUBLIC_DIR =
  process.env.PUBLIC_DIR ||
  (fs.existsSync("/var/www/html/public")
    ? "/var/www/html/public"
    : path.join(__dirname));

const PRIVATE_DIR =
  process.env.PRIVATE_DIR ||
  (fs.existsSync("/var/www/html/private")
    ? "/var/www/html/private"
    : path.join(__dirname));

const NOWPAYMENTS_IPN_SECRET =
  process.env.NOWPAYMENTS_IPN_SECRET || "Bhr57cGKgJ0Gu18zz9aaI9TqSmr4FMNY";

const DEPOSIT_IIDS = {
  "5921016536": 500,
  "5158719932": 100
};

const REFERRAL_BONUS_BY_DEPOSIT = {
  100: 50,
  500: 100
};

const PRIVATE_PAGES = {
  ballance: "ballance.html",
  paste: "paste.html",
  deposit: "deposit.html"
};

const PUBLIC_HTML = ["index.html", "signup.html"];

app.set("trust proxy", 1);

app.use(cors({ origin: true, credentials: true }));

app.post(
  "/webhook/nowpayments",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const sig = req.headers["x-nowpayments-sig"];
    if (!sig) {
      return res.status(400).send("Missing signature");
    }

    let payload;
    try {
      payload = JSON.parse(req.body.toString("utf8"));
    } catch (e) {
      return res.status(400).send("Invalid JSON");
    }

    const sorted = sortObjectKeys(payload);
    const expected = crypto
      .createHmac("sha512", NOWPAYMENTS_IPN_SECRET)
      .update(JSON.stringify(sorted))
      .digest("hex");

    if (expected !== sig) {
      console.log("IPN signature mismatch");
      return res.status(401).send("Invalid signature");
    }

    const status = (payload.payment_status || "").toLowerCase();
    if (status !== "finished" && status !== "confirmed") {
      return res.json({ ok: true, ignored: true });
    }

    const paymentId = String(
      payload.payment_id || payload.id || payload.invoice_id || ""
    );
    const invoiceIid = String(
      payload.invoice_id || payload.order_id || payload.iid || ""
    );

    if (!paymentId) {
      return res.status(400).json({ message: "Missing payment id" });
    }

    db.query(
      "SELECT id FROM processed_payments WHERE payment_id = ?",
      [paymentId],
      (err, existing) => {
        if (err) {
          console.log("processed_payments check error:", err);
          return res.status(500).send("DB error");
        }
        if (existing.length > 0) {
          return res.json({ ok: true, duplicate: true });
        }

        const amountFromMap = DEPOSIT_IIDS[invoiceIid];
        const creditAmount =
          amountFromMap != null
            ? amountFromMap
            : Number(payload.price_amount || payload.pay_amount || 0);

        db.query(
          `SELECT id, user_id, amount FROM pending_deposits
           WHERE invoice_iid = ? AND status = 'pending'
           ORDER BY id DESC LIMIT 1`,
          [invoiceIid],
          (err2, rows) => {
            if (err2) {
              console.log("pending_deposits lookup error:", err2);
              return res.status(500).send("DB error");
            }

            let userId = null;
            let amount = creditAmount;

            if (rows.length > 0) {
              userId = rows[0].user_id;
              amount = Number(rows[0].amount) || creditAmount;
            }

            if (!userId) {
              console.log("No pending deposit for invoice", invoiceIid);
              return res.json({ ok: true, unmatched: true });
            }

            db.beginTransaction((txErr) => {
              if (txErr) return res.status(500).send("DB error");

              db.query(
                "INSERT INTO processed_payments (payment_id, user_id, amount) VALUES (?, ?, ?)",
                [paymentId, userId, amount],
                (insErr) => {
                  if (insErr) {
                    return db.rollback(() => {
                      if (insErr.code === "ER_DUP_ENTRY") {
                        return res.json({ ok: true, duplicate: true });
                      }
                      res.status(500).send("DB error");
                    });
                  }

                  db.query(
                    "UPDATE users SET balance = balance + ? WHERE id = ?",
                    [amount, userId],
                    (balErr) => {
                      if (balErr) {
                        return db.rollback(() => res.status(500).send("DB error"));
                      }

                      db.query(
                        "UPDATE pending_deposits SET status = 'credited' WHERE invoice_iid = ? AND user_id = ? AND status = 'pending'",
                        [invoiceIid, userId],
                        (pendErr) => {
                          if (pendErr) {
                            return db.rollback(() => res.status(500).send("DB error"));
                          }

                          tryApplyReferralRewards(userId, amount, (refErr, rewarded) => {
                            if (refErr) {
                              console.log("Referral reward error:", refErr);
                              return db.rollback(() => res.status(500).send("DB error"));
                            }

                            db.commit((commitErr) => {
                              if (commitErr) {
                                return db.rollback(() => res.status(500).send("DB error"));
                              }
                              res.json({
                                ok: true,
                                credited: amount,
                                userId,
                                referralReward: rewarded
                              });
                            });
                          });
                        }
                      );
                    }
                  );
                }
              );
            });
          }
        );
      }
    );
  }
);

app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || "change-this-secret-key-12345",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE !== "false"
    }
  })
);

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "StrongPass123!",
  database: process.env.DB_NAME || "authdb"
});

function sortObjectKeys(obj) {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return obj;
  }
  const sorted = {};
  Object.keys(obj)
    .sort()
    .forEach((key) => {
      sorted[key] = sortObjectKeys(obj[key]);
    });
  return sorted;
}

function initDatabase() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      idNumber VARCHAR(255) NOT NULL,
      gender VARCHAR(64) NOT NULL,
      password VARCHAR(255) NOT NULL,
      balance DECIMAL(12,2) NOT NULL DEFAULT 0,
      reference_code VARCHAR(6) UNIQUE,
      referred_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS pending_deposits (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      invoice_iid VARCHAR(32) NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_pending_invoice (invoice_iid),
      INDEX idx_pending_user (user_id)
    )`,
    `CREATE TABLE IF NOT EXISTS processed_payments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      payment_id VARCHAR(128) NOT NULL UNIQUE,
      user_id INT NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS daily_codes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(9) NOT NULL,
      period_start DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_period (period_start)
    )`,
    `CREATE TABLE IF NOT EXISTS signal_redemptions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      daily_code_id INT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_user_daily (user_id, daily_code_id)
    )`,
    `CREATE TABLE IF NOT EXISTS referral_rewards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      referrer_id INT NOT NULL,
      referred_id INT NOT NULL,
      deposit_amount DECIMAL(12,2) NOT NULL,
      referrer_bonus DECIMAL(12,2) NOT NULL,
      referred_bonus DECIMAL(12,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_referrer_referred (referrer_id, referred_id)
    )`
  ];

  statements.forEach((sql) => {
    db.query(sql, (err) => {
      if (err) console.log("Init DB statement error:", err.message);
    });
  });
}

db.connect((err) => {
  if (err) console.log("DB Error:", err);
  else {
    console.log("MySQL Connected");
    initDatabase();
    ensureCurrentDailyCode();
    setInterval(ensureCurrentDailyCode, 60 * 1000);
  }
});

function generateReferenceCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateDailyCode() {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 9; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

function formatMySQLDatetime(d) {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

const MS_5_MIN = 5 * 60 * 1000;
const MS_24_H = 24 * 60 * 60 * 1000;

function getLatestDailyCode(callback) {
  db.query(
    "SELECT id, code, created_at FROM daily_codes ORDER BY id DESC LIMIT 1",
    (err, rows) => {
      if (err) return callback(err);
      callback(null, rows.length > 0 ? rows[0] : null);
    }
  );
}

function ensureCurrentDailyCode() {
  getLatestDailyCode((err, latest) => {
    if (err) return console.log("daily_codes check error:", err.message);

    const now = Date.now();
    if (latest) {
      const createdAt = new Date(latest.created_at).getTime();
      if (createdAt + MS_24_H >= now) return;
    }

    const code = generateDailyCode();
    const periodStr = formatMySQLDatetime(new Date());
    db.query(
      "INSERT INTO daily_codes (code, period_start) VALUES (?, ?)",
      [code, periodStr],
      (insErr) => {
        if (insErr) {
          console.log("daily_codes insert error:", insErr.message);
        }
      }
    );
  });
}

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/signup.html");
  }
  next();
}

function requireLoginApi(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not logged in" });
  }
  next();
}

function sendPrivatePage(pageKey, req, res) {
  const fileName = PRIVATE_PAGES[pageKey];
  res.sendFile(path.join(PRIVATE_DIR, fileName), (err) => {
    if (err) {
      console.log("FILE ERROR:", pageKey, err.message);
      res.status(404).send(`${fileName} not found in ${PRIVATE_DIR}`);
    }
  });
}

function createSession(req, res, user, message) {
  req.session.userId = user.id;
  req.session.email = user.email;
  req.session.save((err) => {
    if (err) return res.status(500).json({ message: "Session error" });
    res.json({ message });
  });
}

function userHasCompletedDeposit(userId, callback) {
  db.query(
    "SELECT id FROM processed_payments WHERE user_id = ? LIMIT 1",
    [userId],
    (err, rows) => callback(err, rows && rows.length > 0)
  );
}

function getReferralTierDeposit(userId, currentAmount, callback) {
  if (REFERRAL_BONUS_BY_DEPOSIT[currentAmount]) {
    return callback(null, currentAmount);
  }
  db.query(
    "SELECT amount FROM processed_payments WHERE user_id = ? AND amount IN (100, 500) ORDER BY id ASC LIMIT 1",
    [userId],
    (err, rows) => {
      if (err) return callback(err);
      callback(null, rows.length ? Number(rows[0].amount) : null);
    }
  );
}

function grantReferralReward(referrerId, referredId, depositAmount, callback) {
  const bonus = REFERRAL_BONUS_BY_DEPOSIT[depositAmount];
  if (!bonus) return callback(null, false);

  db.query(
    `INSERT INTO referral_rewards
     (referrer_id, referred_id, deposit_amount, referrer_bonus, referred_bonus)
     VALUES (?, ?, ?, ?, ?)`,
    [referrerId, referredId, depositAmount, bonus, bonus],
    (insErr) => {
      if (insErr) {
        if (insErr.code === "ER_DUP_ENTRY") return callback(null, false);
        return callback(insErr);
      }

      db.query(
        "UPDATE users SET balance = balance + ? WHERE id = ?",
        [bonus, referrerId],
        (refErr) => {
          if (refErr) return callback(refErr);
          db.query(
            "UPDATE users SET balance = balance + ? WHERE id = ?",
            [bonus, referredId],
            (refdErr) => callback(refdErr, !refdErr)
          );
        }
      );
    }
  );
}

function tryApplyReferralRewards(userId, depositAmount, callback) {
  let rewarded = false;

  const tryRewardPair = (referrerId, referredId, tierFromUserId, currentAmount, done) => {
    db.query(
      "SELECT id FROM referral_rewards WHERE referrer_id = ? AND referred_id = ?",
      [referrerId, referredId],
      (checkErr, existing) => {
        if (checkErr) return done(checkErr);
        if (existing.length > 0) return done(null);

        userHasCompletedDeposit(referrerId, (refDepErr, referrerDeposited) => {
          if (refDepErr) return done(refDepErr);
          if (!referrerDeposited) return done(null);

          userHasCompletedDeposit(referredId, (refdDepErr, referredDeposited) => {
            if (refdDepErr) return done(refdDepErr);
            if (!referredDeposited) return done(null);

            getReferralTierDeposit(
              tierFromUserId,
              tierFromUserId === referredId ? currentAmount : null,
              (tierErr, tierAmount) => {
                if (tierErr) return done(tierErr);
                if (!tierAmount) return done(null);

                grantReferralReward(referrerId, referredId, tierAmount, (grantErr, ok) => {
                  if (grantErr) return done(grantErr);
                  if (ok) rewarded = true;
                  done(null);
                });
              }
            );
          });
        });
      }
    );
  };

  db.query("SELECT referred_by FROM users WHERE id = ?", [userId], (err, rows) => {
    if (err) return callback(err, rewarded);

    const asReferred = (next) => {
      const referrerId = rows.length ? rows[0].referred_by : null;
      if (!referrerId) return next();

      tryRewardPair(referrerId, userId, userId, depositAmount, (pairErr) => {
        if (pairErr) return callback(pairErr, rewarded);
        next();
      });
    };

    const asReferrer = () => {
      db.query("SELECT id FROM users WHERE referred_by = ?", [userId], (listErr, referredUsers) => {
        if (listErr) return callback(listErr, rewarded);
        if (referredUsers.length === 0) return callback(null, rewarded);

        let index = 0;
        const processNext = () => {
          if (index >= referredUsers.length) return callback(null, rewarded);
          const referredId = referredUsers[index++].id;
          tryRewardPair(userId, referredId, referredId, null, (pairErr) => {
            if (pairErr) return callback(pairErr, rewarded);
            processNext();
          });
        };
        processNext();
      });
    };

    asReferred(asReferrer);
  });
}

app.get("/", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.get("/api/me", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ loggedIn: false });
  }
  res.json({
    loggedIn: true,
    email: req.session.email,
    userId: req.session.userId
  });
});

app.post("/signup", async (req, res) => {
  const { name, email, password, idNumber, gender, referenceCode } = req.body;
  if (!name || !email || !password || !idNumber || !gender) {
    return res.status(400).json({ message: "Missing fields" });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    let refCode = generateReferenceCode();

    const finishSignup = (referrerId) => {
      const sql = `INSERT INTO users (name, email, idNumber, gender, password, balance, reference_code, referred_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
      db.query(
        sql,
        [name, email, idNumber, gender, hash, 0, refCode, referrerId || null],
        (err, result) => {
          if (err) {
            if (err.code === "ER_DUP_ENTRY") {
              if (String(err.message).includes("reference_code")) {
                refCode = generateReferenceCode();
                return finishSignup(referrerId);
              }
              return res.status(400).json({ message: "Email already exists" });
            }
            return res.status(500).json({ message: "Database insert error" });
          }

          const newUserId = result.insertId;
          createSession(req, res, { id: newUserId, email }, "User created");
        }
      );
    };

    const refInput = (referenceCode || "").trim();
    if (refInput) {
      db.query(
        "SELECT id FROM users WHERE reference_code = ?",
        [refInput],
        (err, results) => {
          if (err) return res.status(500).json({ message: "Database error" });
          if (results.length === 0) {
            return res.status(400).json({ message: "Invalid reference code" });
          }
          finishSignup(results[0].id);
        }
      );
    } else {
      finishSignup(null);
    }
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Missing fields" });
  }
  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ message: "Database error" });
    if (results.length === 0) return res.json({ message: "User not found" });
    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.json({ message: "Wrong password" });
    createSession(req, res, user, "Login success");
  });
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

app.get("/api/balance", requireLoginApi, (req, res) => {
  db.query(
    "SELECT balance, reference_code FROM users WHERE id = ?",
    [req.session.userId],
    (err, results) => {
      if (err) {
        console.log("DB ERROR:", err);
        return res.status(500).json({ message: "Database error" });
      }
      if (results.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({
        balance: Number(results[0].balance) || 0,
        reference: results[0].reference_code || ""
      });
    }
  );
});

app.post("/api/deposit/register", requireLoginApi, (req, res) => {
  const invoiceIid = String(req.body.invoiceIid || req.body.iid || "").trim();
  const amount = DEPOSIT_IIDS[invoiceIid];

  if (!amount) {
    return res.status(400).json({ message: "Invalid invest option" });
  }

  db.query(
    `INSERT INTO pending_deposits (user_id, invoice_iid, amount, status)
     VALUES (?, ?, ?, 'pending')`,
    [req.session.userId, invoiceIid, amount],
    (err) => {
      if (err) {
        console.log("pending_deposits insert error:", err);
        return res.status(500).json({ message: "Database error" });
      }

      const paymentUrl = `https://nowpayments.io/payment/?iid=${invoiceIid}`;
      res.json({ paymentUrl, invoiceIid, amount });
    }
  );
});

app.get("/api/daily-code", (req, res) => {
  getLatestDailyCode((err, latest) => {
    if (err) return res.status(500).json({ message: "Database error" });

    const now = Date.now();

    if (!latest) {
      ensureCurrentDailyCode();
      return res.json({
        visible: false,
        message:
          "No daily code is available yet. Please check back in a moment."
      });
    }

    const createdAt = new Date(latest.created_at).getTime();
    const age = now - createdAt;

    if (age >= MS_24_H) {
      ensureCurrentDailyCode();
      return res.json({
        visible: false,
        message:
          "Daily code has expired. A new code will be available shortly."
      });
    }

    if (age >= MS_5_MIN) {
      return res.json({
        visible: false,
        message:
          "Daily code is only shown during the first 5 minutes after it is issued."
      });
    }

    res.json({ visible: true, code: latest.code });
  });
});

app.post("/api/redeem-signal", requireLoginApi, (req, res) => {
  const code = String(req.body.code || req.body.signalCode || "").trim();
  if (!code) {
    return res.status(400).json({ message: "Signal code required" });
  }

  getLatestDailyCode((err, latest) => {
      if (err) return res.status(500).json({ message: "Database error" });
      if (!latest || latest.code !== code) {
        return res.status(400).json({ message: "Invalid signal code" });
      }

      const createdAt = new Date(latest.created_at).getTime();
      if (Date.now() - createdAt >= MS_24_H) {
        return res.status(400).json({ message: "Signal code has expired" });
      }

      const dailyCodeId = latest.id;
      const userId = req.session.userId;

      db.query(
        "SELECT id FROM signal_redemptions WHERE user_id = ? AND daily_code_id = ?",
        [userId, dailyCodeId],
        (rErr, redeemed) => {
          if (rErr) return res.status(500).json({ message: "Database error" });
          if (redeemed.length > 0) {
            return res.status(400).json({ message: "Already redeemed today" });
          }

          db.query(
            "SELECT balance FROM users WHERE id = ?",
            [userId],
            (bErr, users) => {
              if (bErr) return res.status(500).json({ message: "Database error" });
              const balance = Number(users[0].balance) || 0;
              const bonus = Math.round(balance * 0.01 * 100) / 100;

              db.query(
                "INSERT INTO signal_redemptions (user_id, daily_code_id) VALUES (?, ?)",
                [userId, dailyCodeId],
                (insErr) => {
                  if (insErr) {
                    if (insErr.code === "ER_DUP_ENTRY") {
                      return res
                        .status(400)
                        .json({ message: "Already redeemed today" });
                    }
                    return res.status(500).json({ message: "Database error" });
                  }

                  db.query(
                    "UPDATE users SET balance = balance + ? WHERE id = ?",
                    [bonus, userId],
                    (upErr) => {
                      if (upErr) {
                        return res.status(500).json({ message: "Database error" });
                      }
                      res.json({
                        message: "Signal redeemed",
                        bonus,
                        balance: balance + bonus
                      });
                    }
                  );
                }
              );
            }
          );
        }
      );
  });
});

Object.keys(PRIVATE_PAGES).forEach((pageKey) => {
  const fileName = PRIVATE_PAGES[pageKey];
  app.get(`/${pageKey}`, requireLogin, (req, res) =>
    sendPrivatePage(pageKey, req, res)
  );
  app.get(`/${fileName}`, requireLogin, (req, res) =>
    sendPrivatePage(pageKey, req, res)
  );
});

PUBLIC_HTML.forEach((fileName) => {
  app.get(`/${fileName}`, (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, fileName));
  });
});

app.use(
  express.static(PUBLIC_DIR, {
    index: false
  })
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
  console.log("PUBLIC_DIR:", PUBLIC_DIR);
  console.log("PRIVATE_DIR:", PRIVATE_DIR);
});