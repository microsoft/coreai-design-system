---
id: date-time-picker
title: DateTimePicker
summary: 'Native browser input for picking a date, time, or related value.'
resources: []
related:
  - Input
  - Field
reference:
  component: components-datetimepicker
---

## Best practices

### Do

- Choose the type that matches the precision you need: date, time, datetime-local, month, or week.
- Use min and max to limit values to a valid range, and update them from each other when collecting a start and end value.
- Put DateTimePicker in a Field and pass the onValidationResult error to the Field’s validation state and message.
- Set clearable when the value is optional so people can clear it or reset it to the default value.
- Create Date values from local date fields, such as `new Date(2026, 6, 29)`.

### Don't

- Create Date values by parsing date-only ISO strings, such as `new Date("2026-07-29")`, because the day can shift in some time zones.
- Expect a custom calendar or clock; the picker UI comes from the browser and varies by browser and operating system.
- Compare time values as full Date objects; the date portion is filled in with the day each value was parsed.
