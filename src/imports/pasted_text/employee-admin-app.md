Design a complete modern web app UI for an internal Employee and Admin Management System.

The application should be a centralized dashboard for managing:
- employee information
- attendance
- task assignment
- EOD reporting
- productivity/performance reporting
- projects
- export/reporting

There are only 2 user roles:
1. Admin
2. Employee

Important:
- Users are dynamic, not hardcoded
- New employees can join, existing employees can leave
- Design should support active/inactive employee states
- The product should be optimized for daily use by teams and managers
- Desktop-first web application
- Clean, modern, professional SaaS dashboard style
- Light theme
- Fast, simple, low-clutter UI
- Reusable components
- Consistent spacing, typography, and tables
- Focus on usability and quick actions

-----------------------------------
CORE BUSINESS LOGIC TO REFLECT IN UI
-----------------------------------

- Admin manages employees, attendance, task assignment, EOD monitoring, performance reports, and exports
- Employee sees only their own tasks, EOD, history, and dashboard
- Tasks should be assigned only to present employees
- Admin can assign 2–3 tasks to the same employee
- Admin can bulk assign tasks
- Admin can reassign tasks
- Employee submits EOD with:
  - date
  - project
  - task
  - time spent
  - count
  - comment
- Measurable tasks:
  - target visible
  - count required
- Non-measurable tasks:
  - target hidden
  - count hidden
- Missing EOD should be highlighted
- Employee can view last 30 days history
- Employee can edit same-day entry only
- Entry becomes locked after 1 week
- Performance percentage should be shown in reports

-----------------------------------
ADMIN SCREENS
-----------------------------------

1. Admin Dashboard
Include:
- KPI cards:
  - Total Employees
  - Present Employees
  - Absent Employees
  - Missing EOD
- performance summary section
- attendance summary section
- recent activity panel
- quick action buttons
- clean visual hierarchy

2. Master Data Page
Include sections for:
- Employee Management
  - employee table
  - add employee button
  - edit employee
  - deactivate employee
  - fields: name, employee code, email, role, status
- Project Management
  - add project
  - edit project
  - deactivate/delete project
- Task Master
  - project
  - task name
  - measurable/non-measurable type
  - target
  - active/inactive state

3. Attendance Page
Include:
- date filter
- employee-wise attendance table
- mark Present / Absent / Half Day / Leave controls
- quick bulk actions if useful
- status badges
- clean table UI

4. Task Assignment Page
Include:
- filter by date/project/employee
- assign task form
- employee selector
- project selector
- task selector
- duration selector: day / week / month / custom
- assign multiple tasks to same employee
- bulk assign UI
- reassign task action
- assigned task table/list
- visible indication that only present employees are eligible

5. EOD Monitoring Page
Include:
- filters:
  - start date
  - end date
  - employee
  - project
  - task
  - status
- report table columns:
  - employee
  - date
  - project
  - task
  - time
  - count
  - comment
  - status
- highlight missing EOD
- clear admin monitoring layout

6. Performance Report Page
Include:
- filters:
  - date range
  - employee
  - project
  - task
- performance table:
  - employee
  - date
  - project
  - task
  - target
  - count
  - time
  - status
  - percentage
- space for charts or trend widgets
- productivity summary cards

7. Export Page
Include:
- export cards or action panel
- CSV export button
- Excel export button
- export filters
- simple professional layout

-----------------------------------
EMPLOYEE SCREENS
-----------------------------------

1. Employee Dashboard
Include:
- Today’s Tasks section
- quick Fill EOD button
- missed entry alert
- 30-day summary cards
- recent submissions summary
- clean and simple dashboard focused on daily work

2. My Tasks Page
Include:
- list/table of assigned tasks
- project name
- task name
- task type
- target visible only for measurable tasks
- status
- due date or date
- simple readable layout

3. EOD Entry Page
Include:
- form with:
  - date
  - project
  - task
  - time spent
  - count
  - comment
- for measurable tasks:
  - show target and count
- for non-measurable tasks:
  - hide target and count
- inline validation-friendly layout
- success state
- missed entry indicator
- note for same-day edit and lock after 1 week

4. History Page
Include:
- last 30 days entries table
- filters if needed
- entry status
- task/project/date/time/count/comment
- lock status for old entries
- simple readable format

-----------------------------------
NAVIGATION
-----------------------------------

Admin sidebar:
- Dashboard
- Master Data
- Attendance
- Task Assignment
- EOD Monitoring
- Performance Report
- Export

Employee sidebar:
- Dashboard
- My Tasks
- EOD Entry
- History

-----------------------------------
COMPONENTS / UI STYLE
-----------------------------------

Use:
- cards
- data tables
- filter bars
- badges
- modals/drawers for add/edit actions
- clean forms
- status pills
- empty states
- success/error states

Style:
- modern, minimal, enterprise SaaS
- good spacing
- soft shadows
- rounded corners
- clean typography
- subtle color system
- avoid clutter

-----------------------------------
DESIGN SYSTEM
-----------------------------------

Create a consistent design system for:
- buttons
- inputs
- tables
- cards
- badges
- alerts
- tabs
- filter chips
- sidebar navigation
- topbar

-----------------------------------
OUTPUT
-----------------------------------

Create full high-fidelity UI screens for both Admin and Employee flows.
Keep the design development-friendly and easy to convert into a real web app.