-- PowerPay Database Schema for Oracle 11g

-- Sequences for auto-increment IDs
CREATE SEQUENCE powerpay_users_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE powerpay_meters_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE powerpay_bills_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE powerpay_payments_seq START WITH 1 INCREMENT BY 1;

-- Users table
CREATE TABLE powerpay_users (
    id NUMBER PRIMARY KEY,
    email VARCHAR2(255) UNIQUE NOT NULL,
    password_hash VARCHAR2(256) NOT NULL,
    salt VARCHAR2(64) NOT NULL,
    role VARCHAR2(10) NOT NULL CHECK (role IN ('customer', 'admin')),
    name VARCHAR2(255) NOT NULL,
    contact VARCHAR2(20),
    address VARCHAR2(500),
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP
);

-- Sessions table
CREATE TABLE powerpay_sessions (
    session_token VARCHAR2(256) PRIMARY KEY,
    user_id NUMBER NOT NULL REFERENCES powerpay_users(id) ON DELETE CASCADE,
    expiry TIMESTAMP NOT NULL
);

-- Meters table
CREATE TABLE powerpay_meters (
    id NUMBER PRIMARY KEY,
    meter_id VARCHAR2(50) UNIQUE NOT NULL,
    customer_id NUMBER REFERENCES powerpay_users(id) ON DELETE SET NULL,
    type VARCHAR2(50) DEFAULT 'residential',
    installation_date DATE NOT NULL
);

-- Bills table
CREATE TABLE powerpay_bills (
    id NUMBER PRIMARY KEY,
    customer_id NUMBER NOT NULL REFERENCES powerpay_users(id) ON DELETE CASCADE,
    meter_id NUMBER NOT NULL REFERENCES powerpay_meters(id) ON DELETE CASCADE,
    month_year VARCHAR2(7) NOT NULL, -- Format: YYYY-MM
    units_consumed NUMBER NOT NULL,
    fixed_charge NUMBER(10,2) DEFAULT 50.00,
    slab_0_100 NUMBER(10,2) DEFAULT 0.00,
    slab_101_200 NUMBER(10,2) DEFAULT 0.00,
    slab_201_300 NUMBER(10,2) DEFAULT 0.00,
    slab_301_plus NUMBER(10,2) DEFAULT 0.00,
    subtotal NUMBER(10,2) NOT NULL,
    vat_tax NUMBER(10,2) NOT NULL, -- 5% of (subtotal + fixed_charge)
    total_amount NUMBER(10,2) NOT NULL,
    status VARCHAR2(10) DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid')),
    created_at TIMESTAMP DEFAULT SYSTIMESTAMP
);

-- Payments table
CREATE TABLE powerpay_payments (
    id NUMBER PRIMARY KEY,
    bill_id NUMBER NOT NULL REFERENCES powerpay_bills(id) ON DELETE CASCADE,
    amount NUMBER(10,2) NOT NULL,
    payment_date TIMESTAMP DEFAULT SYSTIMESTAMP,
    status VARCHAR2(10) DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed'))
);

-- Triggers for auto-increment
CREATE OR REPLACE TRIGGER powerpay_users_trigger
BEFORE INSERT ON powerpay_users
FOR EACH ROW
BEGIN
    SELECT powerpay_users_seq.NEXTVAL INTO :NEW.id FROM dual;
END;
/

CREATE OR REPLACE TRIGGER powerpay_meters_trigger
BEFORE INSERT ON powerpay_meters
FOR EACH ROW
BEGIN
    SELECT powerpay_meters_seq.NEXTVAL INTO :NEW.id FROM dual;
END;
/

CREATE OR REPLACE TRIGGER powerpay_bills_trigger
BEFORE INSERT ON powerpay_bills
FOR EACH ROW
BEGIN
    SELECT powerpay_bills_seq.NEXTVAL INTO :NEW.id FROM dual;
END;
/

CREATE OR REPLACE TRIGGER powerpay_payments_trigger
BEFORE INSERT ON powerpay_payments
FOR EACH ROW
BEGIN
    SELECT powerpay_payments_seq.NEXTVAL INTO :NEW.id FROM dual;
END;
/