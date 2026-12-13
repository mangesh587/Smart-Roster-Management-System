# README Questionnaire

### 1. How did you model employees, brands, processes, pods, and their relationships?

I kept employees and brands as separate entities because one employee can be associated with multiple brands, and one brand can have multiple employees.

Each brand contains its pod and a list of processes. Every process has its own requirements, such as operating days, minimum staff requirements, and whether it operates on public holidays.

Employees have their own weekly offs and brand/process assignments. This makes it easier to check whether an employee is eligible and available before assigning work.

I used MongoDB collections and Mongoose models to keep these records manageable and connected. I chose this approach because the number of employees, brands, and processes can change, so I did not want to hardcode these relationships.

---

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?

The user selects a month and year and starts roster generation. The backend then checks the available employees, brands, processes, weekly offs, approved leaves, public holidays, and process operating days.

For each date and process, the system identifies employees who are eligible and available. It then assigns employees while checking the minimum staffing requirement and ensuring that one employee does not receive more than one process assignment on the same day.

After assignments are made, the system checks whether the required staffing level has been achieved. If it has not, the system records a coverage conflict instead of treating the roster as fully covered.

The generated roster and conflict information are saved in MongoDB. This allows the user to review the result rather than depending only on a temporary screen display.

---

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

I did not want to use completely separate roster-generation systems for these two cases.

Instead, I handled the difference through the employee assignments and minimum staffing requirements configured for each process.

For a single-resource process, the system checks whether the assigned employee is available and eligible. For a process requiring multiple employees, it tries to allocate the required number of available employees.

This approach keeps the generation logic reusable. The main difference comes from the staffing requirement and the number of eligible employees available, rather than maintaining two separate algorithms.

---

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

The system should not assign that employee just to make the roster look complete.

It checks availability before making an assignment. If the employee is on approved leave, weekly off, or otherwise unavailable under the configured rules, that employee is excluded from the available pool for that day.

If there is no other eligible employee who can cover the process, the system records a coverage conflict. This makes the shortage visible to the operations team so that they can take action.

I preferred showing an actual staffing shortage instead of creating an invalid assignment.

---

### 5. How does your system handle conflicting requirements or insufficient staffing?

The system checks different conditions before assigning employees, including weekly offs, approved leave, public holidays, process operating days, employee assignments, and minimum staffing requirements.

Sometimes all requirements cannot be satisfied together. For example, a process may require employees on a day when the available employees are on leave or weekly off.

In such cases, the system records a coverage conflict with information about the required and available staffing. It does not silently ignore the shortage.

I have kept conflict review and resolution under human control because the system cannot always understand the operational importance of every situation. An operations user can review the conflict and decide what action is appropriate.

---

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?

I automated the repetitive parts of roster management, such as checking employee availability, applying weekly-off and holiday rules, checking process operating days, assigning employees, generating monthly rosters, and identifying staffing conflicts.

I kept decisions such as configuring employees and processes, approving leave, reviewing conflicts, and making manual corrections under human control.

My reason is that roster generation involves many repetitive checks that can be handled consistently by software. However, some operational decisions require business understanding and judgment.

I wanted the system to reduce manual scheduling work without completely removing the operations team's control.

---

### 7. If the company doubled its team and brand count, what would you change about your solution?

If the number of employees and brands doubled, I would first review the performance of the roster-generation algorithm and database queries.

I would improve database indexing, optimize employee and process lookups, and avoid repeatedly fetching the same information during roster generation.

I would also consider processing larger rosters in smaller batches and introducing background jobs so that users do not have to wait for a long generation process to finish.

As the system grows, I would also improve logging, testing, and monitoring. I would prefer making these improvements while keeping the existing business rules and data model understandable.

---

### 8. If you had one additional week to work on this, what would you improve first?

I would first focus on improving the reliability of roster generation and testing more real-world scheduling scenarios.

I would add more test cases for situations such as employees handling multiple processes, insufficient staffing, overlapping leave requests, public holidays, and brands with different staffing requirements.

I would also improve the conflict-resolution experience so that operations users can understand why a conflict occurred and what options are available to resolve it, also works on the admin and employees interfaces with there authentication.

Finally, I would spend time testing the application on different mobile screen sizes and improving the user experience wherever necessary.


I would prioritize correctness and usability before adding more features because a roster management system is only useful when its generated schedules can be trusted.
