# Style Guide - Quick Reference

> A visual quick reference for designers and developers

---

## 🎨 Color Palette

### Primary Colors
```
Blue 50:  #EFF6FF  ████ Very light blue (backgrounds)
Blue 100: #DBEAFE  ████ Light blue (hover states)
Blue 600: #2563EB  ████ Primary blue (buttons, links)
Blue 700: #1D4ED8  ████ Dark blue (hover)
```

### Status Colors

#### Success / Present / Active / Completed
```
Green 50:  #F0FDF4  ████ Background
Green 600: #16A34A  ████ Text/Border
```
**Usage**: Attendance (Present), Employee Status (Active), Tasks (Completed), EOD (Submitted)

#### Error / Absent / Missing
```
Red 50:  #FEF2F2  ████ Background
Red 600: #DC2626  ████ Text/Border
```
**Usage**: Attendance (Absent), EOD (Missing), Errors, Delete actions

#### Warning / Half Day / Pending
```
Yellow 50:  #FEFCE8  ████ Background
Yellow 600: #CA8A04  ████ Text/Border
```
**Usage**: Attendance (Half Day), Tasks (Pending), Warnings, Alerts

#### Info / Leave
```
Blue 50:  #EFF6FF  ████ Background
Blue 600: #2563EB  ████ Text/Border
```
**Usage**: Attendance (Leave), Information messages, In Progress tasks

#### Neutral / Inactive
```
Gray 50:  #F9FAFB  ████ Background
Gray 600: #4B5563  ████ Text/Border
```
**Usage**: Inactive employees, Disabled states, Default badges

### Text Colors
```
Primary:   #111827  ████ gray-900 (headings, important text)
Secondary: #4B5563  ████ gray-600 (body text, labels)
Tertiary:  #6B7280  ████ gray-500 (captions, hints)
Disabled:  #9CA3AF  ████ gray-400 (disabled text)
```

---

## 📝 Typography

### Font Sizes
```
3xl: 30px  →  Large KPI numbers
2xl: 24px  →  Page titles (h1)
xl:  20px  →  Section headers (h2)
lg:  18px  →  Subsection headers (h3)
base: 16px →  Body text, inputs
sm:  14px  →  Table cells, secondary text
xs:  12px  →  Labels, captions
```

### Font Weights
```
400 (normal)    →  Body text, inputs
500 (medium)    →  Headings, labels, buttons
600 (semibold)  →  Emphasized text
700 (bold)      →  Strong emphasis
```

### Text Styles

```tsx
// Page Title
<h1 className="text-gray-900">Dashboard</h1>
// → 24px, medium, gray-900

// Section Header
<h2 className="text-gray-900">Performance Summary</h2>
// → 20px, medium, gray-900

// Body Text
<p className="text-gray-700">Description text here</p>
// → 16px, normal, gray-700

// Secondary Text
<p className="text-sm text-gray-600">Subtitle or description</p>
// → 14px, normal, gray-600

// Caption
<span className="text-xs text-gray-500">Helper text</span>
// → 12px, normal, gray-500
```

---

## 📏 Spacing

### Spacing Scale
```
space-1:  4px   ▮
space-2:  8px   ▮▮
space-3:  12px  ▮▮▮
space-4:  16px  ▮▮▮▮
space-5:  20px  ▮▮▮▮▮
space-6:  24px  ▮▮▮▮▮▮
space-8:  32px  ▮▮▮▮▮▮▮▮
space-10: 40px  ▮▮▮▮▮▮▮▮▮▮
space-12: 48px  ▮▮▮▮▮▮▮▮▮▮▮▮
```

### Common Usage
```
Component padding:    p-6 (24px)
Card padding:         p-6 (24px)
Page sections:        space-y-6 (24px gap)
Form fields:          space-y-4 (16px gap)
Button padding:       px-4 py-2 (16px x 8px)
Small gaps:           gap-2 (8px)
Medium gaps:          gap-4 (16px)
Large gaps:           gap-6 (24px)
```

---

## 🔘 Buttons

### Primary Button
```tsx
<Button>Save Changes</Button>
```
- Background: Blue 600 (#2563EB)
- Text: White
- Hover: Blue 700
- Height: 40px (default)
- Padding: 16px x 8px
- Border radius: 8px

### Secondary Button
```tsx
<Button variant="secondary">Cancel</Button>
```
- Background: White
- Border: Gray 300
- Text: Gray 700
- Hover: Gray 100

### Destructive Button
```tsx
<Button variant="destructive">Delete</Button>
```
- Background: Red 600
- Text: White
- Hover: Red 700

### Button Sizes
```
Small:   px-3 py-1.5  →  Height: 32px
Default: px-4 py-2    →  Height: 40px
Large:   px-6 py-3    →  Height: 48px
```

---

## 📥 Form Inputs

### Text Input
```
Height: 40px
Padding: 12px
Border: 1px solid gray-300
Border radius: 8px
Background: gray-50
Focus: 2px ring blue-200
```

### Select Dropdown
```
Same as text input
Arrow icon: 20px, gray-400
```

### Date Picker
```
Same as text input
Calendar icon: 20px, gray-400
```

### Input States
```
Default:  border-gray-300, bg-gray-50
Focus:    border-blue-400, ring-2 ring-blue-200
Error:    border-red-300, bg-red-50
Disabled: border-gray-200, bg-gray-100, text-gray-400
```

---

## 🏷️ Badges

### Size & Styling
```
Padding: 4px 12px
Height: 24px
Border radius: 6px
Font size: 12px
Font weight: 500
```

### Variants
```tsx
<Badge variant="success">Active</Badge>
// bg-green-50, text-green-600, border-green-200

<Badge variant="error">Absent</Badge>
// bg-red-50, text-red-600, border-red-200

<Badge variant="warning">Pending</Badge>
// bg-yellow-50, text-yellow-600, border-yellow-200

<Badge variant="info">Leave</Badge>
// bg-blue-50, text-blue-600, border-blue-200

<Badge variant="default">Inactive</Badge>
// bg-gray-50, text-gray-600, border-gray-200
```

---

## 🃏 Cards

### Standard Card
```
Background: white
Border: 1px solid gray-200
Border radius: 12px
Padding: 24px
Shadow: 0 1px 2px rgba(0,0,0,0.05)
```

### Card Header
```
Padding bottom: 16px
Border bottom: 1px solid gray-200
```

### Card Title
```
Font size: 18px
Font weight: 500
Color: gray-900
```

---

## 📊 Stats Card (KPI Widget)

### Structure
```
┌─────────────────────────────┐
│ Label     [Icon in circle]  │
│ 42                          │
│ Subtitle                    │
│ ↑ 5.2% trend                │
└─────────────────────────────┘
```

### Styling
```
Card: white background, border, rounded-lg
Label: text-sm, gray-600
Value: text-3xl, gray-900
Icon container: 48px circle, colored background
Icon: 24px, colored
Subtitle: text-xs, gray-500
Trend: text-sm, colored (green up, red down)
```

---

## 📋 Tables

### Table Structure
```
┌──────────────────────────────────────┐
│ Header Cell (bg-gray-50)             │
├──────────────────────────────────────┤
│ Cell 1                    Actions    │
│ Cell 2                    Actions    │
└──────────────────────────────────────┘
```

### Table Styling
```
Border: 1px solid gray-200
Border radius: 8px
Header background: gray-50
Header text: gray-600, text-xs, uppercase
Row border: 1px solid gray-200
Cell padding: 24px 16px
Row hover: gray-50
```

### Table Actions
```
Icon size: 16px
Padding: 6px
Border radius: 4px
Edit: blue-600, hover bg-blue-50
Delete: red-600, hover bg-red-50
```

---

## 🔔 Alerts

### Alert Structure
```
┌─────────────────────────────────┐
│ [Icon] Title                    │
│        Message text here        │
└─────────────────────────────────┘
```

### Alert Variants
```
Success:  bg-green-50, border-green-200, text-green-600
Error:    bg-red-50, border-red-200, text-red-600
Warning:  bg-yellow-50, border-yellow-200, text-yellow-600
Info:     bg-blue-50, border-blue-200, text-blue-600
```

### Alert Styling
```
Padding: 16px
Border: 1px solid (color-200)
Border radius: 8px
Icon size: 20px
Gap: 12px
Title: text-base, medium, gray-900
Message: text-sm, normal, gray-700
```

---

## 🪟 Modals

### Modal Structure
```
┌─────────────────────┐
│ Title         [×]   │
├─────────────────────┤
│                     │
│ Content             │
│                     │
├─────────────────────┤
│ [Cancel]  [Save]    │
└─────────────────────┘
```

### Modal Styling
```
Background: white
Max width: 500px
Border radius: 12px
Shadow: 0 20px 25px rgba(0,0,0,0.1)
Backdrop: rgba(0,0,0,0.5)

Header:
  Padding: 24px
  Border bottom: 1px solid gray-200

Content:
  Padding: 24px
  Max height: 70vh
  Overflow: auto

Footer:
  Padding: 24px
  Border top: 1px solid gray-200
  Gap: 12px
```

---

## 🔍 Search Bar

### Structure
```
┌─────────────────────────────┐
│ 🔍 Search...                │
└─────────────────────────────┘
```

### Styling
```
Height: 40px
Padding left: 40px (for icon)
Padding right: 16px
Icon: 20px, gray-400, absolute left-12px
Border: 1px solid gray-300
Border radius: 8px
Focus: ring-2 ring-blue-200
```

---

## 📱 Responsive Breakpoints

```
Mobile:        < 640px    (sm)
Tablet:        640px+     (md: 768px)
Desktop:       1024px+    (lg)
Large Desktop: 1280px+    (xl)
Extra Large:   1536px+    (2xl)
```

### Grid Patterns
```tsx
// 4-column grid
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"

// 2-column grid
className="grid grid-cols-1 lg:grid-cols-2 gap-6"

// 3-column grid
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
```

---

## 🎯 Icon Sizes

```
Small:   16px  (w-4 h-4)   →  Table actions, inline icons
Default: 20px  (w-5 h-5)   →  Buttons, inputs, alerts
Medium:  24px  (w-6 h-6)   →  Stats cards, headers
Large:   32px  (w-8 h-8)   →  Large buttons
XLarge:  48px  (w-12 h-12) →  Empty states, illustrations
```

---

## 🌈 Shadow Scale

```
sm:  0 1px 2px rgba(0,0,0,0.05)        →  Subtle
md:  0 4px 6px rgba(0,0,0,0.1)         →  Cards
lg:  0 10px 15px rgba(0,0,0,0.1)       →  Dropdowns
xl:  0 20px 25px rgba(0,0,0,0.1)       →  Modals
```

---

## ⭕ Border Radius

```
sm:   6px   →  Small elements
md:   8px   →  Inputs, buttons
lg:   10px  →  Cards
xl:   12px  →  Large cards
2xl:  16px  →  Containers
full: 9999px →  Pills, circles
```

---

## 🎭 Hover & Focus States

### Button Hover
```
Primary:     bg-blue-700 (darker)
Secondary:   bg-gray-100 (light gray)
Destructive: bg-red-700 (darker)
```

### Input Focus
```
Border: blue-400
Ring: 2px blue-200
Outline: none
```

### Link Hover
```
Primary links:   blue-700 (darker)
Secondary links: gray-900 (darker)
Underline:       on hover
```

### Row Hover (Tables)
```
Background: gray-50
Transition: 150ms
```

---

## ⚡ Transitions

```
Fast:    150ms  →  Hover states
Default: 200ms  →  General transitions
Slow:    300ms  →  Modals, dropdowns

Easing:  cubic-bezier(0.4, 0, 0.2, 1)
```

---

## 📐 Common Layouts

### Page Layout
```tsx
<div className="space-y-6">
  {/* Header */}
  <div className="flex items-center justify-between">
    <div>
      <h1>Page Title</h1>
      <p className="text-sm text-gray-600">Description</p>
    </div>
    <Button>Action</Button>
  </div>

  {/* Stats Grid */}
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    <StatsCard {...} />
  </div>

  {/* Content */}
  <Card>...</Card>
</div>
```

### Form Layout
```tsx
<form className="space-y-4">
  <Input label="Field 1" />
  <Input label="Field 2" />
  <Select label="Field 3" />
  
  <div className="flex gap-3 pt-4">
    <Button variant="secondary">Cancel</Button>
    <Button type="submit">Save</Button>
  </div>
</form>
```

---

## ✅ Accessibility

### Focus Indicators
```
All interactive elements must have visible focus
Ring: 2px offset, color-200
```

### Color Contrast
```
Normal text:  4.5:1 minimum
Large text:   3:1 minimum
UI elements:  3:1 minimum
```

### ARIA Labels
```
Icons without text: aria-label
Form inputs: associated <label>
Buttons: descriptive text or aria-label
```

---

## 🎨 Status Color Usage Matrix

| Element | Present/Active | Absent/Error | Half Day/Pending | Leave/Info | Inactive |
|---------|---------------|--------------|------------------|------------|----------|
| Badge | Green | Red | Yellow | Blue | Gray |
| Alert | Green | Red | Yellow | Blue | - |
| Icon | Green | Red | Yellow | Blue | Gray |
| Progress | Green | Red | Yellow | Blue | Gray |
| Border | Green-200 | Red-200 | Yellow-200 | Blue-200 | Gray-200 |
| Background | Green-50 | Red-50 | Yellow-50 | Blue-50 | Gray-50 |
| Text | Green-600 | Red-600 | Yellow-600 | Blue-600 | Gray-600 |

---

**Quick Tip**: Copy this guide to your design tools for consistent implementation!

*For complete documentation, see DESIGN_SYSTEM.md*
