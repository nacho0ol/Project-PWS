const express = require("express");
const mysql = require("mysql2");
const bodyParser = require("body-parser");
const cors = require("cors");
const { createCanvas, loadImage } = require("canvas");
const multer = require("multer");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

const upload = multer({ storage: multer.memoryStorage() });

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Aquarius13",
  database: "achievement_db",
});

db.connect((err) => {
  if (err) throw err;
  console.log("✅ Database connected!");
});

function generateApiKey() {
  return (
    "achv-" + Math.random().toString(36).substr(2, 9) + Date.now().toString(36)
  );
}

app.post("/register", (req, res) => {
  const { email, password, name } = req.body;
  db.query(
    'INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, "user")',
    [email, password, name || "User"],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });

      const userId = result.insertId;
      const newApiKey = generateApiKey();

      db.query(
        "INSERT INTO api_keys (user_id, api_key) VALUES (?, ?)",
        [userId, newApiKey],
        (err) => {
          res.json({ message: "Register sukses!", apiKey: newApiKey });
        }
      );
    }
  );
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.query(
    "SELECT * FROM users WHERE email = ? AND password = ?",
    [email, password],
    (err, users) => {
      if (err || users.length === 0)
        return res.status(401).json({ error: "Email/Pass salah" });
      const user = users[0];

      db.query(
        "SELECT * FROM api_keys WHERE user_id = ?",
        [user.id],
        (err, keys) => {
          res.json({
            user_id: user.id,
            email: user.email,
            role: user.role,
            api_key: keys[0] ? keys[0].api_key : null,
            usage: keys[0] ? keys[0].usage_count : 0,
          });
        }
      );
    }
  );
});

app.get("/api/admin/all-users", (req, res) => {
  const sql = `
        SELECT u.id, u.email, u.role, k.api_key, k.usage_count 
        FROM users u 
        LEFT JOIN api_keys k ON u.id = k.user_id
    `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.post(
  "/api/generate-achievement",
  upload.single("image"),
  async (req, res) => {
    const key = req.body.key;
    const text = req.body.text || "Lulus Materi React Basic";
    const recipientName = req.body.name || "Nama Peserta";

    db.query(
      "SELECT * FROM api_keys WHERE api_key = ?",
      [key],
      async (err, result) => {
        if (err || result.length === 0)
          return res.status(403).send("API Key Invalid!");

        // Update Usage
        db.query(
          "UPDATE api_keys SET usage_count = usage_count + 1 WHERE api_key = ?",
          [key]
        );

        // --- CANVAS SETUP ---
        const width = 1000;
        const height = 700;
        const canvas = createCanvas(width, height);
        const ctx = canvas.getContext("2d");

        // --- 1. BACKGROUND ABSTRAK (Liquid Blobs) ---
        // Dasaran Putih Kebiruan
        ctx.fillStyle = "#f0f4f8";
        ctx.fillRect(0, 0, width, height);

        // Blob 1: Kiri Atas (Biru)
        const gradBlue = ctx.createLinearGradient(0, 0, 300, 300);
        gradBlue.addColorStop(0, "#00c6ff");
        gradBlue.addColorStop(1, "#0072ff");
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(400, 0);
        ctx.bezierCurveTo(400, 150, 200, 400, 0, 500);
        ctx.fillStyle = gradBlue;
        ctx.fill();

        // Blob 2: Kanan Atas (Oranye)
        const gradOrange = ctx.createLinearGradient(800, 0, 1000, 300);
        gradOrange.addColorStop(0, "#f7971e");
        gradOrange.addColorStop(1, "#ffd200");
        ctx.beginPath();
        ctx.moveTo(1000, 0);
        ctx.lineTo(600, 0);
        ctx.bezierCurveTo(700, 200, 900, 200, 1000, 400);
        ctx.fillStyle = gradOrange;
        ctx.fill();

        // Blob 3: Kiri Bawah (Ungu)
        const gradPurple = ctx.createLinearGradient(0, 700, 400, 500);
        gradPurple.addColorStop(0, "#8E2DE2");
        gradPurple.addColorStop(1, "#4A00E0");
        ctx.beginPath();
        ctx.moveTo(0, 700);
        ctx.lineTo(500, 700);
        ctx.bezierCurveTo(400, 500, 200, 500, 0, 300);
        ctx.fillStyle = gradPurple;
        ctx.fill();

        // Blob 4: Kanan Bawah (Biru Aksen)
        ctx.beginPath();
        ctx.arc(950, 650, 150, 0, Math.PI * 2);
        ctx.fillStyle = "#00c6ff";
        ctx.fill();

        // --- 2. WHITE CARD (KERTAS SERTIFIKAT) ---
        // Pakai manual drawing biar AMAN dan PASTI PUTIH
        const cardX = 100;
        const cardY = 80;
        const cardW = 800;
        const cardH = 540;
        const cardR = 40; // Radius

        ctx.shadowColor = "rgba(0,0,0,0.3)";
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 20;
        ctx.fillStyle = "#FFFFFF"; // Putih Bersih

        ctx.beginPath();
        ctx.moveTo(cardX + cardR, cardY);
        ctx.lineTo(cardX + cardW - cardR, cardY);
        ctx.quadraticCurveTo(
          cardX + cardW,
          cardY,
          cardX + cardW,
          cardY + cardR
        );
        ctx.lineTo(cardX + cardW, cardY + cardH - cardR);
        ctx.quadraticCurveTo(
          cardX + cardW,
          cardY + cardH,
          cardX + cardW - cardR,
          cardY + cardH
        );
        ctx.lineTo(cardX + cardR, cardY + cardH);
        ctx.quadraticCurveTo(
          cardX,
          cardY + cardH,
          cardX,
          cardY + cardH - cardR
        );
        ctx.lineTo(cardX, cardY + cardR);
        ctx.quadraticCurveTo(cardX, cardY, cardX + cardR, cardY);
        ctx.closePath();
        ctx.fill();

        // Reset Shadow
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // --- 3. TYPOGRAPHY HEADER ---
        const centerX = width / 2;

        // "CERTIFICATE"
        ctx.font = "800 55px Arial"; // Bold Tebal
        ctx.fillStyle = "#1e272e"; // Hitam Hampir Pekat
        ctx.textAlign = "center";
        ctx.fillText("CERTIFICATE", centerX, 160);

        // PILL SHAPE "OF APPRECIATION"
        const pillWidth = 360;
        const pillHeight = 44;
        const pillX = centerX - pillWidth / 2;
        const pillY = 185;

        // Gradient Ungu
        const gradPill = ctx.createLinearGradient(
          pillX,
          pillY,
          pillX + pillWidth,
          pillY
        );
        gradPill.addColorStop(0, "#6D214F");
        gradPill.addColorStop(1, "#B33771");
        ctx.fillStyle = gradPill;

        // Gambar Pill Manual
        const pr = 22; // Pill radius
        ctx.beginPath();
        ctx.moveTo(pillX + pr, pillY);
        ctx.lineTo(pillX + pillWidth - pr, pillY);
        ctx.quadraticCurveTo(
          pillX + pillWidth,
          pillY,
          pillX + pillWidth,
          pillY + pr
        );
        ctx.lineTo(pillX + pillWidth, pillY + pillHeight - pr);
        ctx.quadraticCurveTo(
          pillX + pillWidth,
          pillY + pillHeight,
          pillX + pillWidth - pr,
          pillY + pillHeight
        );
        ctx.lineTo(pillX + pr, pillY + pillHeight);
        ctx.quadraticCurveTo(
          pillX,
          pillY + pillHeight,
          pillX,
          pillY + pillHeight - pr
        );
        ctx.lineTo(pillX, pillY + pr);
        ctx.quadraticCurveTo(pillX, pillY, pillX + pr, pillY);
        ctx.closePath();
        ctx.fill();

        // Teks di dalam Pill
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 20px Arial";
        ctx.fillText("OF APPRECIATION", centerX, pillY + 29);

        // "PROUDLY PRESENTED TO"
        ctx.fillStyle = "#7f8c8d"; // Abu-abu
        ctx.font = "14px Arial";
        ctx.fillText("THIS CERTIFICATE IS PROUDLY PRESENTED TO:", centerX, 270);

        // --- 4. RECIPIENT NAME (BINTANG UTAMA) ---
        ctx.font = "900 65px Arial"; // Paling Tebal
        ctx.fillStyle = "#000000"; // HITAM PEKAT
        ctx.fillText(recipientName.toUpperCase(), centerX, 350);

        // Garis Bawah Emas
        ctx.fillStyle = "#f1c40f";
        ctx.fillRect(centerX - 100, 370, 200, 5);

        // --- 5. DESCRIPTION TEXT ---
        ctx.fillStyle = "#34495e"; // Biru Gelap
        ctx.font = "20px Arial";
        const desc = text;
        if (desc.length > 50) {
          ctx.fillText(desc.substring(0, 50), centerX, 430);
          ctx.fillText(desc.substring(50), centerX, 460);
        } else {
          ctx.fillText(desc, centerX, 430);
        }

        // --- 6. FOOTER ---
        const footerY = 550;

        // Signature
        ctx.beginPath();
        ctx.moveTo(200, footerY);
        ctx.lineTo(400, footerY);
        ctx.strokeStyle = "#bdc3c7";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = 'italic 20px "Brush Script MT", Arial';
        ctx.fillStyle = "#000";
        ctx.fillText("Mr. CEO", 300, footerY - 10);

        ctx.font = "14px Arial";
        ctx.fillStyle = "#95a5a6";
        ctx.fillText("SIGNATURE", 300, footerY + 25);

        // Date
        ctx.beginPath();
        ctx.moveTo(600, footerY);
        ctx.lineTo(800, footerY);
        ctx.stroke();

        const today = new Date().toLocaleDateString("id-ID", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
        ctx.font = "bold 18px Arial";
        ctx.fillStyle = "#000";
        ctx.fillText(today, 700, footerY - 10);

        ctx.font = "14px Arial";
        ctx.fillStyle = "#95a5a6";
        ctx.fillText("DATE", 700, footerY + 25);

        // --- 7. BADGE / LOGO (Kanan Atas) ---
        ctx.save();
        ctx.translate(820, 150);

        // Pita
        ctx.fillStyle = "#e67e22";
        ctx.beginPath();
        ctx.moveTo(-30, 0);
        ctx.lineTo(-30, 80);
        ctx.lineTo(0, 60);
        ctx.lineTo(30, 80);
        ctx.lineTo(30, 0);
        ctx.fill();

        // Lingkaran Emas
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.fillStyle = "#f1c40f";
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();

        // Teks Badge
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 14px Arial";
        ctx.fillText("BEST", 0, -5);
        ctx.fillText("AWARD", 0, 15);
        ctx.restore();

        // --- 8. LOGO USER (Kiri Atas) ---
        if (req.file) {
          try {
            const userImg = await loadImage(req.file.buffer);
            ctx.save();
            ctx.beginPath();
            ctx.arc(180, 160, 40, 0, Math.PI * 2);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(userImg, 140, 120, 80, 80);
            ctx.restore();

            ctx.font = "bold 12px Arial";
            ctx.fillStyle = "#333";
            ctx.fillText("Achiever ", 180, 220);
          } catch (e) {}
        } else {
          // Placeholder Logo
          ctx.beginPath();
          ctx.arc(180, 160, 30, 0, Math.PI * 2);
          ctx.fillStyle = "#8E2DE2";
          ctx.fill();
        }

        res.setHeader("Content-Type", "image/png");
        canvas.createPNGStream().pipe(res);
      }
    );
  }
);

// Stats endpoint
app.get("/api/stats", (req, res) => {
  const key = req.query.key;
  db.query(
    "SELECT usage_count FROM api_keys WHERE api_key = ?",
    [key],
    (err, result) => {
      if (result.length > 0) res.json({ usage: result[0].usage_count });
      else res.json({ usage: 0 });
    }
  );
});

app.listen(3000, () => {
  console.log("🚀 Server FINAL jalan di http://localhost:3000");
});
