// Auth scripts for login and signup

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const adminLoginForm = document.getElementById('adminLoginForm');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            try {
                const result = await apiCall('/api/login', 'POST', { email, password });
                if (result.role === 'customer') {
                    // Store user info in localStorage for dashboard use
                    localStorage.setItem('userName', result.name);
                    localStorage.setItem('userEmail', result.email);
                    localStorage.setItem('userRole', result.role);
                    window.location.href = '/dashboard';
                } else {
                    showAlert('Invalid role');
                }
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const contact = document.getElementById('contact').value;
            const address = document.getElementById('address').value;
            try {
                await apiCall('/api/signup', 'POST', { name, email, password, contact, address });
                showAlert('Signup successful! Please login.');
                window.location.href = '/login';
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            try {
                const result = await apiCall('/api/login', 'POST', { email, password });
                if (result.role === 'admin') {
                    // Store user info in localStorage for dashboard use
                    localStorage.setItem('userName', result.name);
                    localStorage.setItem('userEmail', result.email);
                    localStorage.setItem('userRole', result.role);
                    window.location.href = '/admin';
                } else {
                    showAlert('Invalid role');
                }
            } catch (err) {
                showAlert(err.message);
            }
        });
    }
});