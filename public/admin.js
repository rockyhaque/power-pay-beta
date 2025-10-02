// Admin dashboard scripts

document.addEventListener('DOMContentLoaded', () => {
    // Load user info
    loadAdminUserInfo();
    const logoutBtn = document.getElementById('logoutBtn');
    const addCustomerBtn = document.getElementById('addCustomerBtn');
    const addMeterBtn = document.getElementById('addMeterBtn');
    const generateBillBtn = document.getElementById('generateBillBtn');
    const navLinks = document.querySelectorAll('.nav-link');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Sidebar navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.dataset.section;
            showSection(section);
        });
    });

    // Load initial data
    loadDashboardStats();
    loadCustomers();
    loadMeters();
    loadBills();

    // Show dashboard by default
    showSection('dashboard');

    if (addCustomerBtn) {
        addCustomerBtn.addEventListener('click', () => {
            document.getElementById('customerModal').style.display = 'block';
        });
    }

    if (addMeterBtn) {
        addMeterBtn.addEventListener('click', async () => {
            await loadCustomersForSelect();
            document.getElementById('meterModal').style.display = 'block';
        });
    }

    if (generateBillBtn) {
        generateBillBtn.addEventListener('click', async () => {
            await loadCustomersForBill();
            document.getElementById('billModal').style.display = 'block';
        });
    }

    // Close modals
    document.querySelectorAll('.close').forEach(close => {
        close.addEventListener('click', () => {
            close.closest('.modal').style.display = 'none';
        });
    });

    // Forms
    const customerForm = document.getElementById('customerForm');
    if (customerForm) {
        customerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('custName').value;
            const email = document.getElementById('custEmail').value;
            const contact = document.getElementById('custContact').value;
            const address = document.getElementById('custAddress').value;
            try {
                await apiCall('/api/admin/customers', 'POST', { name, email, contact, address });
                showAlert('Customer added!');
                document.getElementById('customerModal').style.display = 'none';
                loadCustomers();
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    const meterForm = document.getElementById('meterForm');
    if (meterForm) {
        meterForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const customer_id = document.getElementById('customerId').value;
            const type = document.getElementById('meterType').value;
            const installation_date = document.getElementById('installDate').value;
            try {
                await apiCall('/api/admin/meters', 'POST', { customer_id, type, installation_date });
                showAlert('Meter added!');
                document.getElementById('meterModal').style.display = 'none';
                loadMeters();
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    const billForm = document.getElementById('billForm');
    if (billForm) {
        billForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const customer_id = document.getElementById('billCustomerId').value;
            const meter_id = document.getElementById('billMeterId').value;
            const month_year = document.getElementById('monthYear').value;
            const units_consumed = document.getElementById('units').value;
            try {
                await apiCall('/api/admin/bills', 'POST', { customer_id, meter_id, month_year, units_consumed });
                showAlert('Bill generated!');
                document.getElementById('billModal').style.display = 'none';
                loadBills();
            } catch (err) {
                showAlert(err.message);
            }
        });
    }

    // Customer change for bill
    const billCustomerSelect = document.getElementById('billCustomerId');
    if (billCustomerSelect) {
        billCustomerSelect.addEventListener('change', (e) => {
            const selectedOption = e.target.selectedOptions[0];
            const meterId = selectedOption.getAttribute('data-meter-id');
            document.getElementById('billMeterId').value = meterId || '';
        });
    }
});

async function loadCustomers() {
    try {
        const customers = await apiCall('/api/admin/customers');
        const customersList = document.getElementById('customersList');
        customersList.innerHTML = '<table><tr><th>ID</th><th>Name</th><th>Email</th><th>Contact</th><th>Address</th></tr>' +
            customers.map(c => `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.email}</td><td>${c.contact}</td><td>${c.address}</td></tr>`).join('') +
            '</table>';
    } catch (err) {
        showAlert(err.message);
    }
}

function loadAdminUserInfo() {
    // Get user info from localStorage (set during login)
    const userName = localStorage.getItem('userName');
    const userRole = localStorage.getItem('userRole');

    // Update admin dashboard user info
    document.querySelectorAll('.user-name').forEach(el => {
        el.textContent = userName || 'Admin User';
    });

    document.querySelectorAll('.user-role').forEach(el => {
        el.textContent = userRole === 'admin' ? 'Administrator' : 'Admin';
    });
}

function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    // Remove active class from nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    // Show selected section
    document.getElementById(sectionName + '-section').classList.add('active');
    // Add active class to nav link
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
    // Update title
    document.getElementById('sectionTitle').textContent = sectionName.charAt(0).toUpperCase() + sectionName.slice(1);
}

async function loadDashboardStats() {
    try {
        const customers = await apiCall('/api/admin/customers');
        const meters = await apiCall('/api/admin/meters');
        const bills = await apiCall('/api/admin/bills');

        document.getElementById('totalCustomers').textContent = customers.length;
        document.getElementById('totalMeters').textContent = meters.length;
        document.getElementById('totalBills').textContent = bills.length;
        document.getElementById('paidBills').textContent = bills.filter(b => b.status === 'paid').length;
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

async function loadCustomersForSelect() {
    try {
        const customers = await apiCall('/api/admin/customers');
        const meters = await apiCall('/api/admin/meters');
        const select = document.getElementById('customerId');
        select.innerHTML = '<option value="">Select Customer</option>';
        customers.forEach(customer => {
            const customerMeter = meters.find(m => m.customer_id == customer.id);
            if (customerMeter) {
                const option = document.createElement('option');
                option.value = customer.id;
                option.textContent = `${customer.name} (${customer.email})`;
                select.appendChild(option);
            }
        });
    } catch (err) {
        console.error('Failed to load customers:', err);
    }
}

async function loadCustomersForBill() {
    try {
        const customers = await apiCall('/api/admin/customers');
        const meters = await apiCall('/api/admin/meters');
        const select = document.getElementById('billCustomerId');
        select.innerHTML = '<option value="">Select Customer</option>';
        customers.forEach(customer => {
            const customerMeter = meters.find(m => m.customer_id == customer.id);
            if (customerMeter) {
                const option = document.createElement('option');
                option.value = customer.id;
                option.setAttribute('data-meter-id', customerMeter.meter_id);
                option.textContent = `${customer.name} (${customer.email})`;
                select.appendChild(option);
            }
        });
    } catch (err) {
        console.error('Failed to load customers:', err);
    }
}

async function loadMeters() {
    try {
        const meters = await apiCall('/api/admin/meters');
        const metersList = document.getElementById('metersList');
        metersList.innerHTML = '<table><tr><th>ID</th><th>Meter ID</th><th>Customer</th><th>Type</th><th>Installation Date</th></tr>' +
            meters.map(m => `<tr><td>${m.id}</td><td>${m.meter_id}</td><td>${m.customer_name || 'Unassigned'}</td><td>${m.type}</td><td>${m.installation_date}</td></tr>`).join('') +
            '</table>';
    } catch (err) {
        showAlert(err.message);
    }
}

async function loadBills() {
    try {
        const bills = await apiCall('/api/admin/bills');
        const billsList = document.getElementById('billsList');
        billsList.innerHTML = '<table><tr><th>ID</th><th>Customer</th><th>Meter ID</th><th>Month-Year</th><th>Units</th><th>Total</th><th>Status</th></tr>' +
            bills.map(b => `<tr><td>${b.id}</td><td>${b.customer_name}</td><td>${b.meter_id}</td><td>${b.month_year}</td><td>${b.units_consumed}</td><td>${b.total_amount}</td><td>${b.status}</td></tr>`).join('') +
            '</table>';
    } catch (err) {
        showAlert(err.message);
    }
}