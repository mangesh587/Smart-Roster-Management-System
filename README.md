# Smart Roster Management System

A full-stack workforce scheduling application designed to automate employee roster generation based on operational requirements, employee availability, brand processes, weekly offs, leaves and public holidays.

The system helps operations teams manage employees, configure brands and processes, generate monthly rosters, monitor staffing coverage and resolve scheduling conflicts.

**Live Application:** [Smart Roster Management System](https://smartroster-brown.vercel.app/)


---

## 1. Key Features

- **Dashboard:** Workforce statistics, active brands, working employees and coverage conflicts.
- **Employee Management:** Add, edit, delete and manage employee assignments.
- **Brand & Process Management:** Configure brands, operational pods, processes and minimum staffing requirements.
- **Automatic Roster Generation:** Generate monthly employee schedules based on operational requirements.
- **Leave Management:** Manage employee leave and Comp-Off records.
- **Public Holiday Management:** Add, update and manage public holidays.
- **Coverage Conflict Detection:** Identify insufficient staffing and display coverage issues.
- **Manual Conflict Resolution:** Update employee assignments to resolve staffing shortages.
- **Responsive Interface:** Desktop and mobile-friendly navigation and layouts.

---

## 2. Technology Stack

| Technology    | Purpose                       |
| ------------- | ----------------------------- |
| React.js      | Frontend development          |
| Vite          | Frontend build tool           |
| JavaScript    | Application logic             |
| CSS3          | Styling and responsive design |
| Lucide React  | Icons                         |
| Recharts      | Dashboard visualization       |
| Axios         | API communication             |
| Node.js       | Backend runtime               |
| Express.js    | REST API                      |
| MongoDB Atlas | Database                      |
| Mongoose      | Database modeling             |
| Git & GitHub  | Version control               |
| Vercel        | Frontend hosting              |
| Render        | Backend hosting               |

---

## 3. Project Structure

```text
Smart-Roster-Management-System/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── api.js
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   ├── seed.js
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 4. Working Algorithm and System Flowchart

The Smart Roster Management System follows a structured scheduling algorithm to generate monthly employee rosters while maintaining workforce availability and minimum staffing requirements.

### System Workflow

```mermaid
flowchart TD
    A([Start]) --> B[Open Smart Roster Application]
    B --> C[Load Data from MongoDB]
    C --> D[Display Dashboard]

    D --> E[Configure Employees]
    D --> F[Configure Brands and Processes]
    D --> G[Configure Weekly Offs]
    D --> H[Manage Leaves and Comp-Off]
    D --> I[Manage Public Holidays]

    E --> J[Generate Monthly Roster]
    F --> J
    G --> J
    H --> J
    I --> J

    J --> K[Select Month and Year]
    K --> L[Read Employee and Operational Data]
    L --> M[Process Each Date and Brand Process]

    M --> N{Is Process Operating Today?}
    N -- No --> M
    N -- Yes --> O{Is Holiday Rule Applicable?}

    O -- Yes --> P[Apply Holiday Restriction]
    O -- No --> Q[Check Employee Availability]
    P --> Q

    Q --> R[Exclude Weekly Off and Approved Leave]
    R --> S[Check Employee Process Eligibility]
    S --> T[Check Daily Assignment Restriction]
    T --> U[Allocate Eligible Employees]

    U --> V{Minimum Staffing Met?}
    V -- Yes --> W[Save Working Assignments]
    V -- No --> X[Record Coverage Conflict]

    W --> Y{More Dates or Processes?}
    X --> Y

    Y -- Yes --> M
    Y -- No --> Z[Save Generated Roster to MongoDB]

    Z --> AA[Display Monthly Roster]
    AA --> AB{Coverage Conflicts Exist?}

    AB -- Yes --> AC[Review and Resolve Conflicts]
    AC --> AD[Update Roster]
    AB -- No --> AE[Review Final Roster]
    AD --> AE

    AE --> AF([End])
```

### Step-by-Step Algorithm

**Step 1: Data Collection**

Retrieve the required information:

- Employee details and assignments.
- Brand and process configurations.
- Process operating days.
- Minimum staffing requirements.
- Employee weekly offs.
- Leave and Comp-Off records.
- Public holiday information.

**Step 2: Month Selection**

The user selects the month and year for which the roster must be generated.

**Step 3: Process and Date Evaluation**

The system iterates through the selected month's dates and configured brand processes.

**Step 4: Employee Eligibility Check**

For each operating process, the system identifies eligible employees by checking:

- Employee's assigned brand and process.
- Employee's availability.
- Weekly-off restrictions.
- Approved leave and Comp-Off.
- Public holiday rules.
- Whether the employee already has an assignment on that date.

**Step 5: Employee Allocation**

Eligible employees are allocated to processes while respecting the daily assignment restriction and staffing requirements.

**Step 6: Coverage Conflict Detection**

The system compares available staffing against the minimum staffing requirement.

If the requirement is not satisfied, a coverage conflict is recorded for review.

**Step 7: Database Storage**

The generated roster and associated conflict information are saved in MongoDB.

**Step 8: Roster Display and Resolution**

The generated monthly roster is displayed in the application. Operations users can review assignments, identify coverage shortages and manually resolve conflicts.

---

## 5. Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Git
- Visual Studio Code

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

---

## 6. Deployment

| Component | Platform      | Configuration              |
| --------- | ------------- | -------------------------- |
| Frontend  | Vercel        | Root directory: `frontend` |
| Backend   | Render        | Root directory: `backend`  |
| Database  | MongoDB Atlas | Cloud database             |

The frontend communicates with the backend through REST APIs. The backend processes application requests and stores workforce and roster information in MongoDB Atlas.

**Production environment variables must be configured in the respective hosting dashboards.**

---

## 7. Future Enhancements

- Role-based authentication and authorization.
- Employee self-service portal.
- Automated notifications.
- Attendance management integration.

---

## 8. Author

**Mangesh Kanse**

GitHub: [@mangesh587](https://github.com/mangesh587)

**Project:** [Smart Roster Management System](https://smartroster-brown.vercel.app/)



---

