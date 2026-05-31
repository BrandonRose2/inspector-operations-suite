# HQS Checklist TODO

## Employee Auth & Private Records

- [ ] Add employee_accounts table (id, employeeName, passwordHash, createdAt, lastLoginAt)
- [ ] Add inspection_records table (id, employeeId, name, data JSON, createdAt, updatedAt)
- [ ] Push DB migration
- [ ] Backend: employee register procedure (name dropdown + password)
- [ ] Backend: employee login procedure (name + password → session cookie)
- [ ] Backend: employee me/logout procedures
- [ ] Backend: inspection record CRUD (list, create, update, delete) scoped to logged-in employee
- [ ] Backend: admin procedures (list all employees + credential timestamps, list all records)
- [ ] Build Login/Register page (employee dropdown, password field, toggle register/login)
- [ ] Migrate Home.tsx records from localStorage to DB (load on mount, save on change via mutation)
- [ ] Gate main app behind auth (redirect to login if not authenticated)
- [ ] Build Admin portal page (PIN 3698, employee list with timestamps, all records view)
- [ ] Wire new routes in App.tsx (/login, /admin)
