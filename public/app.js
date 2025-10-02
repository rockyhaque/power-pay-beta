// Common functions for PowerPay

async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    if (data) {
        options.body = JSON.stringify(data);
    }
    const response = await fetch(endpoint, options);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'API Error');
    }
    return response.json();
}

function logout() {
    apiCall('/api/logout', 'POST').then(() => {
        // Clear stored user data
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');
        window.location.href = '/';
    }).catch(err => {
        console.error(err);
        // Clear data even if API call fails
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');
        window.location.href = '/';
    });
}

function showAlert(message, type = 'info') {
    alert(message); // Simple alert, can be improved with toast
}

// Check if logged in, redirect if not
function checkAuth(requiredRole = null) {
    // Since session is handled server-side, assume if on dashboard, user is logged in
    // For simplicity, no client-side check
}