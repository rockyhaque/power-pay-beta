-- PowerPay Seed Data

-- Insert users (1 admin, 9 customers)
-- Password: 'password123', salt: 'randomsalt', hash: SHA-256('password123randomsalt')
-- Actual hash: 8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918

INSERT INTO powerpay_users (email, password_hash, salt, role, name, contact, address) VALUES
('seededadmin@gmail.com', '8b7df143d91c716ecfa5fc1730022f6b421b05cedee8fd52b1fc65a96030ad52', 'randomsalt', 'admin', 'Seeded Admin', '01234567891', 'Dhaka, Bangladesh'),
('customer1@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer One', '1111111111', 'Address 1'),
('customer2@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Two', '2222222222', 'Address 2'),
('customer3@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Three', '3333333333', 'Address 3'),
('customer4@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Four', '4444444444', 'Address 4'),
('customer5@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Five', '5555555555', 'Address 5'),
('customer6@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Six', '6666666666', 'Address 6'),
('customer7@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Seven', '7777777777', 'Address 7'),
('customer8@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Eight', '8888888888', 'Address 8'),
('customer9@powerpay.com', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3', 'randomsalt', 'customer', 'Customer Nine', '9999999999', 'Address 9');

-- Insert meters
INSERT INTO powerpay_meters (meter_id, customer_id, type, installation_date) VALUES
('METER001', 2, 'residential', TO_DATE('2023-01-01', 'YYYY-MM-DD')),
('METER002', 3, 'residential', TO_DATE('2023-02-01', 'YYYY-MM-DD')),
('METER003', 4, 'residential', TO_DATE('2023-03-01', 'YYYY-MM-DD')),
('METER004', 5, 'residential', TO_DATE('2023-04-01', 'YYYY-MM-DD')),
('METER005', 6, 'residential', TO_DATE('2023-05-01', 'YYYY-MM-DD')),
('METER006', 7, 'residential', TO_DATE('2023-06-01', 'YYYY-MM-DD')),
('METER007', 8, 'residential', TO_DATE('2023-07-01', 'YYYY-MM-DD')),
('METER008', 9, 'residential', TO_DATE('2023-08-01', 'YYYY-MM-DD')),
('METER009', 10, 'residential', TO_DATE('2023-09-01', 'YYYY-MM-DD')),
('METER010', NULL, 'residential', TO_DATE('2023-10-01', 'YYYY-MM-DD')); -- Unassigned

-- Insert bills (sample for some customers)
-- For customer 2, units 150: 0-100: 100*3=300, 101-200:50*4.5=225, total 525 +50=575 +5%=603.75
INSERT INTO powerpay_bills (customer_id, meter_id, month_year, units_consumed, slab_0_100, slab_101_200, slab_201_300, slab_301_plus, subtotal, vat_tax, total_amount, status) VALUES
(2, 1, '2024-09', 150, 300.00, 225.00, 0.00, 0.00, 525.00, 28.75, 603.75, 'paid'),
(3, 2, '2024-09', 250, 300.00, 450.00, 300.00, 0.00, 1050.00, 55.00, 1155.00, 'unpaid'),
(4, 3, '2024-09', 50, 150.00, 0.00, 0.00, 0.00, 150.00, 10.00, 210.00, 'paid'),
(5, 4, '2024-09', 350, 300.00, 450.00, 600.00, 425.00, 1775.00, 91.25, 1916.25, 'unpaid'),
(6, 5, '2024-08', 120, 300.00, 90.00, 0.00, 0.00, 390.00, 22.00, 462.00, 'paid'),
(7, 6, '2024-08', 80, 240.00, 0.00, 0.00, 0.00, 240.00, 14.50, 304.50, 'paid'),
(8, 7, '2024-08', 200, 300.00, 450.00, 0.00, 0.00, 750.00, 40.00, 840.00, 'unpaid'),
(9, 8, '2024-08', 300, 300.00, 450.00, 600.00, 0.00, 1350.00, 70.00, 1470.00, 'paid'),
(10, 9, '2024-08', 400, 300.00, 450.00, 600.00, 850.00, 2200.00, 112.50, 2362.50, 'unpaid');

-- Insert payments for paid bills
INSERT INTO powerpay_payments (bill_id, amount, status) VALUES
(1, 603.75, 'completed'),
(3, 210.00, 'completed'),
(5, 462.00, 'completed'),
(6, 304.50, 'completed'),
(8, 1470.00, 'completed');