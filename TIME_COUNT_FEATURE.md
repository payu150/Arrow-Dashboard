# EOD Report - Time Count Feature Documentation

## Overview

The Time Count feature adds an additional optional metric for measurable tasks, allowing employees to report total duration of output (in minutes) alongside or instead of count.

---

## Field Definitions

### **1. Time Spent (hours)** - Required
- **Description**: Total hours spent performing the task
- **Example**: If employee spent 4 hours recording videos, enter `4.0`
- **Required**: Yes (for all tasks)
- **Type**: Decimal number
- **Range**: 0 to 24 hours

### **2. Count** - Optional for Measurable Tasks
- **Description**: Quantity of output produced
- **Example**: Number of videos recorded = `5`
- **Required**: No (but either Count OR Time Count must be provided for measurable tasks)
- **Type**: Integer
- **Range**: 0 or greater

### **3. Time Count (minutes)** - Optional for Measurable Tasks
- **Description**: Total duration of all outputs in minutes
- **Example**: Total duration of all 5 videos = `45.5` minutes
- **Required**: No (but either Count OR Time Count must be provided for measurable tasks)
- **Type**: Decimal number
- **Range**: 0 or greater

---

## Example Scenario

### **Task: Video Recording**

**Admin sets:**
- Target: 30 videos (or 30 minutes) for 8 hours
- Target Hours: 8
- Weight: 1.2

**Employee worked 4 hours and fills:**
- Time Spent: `4.0` hours
- Count: `12` videos
- Time Count: `18.5` minutes
- Comment: "Recorded 12 short product demo videos"

**System calculates (internal):**

1. **Pro-rated Target:**
   - Original target: 30 units for 8 hours
   - Employee worked: 4 hours
   - Pro-rated target = (30 / 8) × 4 = **15 units**

2. **Achievement Rates:**
   - Count achievement = (12 / 15) × 100 = **80%**
   - Time Count achievement = (18.5 / 15) × 100 = **123.3%** → Capped at **120%**

3. **Best Performing Metric:**
   - System selects **120%** (Time Count is higher)

4. **Apply Weight:**
   - Weighted productivity = 120 × 1.2 = **144%** → Capped at **120%**
   - Final productivity: **120%**

**Result:** Employee achieved 120% productivity (stored, not shown to employee)

---

## Pro-rated Target Logic

### **Formula**
```
Pro-rated Target = (Original Target / Target Hours) × Time Spent
```

### **Examples**

#### Example 1: Full Day
```
Target: 30 units for 8 hours
Time Spent: 8 hours
Pro-rated Target = (30 / 8) × 8 = 30 units
```

#### Example 2: Half Day
```
Target: 30 units for 8 hours
Time Spent: 4 hours
Pro-rated Target = (30 / 8) × 4 = 15 units
```

#### Example 3: Overtime
```
Target: 30 units for 8 hours
Time Spent: 10 hours
Pro-rated Target = (30 / 8) × 10 = 37.5 units
```

---

## Productivity Calculation Logic

### **Step 1: Calculate Pro-rated Target**
```typescript
const proratedTarget = (originalTarget / targetHours) * timeSpent;
```

### **Step 2: Calculate Achievement Rates**
```typescript
// For Count
const countAchievementRate = (count / proratedTarget) × 100;

// For Time Count
const timeCountAchievementRate = (timeCount / proratedTarget) × 100;
```

### **Step 3: Select Best Performing Metric**
```typescript
if (both count AND timeCount provided) {
  taskScore = Math.max(countAchievementRate, timeCountAchievementRate);
} else if (only count provided) {
  taskScore = countAchievementRate;
} else if (only timeCount provided) {
  taskScore = timeCountAchievementRate;
}

// Cap at 120%
taskScore = Math.min(taskScore, 120);
```

### **Step 4: Apply Weight**
```typescript
const weightedScore = taskScore × weight;
// Final capping at 120%
const finalProductivity = Math.min(Math.round(weightedScore), 120);
```

---

## Real-World Examples

### **Example 1: Video Recording**

**Task Details:**
- Task: Record product demo videos
- Target: 20 videos for 8 hours
- Weight: 1.2

**Employee Input:**
- Time Spent: 6 hours
- Count: 18 videos
- Time Count: 25.5 minutes total
- Comment: "Recorded 18 short demos"

**Calculation:**
```
Pro-rated Target = (20 / 8) × 6 = 15 videos

Count Achievement = (18 / 15) × 100 = 120%
Time Count Achievement = (25.5 / 15) × 100 = 170% → Capped at 120%

Selected: 120% (both at max)
Weighted: 120 × 1.2 = 144% → Capped at 120%

Final Productivity: 120%
```

### **Example 2: Content Writing**

**Task Details:**
- Task: Write blog articles
- Target: 5 articles for 8 hours
- Weight: 1.0

**Employee Input:**
- Time Spent: 4 hours
- Count: 2 articles
- Time Count: Not applicable (left empty)
- Comment: "Completed 2 full articles"

**Calculation:**
```
Pro-rated Target = (5 / 8) × 4 = 2.5 articles

Count Achievement = (2 / 2.5) × 100 = 80%
Time Count: Not provided

Selected: 80% (only count available)
Weighted: 80 × 1.0 = 80%

Final Productivity: 80%
```

### **Example 3: Audio Editing**

**Task Details:**
- Task: Edit podcast episodes
- Target: 60 minutes of edited audio for 8 hours
- Weight: 1.3

**Employee Input:**
- Time Spent: 5 hours
- Count: Not applicable (left empty)
- Time Count: 50 minutes
- Comment: "Edited 2 episodes totaling 50 minutes"

**Calculation:**
```
Pro-rated Target = (60 / 8) × 5 = 37.5 minutes

Count: Not provided
Time Count Achievement = (50 / 37.5) × 100 = 133.3% → Capped at 120%

Selected: 120% (only time count available, capped)
Weighted: 120 × 1.3 = 156% → Capped at 120%

Final Productivity: 120%
```

---

## Validation Rules

### **Time Spent**
- ✅ Required for all tasks
- ✅ Must be > 0 and ≤ 24
- ✅ Can be decimal (0.5, 1.5, etc.)
- ❌ Cannot submit without time spent

### **Count & Time Count (Measurable Tasks)**
- ✅ At least ONE must be provided
- ✅ Both can be provided (system picks better)
- ✅ Can be 0 or greater
- ❌ Cannot leave both empty for measurable tasks

### **Comment**
- ✅ Always optional
- ✅ No character limit
- ✅ Recommended for context

---

## UI/UX Design

### **Layout for Measurable Tasks**
```
┌─────────────────────────────────────────────────────────────┐
│ Task: Video Recording [Measurable] Target: 30               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Time Spent (hrs) *   Count (Optional)   Time Count (min)   │
│ [____4.0_____]       [_____12____]      [_____18.5____]    │
│                                                             │
│ Comment (Optional)                                          │
│ [___Recorded 12 short product demo videos______________]   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### **Layout for Non-Measurable Tasks**
```
┌─────────────────────────────────────────────────────────────┐
│ Task: Code Review [Non-Measurable]                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Time Spent (hrs) *   Comment (Optional)                    │
│ [____2.5_____]       [___Reviewed pull requests_______]    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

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
  
  -- Employee inputs
  time_spent              DECIMAL(4,2) NOT NULL,    -- Hours (e.g., 4.5)
  count                   INTEGER,                   -- Quantity (e.g., 12)
  time_count              DECIMAL(10,2),            -- Minutes (e.g., 18.5)
  comment                 TEXT,
  
  -- System calculations (NOT shown to employee)
  prorated_target         DECIMAL(10,2),            -- Calculated target
  count_achievement       DECIMAL(5,2),             -- Count achievement %
  time_count_achievement  DECIMAL(5,2),             -- Time count achievement %
  selected_metric         VARCHAR(20),              -- 'count' or 'time_count'
  task_score              DECIMAL(5,2),             -- Selected best score
  productivity_percentage DECIMAL(5,2),             -- Final weighted productivity
  
  created_at              TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(employee_id, date, task_id)
);
```

### **Tasks Table Update**
```sql
ALTER TABLE tasks ADD COLUMN target_hours DECIMAL(4,2) DEFAULT 8;

-- Example data
UPDATE tasks SET target_hours = 8 WHERE id = 'T1';  -- 8-hour workday
UPDATE tasks SET target_hours = 4 WHERE id = 'T2';  -- 4-hour part-time
```

---

## Backend API

### **Submit EOD Endpoint**
```typescript
POST /api/employee/eod-submit

Request Body:
{
  "date": "2026-04-17",
  "entries": [
    {
      "projectId": "P1",
      "taskId": "T1",
      "timeSpent": 4.0,
      "count": 12,
      "timeCount": 18.5,
      "comment": "Recorded 12 short product demo videos"
    },
    {
      "projectId": "P2",
      "taskId": "T2",
      "timeSpent": 2.5,
      "count": null,
      "timeCount": null,
      "comment": "Code review"
    }
  ]
}

Backend Processing:
1. Validate inputs
2. Fetch task details (target, targetHours, weight)
3. Calculate pro-rated target
4. Calculate count achievement rate
5. Calculate time count achievement rate
6. Select best performing metric
7. Apply weight and cap
8. Store all values in database

Response:
{
  "success": true,
  "message": "EOD submitted successfully",
  "entriesCount": 2,
  "entries": [
    {
      "taskId": "T1",
      "proratedTarget": 15,
      "countAchievement": 80,
      "timeCountAchievement": 120,
      "selectedMetric": "time_count",
      "productivity": 120  // NOT sent to frontend
    },
    {
      "taskId": "T2",
      "productivity": 100  // NOT sent to frontend
    }
  ]
}
```

---

## Admin View Integration

### **EOD Monitoring Dashboard**

Admin can see detailed breakdown:

```
Employee: Jane Smith | Date: 2026-04-17

┌──────────────────────────────────────────────────────────────────────────┐
│ Task: Video Recording                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ Time Spent: 4 hours                                                      │
│ Count: 12 videos                  Achievement: 80%                       │
│ Time Count: 18.5 minutes          Achievement: 120% (Capped)  ✓ USED   │
│ Pro-rated Target: 15 units (from 30 units @ 8hrs)                       │
│ Task Score: 120%                                                         │
│ Weight: 1.2                                                              │
│ Weighted Productivity: 120% (Capped)                                    │
└──────────────────────────────────────────────────────────────────────────┘

Overall Employee Productivity: 115%
```

---

## Benefits

### **For Employees:**
✅ **Flexibility** - Choose between count or time count based on task nature  
✅ **Fairness** - Best performance metric is used automatically  
✅ **No Pressure** - Productivity hidden from view  
✅ **Accurate Reporting** - Can report what's most measurable  

### **For Admins:**
✅ **Comprehensive Data** - Multiple metrics for better insights  
✅ **Fair Evaluation** - Pro-rated targets based on actual time  
✅ **Automatic Selection** - System picks best performance  
✅ **Detailed Analytics** - See which metric drives productivity  

### **For System:**
✅ **Intelligent** - Automatically selects optimal metric  
✅ **Flexible** - Supports various task types  
✅ **Accurate** - Pro-rated targets ensure fairness  
✅ **Scalable** - Works with any target configuration  

---

## Use Cases

### **Video Recording**
- Count: Number of videos
- Time Count: Total duration in minutes

### **Audio Production**
- Count: Number of audio files
- Time Count: Total audio minutes

### **Data Entry**
- Count: Number of records entered
- Time Count: N/A (not applicable)

### **Content Writing**
- Count: Number of articles
- Time Count: N/A

### **Translation**
- Count: Number of documents
- Time Count: Total word count (as minutes proxy)

### **Design Work**
- Count: Number of designs
- Time Count: N/A

---

## Summary

**Time Count Feature:**
- ✅ Optional field for measurable tasks (minutes)
- ✅ Pro-rated targets based on actual hours worked
- ✅ Automatic selection of best-performing metric
- ✅ Weighted productivity calculation
- ✅ Capped at 120% to prevent inflation
- ✅ Hidden from employee view
- ✅ Visible to admin with full breakdown

**Formula:**
```
Productivity = MIN(MAX(count_rate, time_count_rate) × weight, 120)

Where:
- count_rate = (count / prorated_target) × 100
- time_count_rate = (time_count / prorated_target) × 100
- prorated_target = (target / target_hours) × time_spent
- weight = admin-defined task weight
```

---

*Time Count feature provides flexible, fair, and accurate productivity tracking for diverse task types.*
