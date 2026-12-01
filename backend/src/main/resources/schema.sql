CREATE TABLE IF NOT EXISTS tax_rates (
    code VARCHAR(100) PRIMARY KEY,
    rate_type VARCHAR(30) NOT NULL,
    description VARCHAR(200) NOT NULL,
    rate NUMERIC(18, 4) NOT NULL,
    effective_from VARCHAR(40) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_tax_rates_type ON tax_rates (rate_type);
ALTER TABLE tax_rates ALTER COLUMN rate TYPE NUMERIC(18, 4);
ALTER TABLE tax_rates ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tax_rates ALTER COLUMN effective_from TYPE TEXT;

CREATE TABLE IF NOT EXISTS audit_inquiries (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    organisation VARCHAR(160),
    service VARCHAR(100) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_inquiries_created_at ON audit_inquiries (created_at DESC);

CREATE TABLE IF NOT EXISTS calculated_logs (
    id BIGSERIAL PRIMARY KEY,
    calculator VARCHAR(40) NOT NULL,
    result_label VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_calculated_logs_created_at ON calculated_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS audit_notification_logs (
    id BIGSERIAL PRIMARY KEY,
    inquiry_id BIGINT NOT NULL REFERENCES audit_inquiries (id),
    event_type VARCHAR(40) NOT NULL,
    service VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_notification_logs_inquiry ON audit_notification_logs (inquiry_id, created_at DESC);

CREATE TABLE IF NOT EXISTS service_offerings (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    category VARCHAR(80) NOT NULL,
    description VARCHAR(1200) NOT NULL,
    regulatory_ref VARCHAR(240) NOT NULL,
    icon_name VARCHAR(40) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_service_offerings_active ON service_offerings (active, id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_service_offerings_title_category ON service_offerings (title, category);

CREATE TABLE IF NOT EXISTS statutory_resources (
    id VARCHAR(100) PRIMARY KEY,
    category VARCHAR(40) NOT NULL,
    act_name VARCHAR(240) NOT NULL,
    section VARCHAR(100),
    jurisdiction VARCHAR(80) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    effective_date DATE,
    download_url VARCHAR(1000),
    active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_statutory_resources_category ON statutory_resources (category);
CREATE INDEX IF NOT EXISTS idx_statutory_resources_act_name ON statutory_resources (LOWER(act_name));

CREATE TABLE IF NOT EXISTS hsn_codes (
    code VARCHAR(20) PRIMARY KEY,
    description VARCHAR(240) NOT NULL,
    gst_rate VARCHAR(40),
    active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_hsn_codes_description ON hsn_codes (LOWER(description));

CREATE TABLE IF NOT EXISTS compliance_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_title VARCHAR(120) NOT NULL,
    completion_percentage INTEGER NOT NULL CHECK (completion_percentage BETWEEN 0 AND 100),
    status VARCHAR(40) NOT NULL,
    updated_timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS navigation_nodes (
    id BIGINT PRIMARY KEY,
    parent_id BIGINT REFERENCES navigation_nodes (id) ON DELETE CASCADE,
    category VARCHAR(40) NOT NULL,
    group_name VARCHAR(40) NOT NULL,
    label VARCHAR(180) NOT NULL,
    slug VARCHAR(200) NOT NULL,
    route VARCHAR(1000) NOT NULL,
    sort_order INTEGER NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_navigation_sibling_slug UNIQUE NULLS NOT DISTINCT (parent_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_navigation_nodes_active_order ON navigation_nodes (active, sort_order);
CREATE INDEX IF NOT EXISTS idx_navigation_nodes_parent ON navigation_nodes (parent_id);

ALTER TABLE audit_inquiries ALTER COLUMN email TYPE TEXT;
ALTER TABLE audit_inquiries ALTER COLUMN name TYPE TEXT;
ALTER TABLE audit_inquiries ALTER COLUMN organisation TYPE TEXT;
ALTER TABLE audit_inquiries ALTER COLUMN message TYPE TEXT;

INSERT INTO tax_rates (code, rate_type, description, rate, effective_from) VALUES
('TDS-194C-CONTRACTOR-INDIVIDUAL', 'TDS', 'Section 194C — contractor payments to individual/HUF; verify current conditions', 1.0000, 'Verify current financial year'),
('TDS-194C-CONTRACTOR-OTHER', 'TDS', 'Section 194C — contractor payments to other payees; verify current conditions', 2.0000, 'Verify current financial year'),
('TDS-194J-PROFESSIONAL', 'TDS', 'Section 194J — professional services; verify service classification and threshold', 10.0000, 'Verify current financial year'),
('TCS-206C-SCRAP', 'TCS', 'Section 206C — sale of scrap; verify current rate, threshold, and exceptions', 1.0000, 'Verify current financial year'),
('TCS-206C-FOREST', 'TCS', 'Section 206C — specified forest produce; verify current rate and conditions', 2.5000, 'Verify current financial year'),
('DEPR-GENERAL-PLANT', 'DEPRECIATION', 'Income-tax block: general plant and machinery; verify asset classification', 15.0000, 'Verify current financial year'),
('DEPR-COMPUTERS', 'DEPRECIATION', 'Income-tax block: computers and computer software; verify asset classification', 40.0000, 'Verify current financial year')
ON CONFLICT (code) DO NOTHING;
