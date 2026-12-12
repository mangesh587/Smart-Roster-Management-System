import "dotenv/config";
import mongoose from "mongoose";
import Employee from "./models/Employee.js";
import Brand from "./models/Brand.js";

const brandNames = ["Northstar", "UrbanCart", "Pawfect", "GlowHouse", "DailyBasket", "FitFuel", "HomeNest", "StyleLoop", "PureLeaf", "TechNova"];
const processNames = ["Customer Support", "Abandoned Cart", "NDR", "Retention"];
const pods = ["Alpha", "Beta", "Gamma", "Delta", "Omega"];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Employee.deleteMany({}), Brand.deleteMany({})]);

  const brands = await Brand.insertMany(brandNames.map((name, i) => ({
    name,
    pod: pods[i % pods.length],
    processes: processNames.slice(0, i % 3 === 0 ? 1 : (i % 3 === 1 ? 2 : 3)).map((process, p) => ({
      name: process,
      operatesOn: i % 3 === 0 ? [0,1,2,3,4,5,6] : (p === 0 ? [1,2,3,4,5,6] : [1,2,3,4,5]),
      holidaysOff: i % 2 === 0,
      minStaff: 1
    }))
  })));

  // Assessment sample pattern: 8/10 brands have one dedicated owner.
  // The remaining two brands have three employees each.
  const employees = [];
  for (let i = 0; i < 30; i++) {
    let assignments = [];
    if (i < 8) {
      assignments = [{ brand: brands[i]._id, processes: brands[i].processes.map(p => p.name) }];
    } else if (i >= 8 && i <= 10) {
      assignments = [{ brand: brands[8]._id, processes: brands[8].processes.map(p => p.name) }];
    } else if (i >= 11 && i <= 13) {
      assignments = [{ brand: brands[9]._id, processes: brands[9].processes.map(p => p.name) }];
    }
    employees.push({
      name: `Employee ${String(i + 1).padStart(2, "0")}`,
      email: `employee${i + 1}@example.com`,
      pod: pods[i % pods.length],
      role: i % 6 === 0 ? "Pod Lead" : (i >= 14 ? "Shared Resource Pool" : "Employee"),
      weeklyOffs: [[0],[1],[2],[3],[4],[5],[6]][i % 7],
      assignments
    });
  }

  await Employee.insertMany(employees);
  console.log(`Seeded ${employees.length} employees and ${brands.length} brands (8 single-resource brands, 2 multi-resource brands).`);
  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });
