create extension if not exists "pgcrypto";

create table if not exists organizations (
  id uuid primary key,
  name text not null,
  tax_id text,
  email text,
  created_at timestamptz default now()
);

create table if not exists vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tax_id text unique,
  email text,
  created_at timestamptz default now()
);

create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade,
  doc_type text not null check (doc_type in ('invoice', 'tax_invoice', 'receipt')),
  file_name text,
  file_url text,
  extracted_json jsonb,
  status text default 'processed',
  created_at timestamptz default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  vendor_id uuid references vendors(id),
  document_id uuid references documents(id),
  invoice_no text,
  issue_date date,
  due_date date,
  description text,
  subtotal_amount numeric,
  vat_rate numeric,
  vat_amount numeric,
  total_amount numeric,
  wht_rate numeric,
  wht_amount numeric,
  net_amount numeric,
  currency text default 'THB',
  status text default 'pending_payment',
  created_at timestamptz default now()
);

create index if not exists invoices_org_issue_idx on invoices (org_id, issue_date);
create index if not exists invoices_status_idx on invoices (status);
create index if not exists invoices_invoice_no_idx on invoices (invoice_no);

create table if not exists tax_invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  vendor_id uuid references vendors(id),
  document_id uuid references documents(id),
  tax_invoice_no text,
  invoice_no text,
  issue_date date,
  total_amount numeric,
  vat_rate numeric,
  vat_amount numeric,
  status text default 'verified',
  matched_invoice_id uuid references invoices(id),
  created_at timestamptz default now()
);

create index if not exists tax_invoices_org_issue_idx on tax_invoices (org_id, issue_date);
create index if not exists tax_invoices_invoice_no_idx on tax_invoices (invoice_no);

create table if not exists receipts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  document_id uuid references documents(id),
  receipt_no text,
  issue_date date,
  customer_name text,
  customer_tax_id text,
  subtotal_amount numeric,
  vat_rate numeric,
  vat_amount numeric,
  total_amount numeric,
  tax_type text default 'output',
  created_at timestamptz default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  invoice_id uuid references invoices(id) on delete set null,
  amount numeric,
  method text default 'qr',
  status text default 'submitted',
  payer_email text,
  slip_filename text,
  email_subject text,
  email_body text,
  paid_at timestamptz default now(),
  created_at timestamptz default now()
);
