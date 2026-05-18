# EOD Report - Task Handling Logic

## Overview

The EOD Report form is designed to allow employees to quickly fill in their work details for **all assigned tasks** in a single, streamlined form. Tasks are **pre-filled automatically** based on admin assignments.

---

## How It Works

### 1. **All Assigned Tasks Pre-filled**

When an employee opens the EOD Report page:
- ✅ The system **automatically loads ALL tasks** assigned to the employee
- ✅ Each **project-task combination** appears pre-filled
- ✅ Employee does **NOT need to add tasks manually**
- ✅ Tasks are **grouped by project** for easy organization

### 2. **Pre-filled Information**

For each task, the following is **automatically filled**:
- **Project Name** (read-only)
- **Task Name** (read-only)
- **Task Type** (Measurable / Non-Measurable badge)
- **Target** (if task is measurable)

### 3. **Employee Input Required**

#### **For Measurable Tasks:**
Employee must enter:
1. ✅ **Time Spent** (hours) - Required
2. ✅ **Count/Quantity Completed** - Required
3. ✅ **Comment** - Optional

#### **For Non-Measurable Tasks:**
Employee must enter:
1. ✅ **Time Spent** (hours) - Required
2. ✅ **Comment** - Optional

---

## Multiple Assigned Tasks Scenario

### Example: Employee Assigned 5 Tasks Across 3 Projects

**Project A:**
- Task 1: Design UI Mockups (Non-Measurable)
- Task 2: Create 10 Wireframes (Measurable, Target: 10)

**Project B:**
- Task 3: Code Review (Non-Measurable)
- Task 4: Write Test Cases (Measurable, Target: 20)

**Project C:**
- Task 5: Documentation (Non-Measurable)

### What Employee Sees in EOD Report:

```
┌─────────────────────────────────────────────────────┐
│ PROJECT A                                    2 Tasks│
├─────────────────────────────────────────────────────┤
│ Task: Design UI Mockups [Non-Measurable]          │
│ ┌──────────────┬─────────────────────────────────┐ │
│ │ Time (hrs)   │ Comment                         │ │
│ │ [____]       │ [__________________________]    │ │
│ └──────────────┴─────────────────────────────────┘ │
│                                                     │
│ Task: Create 10 Wireframes [Measurable] Target: 10│
│ ┌──────────────┬──────────────┬──────────────────┐ │
│ │ Time (hrs)   │ Count        │ Comment          │ │
│ │ [____]       │ [____]       │ [____________]   │ │
│ └──────────────┴──────────────┴──────────────────┘ │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ PROJECT B                                    2 Tasks│
├─────────────────────────────────────────────────────┤
│ Task: Code Review [Non-Measurable]                 │
│ ┌──────────────┬─────────────────────────────────┐ │
│ │ Time (hrs)   │ Comment                         │ │
│ │ [____]       │ [__________________________]    │ │
│ └──────────────┴─────────────────────────────────┘ │
│                                                     │
│ Task: Write Test Cases [Measurable] Target: 20    │
│ ┌──────────────┬──────────────┬──────────────────┐ │
│ │ Time (hrs)   │ Count        │ Comment          │ │
│ │ [____]       │ [____]       │ [____________]   │ │
│ └──────────────┴──────────────┴──────────────────┘ │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ PROJECT C                                    1 Task │
├─────────────────────────────────────────────────────┤
│ Task: Documentation [Non-Measurable]               │
│ ┌──────────────┬─────────────────────────────────┐ │
│ │ Time (hrs)   │ Comment                         │ │
│ │ [____]       │ [__________________________]    │ │
│ └──────────────┴─────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

---

## Data Flow

### 1. **Page Load**
```typescript
// System automatically fetches all active task assignments
const myActiveTasks = await getTaskAssignments(employeeId, 'Active');

// Pre-fill task entries
const taskEntries = myActiveTasks.map(assignment => ({
  projectId: assignment.projectId,
  projectName: assignment.project.name,  // Pre-filled
  taskId: assignment.taskId,
  taskName: assignment.task.name,        // Pre-filled
  taskType: assignment.task.type,        // Pre-filled
  target: assignment.task.target,        // Pre-filled
  weight: assignment.task.weight,        // Admin-defined
  timeSpent: '',                         // Employee fills
  count: '',                             // Employee fills (if measurable)
  comment: ''                            // Employee fills (optional)
}));
```

### 2. **Employee Fills Data**
```typescript
// Employee worked on 3 out of 5 tasks today
Task 1: timeSpent = 2.5 hours
Task 2: timeSpent = 4 hours, count = 8
Task 4: timeSpent = 1.5 hours, count = 15

// Task 3 and Task 5: Left blank (didn't work on them)
```

### 3. **Form Validation**
```typescript
// At least one task must have time spent
if (no tasks have timeSpent > 0) {
  error: "Please enter time spent for at least one task"
}

// For filled tasks
for each task with timeSpent:
  - timeSpent must be > 0 and <= 24
  - if measurable: count must be >= 0
```

### 4. **Productivity Calculation (Internal)**
```typescript
// For each submitted task, calculate productivity
function calculateProductivity(task) {
  const weight = task.weight; // Admin-defined
  let taskScore = 100; // Base score
  
  if (task.type === 'Measurable' && task.target) {
    // Achievement rate
    const achievementRate = (task.count / task.target) * 100;
    taskScore = Math.min(achievementRate, 120); // Cap at 120%
  }
  
  // Apply weight
  const weightedScore = taskScore * weight;
  
  return Math.round(weightedScore);
}

// Example calculations:
Task 2: (8/10) × 100 = 80% achievement × 1.2 weight = 96% productivity
Task 4: (15/20) × 100 = 75% achievement × 1.2 weight = 90% productivity
Task 1: 100% base score × 1.0 weight = 100% productivity
```

### 5. **Submission**
```typescript
// Submit only tasks that have time spent filled
const submissions = [];

submissions.push({
  date: '2026-04-17',
  projectId: 'P1',
  taskId: 'T1',
  timeSpent: 2.5,
  count: null,
  comment: '',
  productivity: 100  // Internal, NOT shown to employee
});

submissions.push({
  date: '2026-04-17',
  projectId: 'P1',
  taskId: 'T2',
  timeSpent: 4,
  count: 8,
  comment: 'Completed 8 wireframes',
  productivity: 96   // Internal, NOT shown to employee
});

submissions.push({
  date: '2026-04-17',
  projectId: 'P2',
  taskId: 'T4',
  timeSpent: 1.5,
  count: 15,
  comment: 'Wrote test cases for login module',
  productivity: 90   // Internal, NOT shown to employee
});

// Save to database
await saveEODEntries(submissions);
```

---

## Productivity Calculation Details

### **Weighted Productivity Formula**

```
For Measurable Tasks:
productivity = (count / target) × 100 × weight

For Non-Measurable Tasks:
productivity = 100 × weight

Final Score:
- Capped at 120% for over-achievement
- Rounded to nearest integer
```

### **Example Calculations**

#### Example 1: Measurable Task - Met Target
```
Task: Create 10 Wireframes
- Target: 10
- Count Achieved: 10
- Weight: 1.2 (admin-defined)

Calculation:
(10 / 10) × 100 × 1.2 = 120%

Productivity: 120%
```

#### Example 2: Measurable Task - Exceeded Target
```
Task: Write Test Cases
- Target: 20
- Count Achieved: 25
- Weight: 1.2

Calculation:
(25 / 20) × 100 × 1.2 = 150%
Capped at 120%

Productivity: 120%
```

#### Example 3: Measurable Task - Below Target
```
Task: Create Reports
- Target: 15
- Count Achieved: 10
- Weight: 1.2

Calculation:
(10 / 15) × 100 × 1.2 = 80%

Productivity: 80%
```

#### Example 4: Non-Measurable Task
```
Task: Code Review
- Weight: 1.0

Calculation:
100 × 1.0 = 100%

Productivity: 100%
```

---

## Employee View vs Admin View

### **Employee Sees:**
✅ Date selection  
✅ All assigned tasks pre-filled  
✅ Input fields for time/count  
✅ Comment field  
✅ Submit button  

❌ **Does NOT see productivity**  
❌ **Does NOT see weights**  
❌ **Does NOT see calculations**  

### **Admin Sees (in EOD Monitoring):**
✅ All employee submissions  
✅ Time spent per task  
✅ Count achieved (if measurable)  
✅ **Productivity percentage**  
✅ **Weighted scores**  
✅ **Overall employee productivity**  
✅ Performance trends  
✅ Target achievement rates  

---

## Validation Rules

### **Time Spent**
- ✅ Must be a positive number
- ✅ Must be ≤ 24 hours per task
- ✅ Can be decimal (0.5, 1.5, 2.0, etc.)
- ❌ Cannot be negative
- ❌ Cannot exceed 24

### **Count (Measurable Tasks Only)**
- ✅ Must be entered if task is measurable AND time spent is filled
- ✅ Must be ≥ 0
- ✅ Can exceed target (over-achievement)
- ❌ Cannot be negative

### **Comments**
- ✅ Optional for all tasks
- ✅ No character limit
- ✅ Recommended for clarity

### **Overall**
- ✅ At least one task must have time spent entered
- ✅ Employee can skip tasks they didn't work on
- ❌ Cannot submit empty form (no tasks filled)

---

## User Experience Flow

### **Step 1: Open EOD Report**
1. Employee clicks "Submit EOD Report" button
2. Redirected to `/eod-report`
3. All assigned tasks load automatically
4. Tasks grouped by project

### **Step 2: Review Pre-filled Tasks**
1. Employee sees all their tasks organized by project
2. Each task shows:
   - Project name
   - Task name
   - Task type badge
   - Target (if measurable)

### **Step 3: Fill in Work Details**
1. For each task worked on today:
   - Enter time spent
   - Enter count (if measurable)
   - Add optional comment
2. Leave blank any tasks not worked on

### **Step 4: Submit**
1. Click "Submit EOD Report"
2. System validates inputs
3. If valid:
   - Calculate productivity internally
   - Save to database
   - Show success message
   - Redirect to dashboard
4. If invalid:
   - Show error message
   - Highlight problematic fields

---

## Benefits of This Approach

### **For Employees:**
✅ **Fast & Easy** - No need to select tasks manually  
✅ **Clear Overview** - See all tasks at once  
✅ **Flexible** - Fill only what you worked on  
✅ **Organized** - Tasks grouped by project  
✅ **No Complexity** - Simple, straightforward inputs  

### **For Admins:**
✅ **Complete Data** - All tasks tracked  
✅ **Accurate Metrics** - Weighted productivity  
✅ **Task-level Insights** - Granular performance data  
✅ **Target Tracking** - Monitor achievement rates  
✅ **Trend Analysis** - Identify patterns  

### **For System:**
✅ **Data Integrity** - Pre-filled ensures accuracy  
✅ **Consistency** - Same format for all employees  
✅ **Automation** - Less manual entry errors  
✅ **Scalability** - Works with any number of tasks  

---

## Database Schema

### **EOD Entries Table**
```sql
CREATE TABLE eod_entries (
  id                      UUID PRIMARY KEY,
  employee_id             UUID REFERENCES employees(id),
  date                    DATE NOT NULL,
  project_id              UUID REFERENCES projects(id),
  task_id                 UUID REFERENCES tasks(id),
  time_spent              DECIMAL(4,2) NOT NULL,  -- Hours (e.g., 2.5)
  count                   INTEGER,                 -- Null for non-measurable
  comment                 TEXT,
  productivity_percentage DECIMAL(5,2),            -- NOT shown to employee
  created_at              TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(employee_id, date, task_id) -- One entry per task per day
);
```

### **Sample Data**
```sql
-- Employee filled EOD for 3 tasks on 2026-04-17
INSERT INTO eod_entries VALUES
  ('uuid1', 'emp2', '2026-04-17', 'P1', 'T1', 2.5, NULL, '', 100.00),
  ('uuid2', 'emp2', '2026-04-17', 'P1', 'T2', 4.0, 8, 'Completed 8 wireframes', 96.00),
  ('uuid3', 'emp2', '2026-04-17', 'P2', 'T4', 1.5, 15, 'Test cases for login', 90.00);
```

---

## Backend Integration

### **API Endpoint: Load EOD Form**
```typescript
GET /api/employee/eod-form?date=2026-04-17

Response:
{
  "date": "2026-04-17",
  "tasks": [
    {
      "assignmentId": "A1",
      "projectId": "P1",
      "projectName": "Website Redesign",
      "taskId": "T1",
      "taskName": "Design UI Mockups",
      "taskType": "Non-Measurable",
      "weight": 1.0
    },
    {
      "assignmentId": "A2",
      "projectId": "P1",
      "projectName": "Website Redesign",
      "taskId": "T2",
      "taskName": "Create Wireframes",
      "taskType": "Measurable",
      "target": 10,
      "weight": 1.2
    },
    ...
  ]
}
```

### **API Endpoint: Submit EOD**
```typescript
POST /api/employee/eod-submit

Request:
{
  "date": "2026-04-17",
  "entries": [
    {
      "projectId": "P1",
      "taskId": "T1",
      "timeSpent": 2.5,
      "count": null,
      "comment": ""
    },
    {
      "projectId": "P1",
      "taskId": "T2",
      "timeSpent": 4.0,
      "count": 8,
      "comment": "Completed 8 wireframes"
    }
  ]
}

Backend Processing:
1. Validate inputs
2. Calculate productivity for each entry
3. Save to database with productivity
4. Return success

Response:
{
  "success": true,
  "message": "EOD submitted successfully",
  "entriesCount": 2
}
```

---

## Summary

**EOD Report Task Handling:**
1. ✅ All assigned tasks **pre-filled automatically**
2. ✅ Grouped by **project** for clarity
3. ✅ Employee fills **time + count** (if measurable)
4. ✅ Can skip tasks **not worked on**
5. ✅ **Weighted productivity** calculated internally
6. ✅ Productivity **NOT shown to employee**
7. ✅ **Single submit** for all tasks
8. ✅ **Fast, simple, efficient** workflow

---

*This design ensures employees can quickly fill their EOD while the system captures detailed, weighted productivity metrics for admin analysis.*
