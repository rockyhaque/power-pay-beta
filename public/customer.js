// Customer dashboard scripts

document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logoutBtn');
    const payForm = document.getElementById('payForm');
    const profileForm = document.getElementById('profileForm');
    const viewBillsBtn = document.getElementById('viewBillsBtn');
    const hideBillsBtn = document.getElementById('hideBillsBtn');
    const billsSection = document.getElementById('billsSection');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Load initial data
    loadUserInfo();
    loadBillsForDropdown();
    loadBills();

    if (payForm) {
        payForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const billSelect = document.getElementById('billSelect');
            const selectedOption = billSelect.selectedOptions[0];
            const billId = selectedOption.value;

            if (!billId) {
                showAlert('Please select a bill to pay');
                return;
            }

            try {
                await apiCall('/api/customer/pay', 'POST', { bill_id: billId });
                showAlert('Payment successful!');
                loadBillsForDropdown(); // Refresh dropdown
                loadBills(); // Refresh bills list
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    if (viewBillsBtn) {
        viewBillsBtn.addEventListener('click', () => {
            billsSection.classList.add('show');
            viewBillsBtn.style.display = 'none';
            hideBillsBtn.style.display = 'inline-block';
        });
    }

    if (hideBillsBtn) {
        hideBillsBtn.addEventListener('click', () => {
            billsSection.classList.remove('show');
            viewBillsBtn.style.display = 'inline-block';
            hideBillsBtn.style.display = 'none';
        });
    }

    // Profile update - placeholder
    if (profileForm) {
        profileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            showAlert('Profile update not implemented yet.');
        });
    }
});

async function loadUserInfo() {
    // Get user info from localStorage (set during login)
    const userName = localStorage.getItem('userName');
    const userEmail = localStorage.getItem('userEmail');
    const userRole = localStorage.getItem('userRole');

    const userNameElements = document.querySelectorAll('#userName, #userNameDisplay');
    userNameElements.forEach(el => {
        el.textContent = userName || 'Customer User';
    });

    // Update role display if needed
    if (userRole === 'customer') {
        document.querySelectorAll('.user-role').forEach(el => {
            el.textContent = 'Customer';
        });
    }
}

async function loadBillsForDropdown() {
    try {
        const bills = await apiCall('/api/customer/bills');
        const billSelect = document.getElementById('billSelect');

        // Clear existing options except the first one
        billSelect.innerHTML = '<option value="">Choose a bill to pay</option>';

        // Add unpaid bills to dropdown
        const unpaidBills = bills.filter(bill => bill.status === 'unpaid');

        if (unpaidBills.length === 0) {
            billSelect.innerHTML += '<option value="" disabled>No unpaid bills available</option>';
            return;
        }

        unpaidBills.forEach(bill => {
            const option = document.createElement('option');
            option.value = bill.id;
            option.textContent = `${formatMonthYear(bill.month_year)} - BDT ${bill.total_amount} (${bill.units_consumed} units)`;
            billSelect.appendChild(option);
        });
    } catch (err) {
        console.error('Failed to load bills for dropdown:', err);
    }
}

async function loadBills() {
    try {
        const bills = await apiCall('/api/customer/bills');
        const billsList = document.getElementById('billsList');

        if (bills.length === 0) {
            billsList.innerHTML = '<p class="no-bills">No bills found.</p>';
            return;
        }

        billsList.innerHTML = bills.map(bill => `
            <div class="bill-card">
                <div class="bill-header">
                    <div class="bill-month">${formatMonthYear(bill.month_year)}</div>
                    <div class="bill-status ${bill.status}">${bill.status}</div>
                </div>
                <div class="bill-details">
                    <div class="bill-detail">
                        <div class="bill-detail-label">Units Consumed</div>
                        <div class="bill-detail-value">${bill.units_consumed}</div>
                    </div>
                    <div class="bill-detail">
                        <div class="bill-detail-label">Meter ID</div>
                        <div class="bill-detail-value">${bill.meter_id}</div>
                    </div>
                    <div class="bill-detail">
                        <div class="bill-detail-label">Total Amount</div>
                        <div class="bill-detail-value">BDT ${bill.total_amount}</div>
                    </div>
                </div>
                <div class="bill-actions">
                    ${bill.status === 'unpaid' ? `<button class="btn-primary" onclick="payBillDirect(${bill.id})">Pay Now</button>` : ''}
                </div>
            </div>
        `).join('');
    } catch (err) {
        showAlert(err.message);
    }
}

function formatMonthYear(monthYear) {
    const [year, month] = monthYear.split('-');
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
}

async function payBillDirect(billId) {
    try {
        await apiCall('/api/customer/pay', 'POST', { bill_id: billId });
        showAlert('Payment successful!');
        loadBillsForDropdown(); // Refresh dropdown
        loadBills(); // Refresh bills list
    } catch (err) {
        showAlert(err.message);
    }
}