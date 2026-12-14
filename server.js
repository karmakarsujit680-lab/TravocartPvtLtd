const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

app.use(express.json());
app.use(express.static(__dirname)); // Serves all HTML, CSS, JS, and JPEG files

// Normalize phone (last 10 digits) and email (lowercase) so matching always works
const normEmail = (e = '') => String(e).trim().toLowerCase();
const normPhone = (p = '') => String(p).replace(/\D/g, '').slice(-10);

// Initialize or load database.json
function readDB() {
    if (!fs.existsSync(DB_FILE)) {
        const initialData = {
            users: [],
            loginHistory: [],
            bookings: [],
            packages: [
                { id: "p1", title: "Taj Mahal", location: "Agra, Uttar Pradesh", img: "place2.jpeg", timing: "3 Days / 2 Nights", badge: "Best Seller", price: 15000 },
                { id: "p2", title: "Spiritual Ganges Tour", location: "Varanasi - Prayagraj", img: "place3.jpeg", timing: "5 Days / 4 Nights", badge: "Spiritual", price: 32000 },
                { id: "p3", title: "Kedarnath Pilgrimage Yatra", location: "Rishikesh - Kedarnath", img: "place4.jpeg", timing: "6 Days / 5 Nights", badge: "Pilgrimage", price: 42000 },
                { id: "p4", title: "Puri Jagannath Dham", location: "Puri, Odisha", img: "place5.jpeg", timing: "4 Days / 3 Nights", badge: "Pilgrimage", price: 26000 },
                { id: "p5", title: "Dakshineswar Kali Temple", location: "Kolkata, West Bengal", img: "place1.jpeg", timing: "3 Days / 2 Nights", badge: "Culture", price: 12000 },
                { id: "p6", title: "Meghalaya Eco Tour", location: "Shillong - Cherrapunji", img: "place7.jpeg", timing: "6 Days / 5 Nights", badge: "Nature", price: 38000 }
            ]
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// 1. LOGIN & REGISTER (Links user by Email + Phone and records Login History)
app.post('/api/auth/login', (req, res) => {
    const { fullName, email, phone } = req.body;
    if (!fullName || !email || !phone) {
        return res.status(400).json({ error: 'Full Name, Email, and Phone are required.' });
    }

    const db = readDB();
    const eNorm = normEmail(email);
    const pNorm = normPhone(phone);
    const firstName = fullName.trim().split(/\s+/)[0];

    let user = db.users.find(u => normEmail(u.email) === eNorm || normPhone(u.phone) === pNorm);
    const now = new Date().toLocaleString('en-IN');

    if (user) {
        user.fullName = fullName.trim();
        user.firstName = firstName;
        user.email = eNorm;
        user.phone = phone.trim();
        user.phoneKey = pNorm;
        user.lastLogin = now;
    } else {
        user = {
            id: 'USR-' + Date.now(),
            fullName: fullName.trim(),
            firstName,
            email: eNorm,
            phone: phone.trim(),
            phoneKey: pNorm,
            status: 'Active',
            createdAt: now,
            lastLogin: now
        };
        db.users.push(user);
    }

    // Record login history
    db.loginHistory.unshift({
        id: 'LOG-' + Date.now(),
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        loginAt: now
    });

    writeDB(db);
    res.json({ success: true, user });
});

// 2. CATALOG (Used by packages.html & admin.html)
app.get('/api/catalog', (req, res) => {
    const db = readDB();
    res.json({ packages: db.packages });
});

// 3. CREATE BOOKING (Linked to User's Email & Phone)
app.post('/api/bookings', (req, res) => {
    const db = readDB();
    const booking = {
        bookingId: req.body.bookingId || 'TC-' + Math.floor(Math.random() * 900000 + 100000),
        title: req.body.title,
        location: req.body.location,
        img: req.body.img || 'place1.jpeg',
        travelDate: req.body.travelDate,
        travelers: req.body.travelers || 1,
        totalPaid: req.body.totalPaid,
        status: req.body.status || 'Confirmed',
        bookedOn: new Date().toLocaleDateString('en-IN'),
        userName: req.body.userName || '',
        userEmail: normEmail(req.body.userEmail),
        userPhone: req.body.userPhone || '',
        phoneKey: normPhone(req.body.userPhone)
    };

    db.bookings.unshift(booking);
    writeDB(db);
    res.json({ success: true, booking });
});

// 4. GET BOOKINGS (Filtered by Email OR Phone for individual users, or all for Admin)
app.get('/api/bookings', (req, res) => {
    const db = readDB();
    const { email, phone } = req.query;

    if (!email && !phone) {
        return res.json({ bookings: db.bookings });
    }

    const eNorm = normEmail(email);
    const pNorm = normPhone(phone);

    const userBookings = db.bookings.filter(b =>
        (eNorm && normEmail(b.userEmail) === eNorm) ||
        (pNorm && normPhone(b.userPhone) === pNorm)
    );
    res.json({ bookings: userBookings });
});

// 5. UPDATE / DELETE BOOKING (Admin)
app.patch('/api/bookings/:id', (req, res) => {
    const db = readDB();
    const item = db.bookings.find(b => b.bookingId === req.params.id);
    if (!item) return res.status(404).json({ error: 'Booking not found' });
    if (req.body.status) item.status = req.body.status;
    writeDB(db);
    res.json({ success: true, booking: item });
});

app.delete('/api/bookings/:id', (req, res) => {
    const db = readDB();
    db.bookings = db.bookings.filter(b => b.bookingId !== req.params.id);
    writeDB(db);
    res.json({ success: true });
});

// 6. ADMIN DATA (Users, Login History, Bookings)
app.get('/api/admin/data', (req, res) => {
    const db = readDB();
    res.json({
        users: db.users,
        loginHistory: db.loginHistory,
        bookings: db.bookings
    });
});

app.listen(PORT, () => {
    console.log(`Travocart unified server running at http://localhost:${PORT}`);
});