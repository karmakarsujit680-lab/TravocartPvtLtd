window.TravocartAPI = {
    async request(url, options = {}) {
        const res = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...options
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Server request failed');
        return data;
    },

    getUser() {
        try {
            return JSON.parse(localStorage.getItem('travocartUserProfile'));
        } catch {
            return null;
        }
    },

    async login({ fullName, email, phone }) {
        const res = await this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ fullName, email, phone })
        });
        localStorage.setItem('travocartUser', res.user.firstName);
        localStorage.setItem('travocartUserProfile', JSON.stringify(res.user));
        return res.user;
    },

    logout() {
        localStorage.removeItem('travocartUser');
        localStorage.removeItem('travocartUserProfile');
        window.location.reload();
    },

    async createBooking(bookingData) {
        const user = this.getUser() || {};
        const payload = {
            ...bookingData,
            userName: bookingData.userName || user.fullName || '',
            userEmail: bookingData.userEmail || user.email || '',
            userPhone: bookingData.userPhone || user.phone || ''
        };
        return this.request('/api/bookings', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    },

    async getMyBookings() {
        const user = this.getUser();
        if (!user) return [];
        const qs = new URLSearchParams({
            email: user.email || '',
            phone: user.phone || ''
        }).toString();
        const res = await this.request(`/api/bookings?${qs}`);
        return res.bookings || [];
    },

    bindHeaderAuth({ onLoginClick } = {}) {
        const userDisplayBtn = document.getElementById('userDisplayBtn');
        const userText = document.getElementById('userText');
        const userIcon = document.getElementById('userIcon');
        const logoutBtn = document.getElementById('logoutBtn');
        const user = this.getUser();

        if (user && userText) {
            userText.textContent = `Hi, ${user.firstName}`;
            if (userIcon) userIcon.className = 'fa-solid fa-user-check';
            if (userDisplayBtn) userDisplayBtn.style.color = '#ff5a60';
            if (logoutBtn) logoutBtn.style.display = 'inline-block';
        }

        if (userDisplayBtn && !user && onLoginClick) {
            userDisplayBtn.addEventListener('click', (e) => {
                e.preventDefault();
                onLoginClick();
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
    }
};