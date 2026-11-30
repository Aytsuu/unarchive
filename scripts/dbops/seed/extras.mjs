// Seeded dev users, moderator-queue submissions, proposals and project revisions.
const email = (name) => `${name.toLowerCase().normalize("NFKD").replace(/[^\w\s]/g, "").trim().replace(/\s+/g, ".")}@students.unarchive.test`
const user = (key, name, joined) => ({ key, name, email: email(name), joined })
export const newUsers = [
  user("andrea", "Andrea Mae Villanueva", "2026-02-14"),
  user("carlo", "Carlo Emmanuel Pascual", "2026-03-02"),
  user("johncarlo", "John Carlo Aquino", "2026-03-20"),
  user("patricia", "Patricia Anne Mendoza", "2026-04-08"),
  user("joshua", "Joshua Dela Cruz", "2026-04-27"),
  user("kristine", "Kristine Joy Bautista", "2026-05-11"),
  user("isabel", "Maria Isabel Lim", "2026-06-03"),
  user("bea", "Bea Camille Fernandez", "2026-06-19"),
  user("angelica", "Angelica Rose Castillo", "2026-02-25"),
  user("jerome", "Jerome Paul Navarro", "2026-03-09"),
  user("rafael", "Rafael Miguel Torres", "2026-05-30"),
  user("mark", "Mark Anthony Gonzales", "2026-04-15"),
  user("lea", "Lea Marie Ocampo", "2026-07-21"),
]

export const pendingSubmissions = [
  {
    owner: "rafael", daysAgo: 2, institution: "Mindanao State University", campus: "Iligan Institute of Technology",
    title: "Crowdsourced Safety Reporting for Habal-Habal Motorcycle Taxis in Rural Bukidnon",
    topics: ["Public Safety & Governance", "Smart Cities & IoT"], dateStarted: "2025-08", dateEnded: "2026-07",
    contributors: ["Rafael Miguel Torres", "Aileen Joy Sumampao"],
    links: ["https://github.com/msuiit-drrm/habal-safety-reports"],
    abstract: "Habal-habal motorcycle taxis are the only practical transport for many upland barangays in Bukidnon, but riders and passengers face frequent crashes on steep, unpaved roads. This study built an SMS and web reporting tool that lets passengers and riders report road hazards, near misses, and crashes, and maps the reports for the municipal disaster risk reduction office. A four-month pilot in two municipalities collected 612 reports, revealing hazard clusters that matched hospital injury records and guiding road repairs and rider safety seminars.",
  },
  {
    owner: "mina", daysAgo: 1, institution: "Caraga State University", campus: "Main",
    title: "Seaweed Farming Income Stability Under Rising Sea Surface Temperatures in Surigao del Norte",
    topics: ["Agriculture & Food", "Business & Finance", "Environment & Sustainability"], dateStarted: "2025-05", dateEnded: "2026-06",
    contributors: ["Mina Santos", "Rochelle Ann Lerio"],
    links: ["https://carsu.edu.ph/research/repository/2026-agri-0021"],
    abstract: "Seaweed farming supports thousands of coastal households in Surigao del Norte, but warmer waters are linked to ice-ice disease outbreaks that wipe out harvests. Combining satellite sea surface temperature records with harvest and income diaries from 140 farming households, this study measures how temperature anomalies affect yields and incomes, and evaluates coping strategies such as deeper planting, staggered cropping, and cooperative marketing.",
  },
  {
    owner: "joshua", daysAgo: 0, institution: "Technological Institute of the Philippines", campus: "Quezon City",
    title: "Face Recognition Attendance Systems in Philippine Universities: A Privacy Impact Assessment",
    topics: ["AI & Data Science", "Education & Learning", "Public Safety & Governance"], dateStarted: "2025-09", dateEnded: "2026-08",
    contributors: ["Joshua Dela Cruz", "Kristel Anne Ramos"],
    links: ["https://github.com/tipqc-learning-analytics/face-attendance-pia"],
    abstract: "Several universities have introduced face recognition to record class attendance. This study applies the National Privacy Commission's privacy impact assessment framework to three deployed systems, surveys 900 students about consent and trust, and tests the accuracy of the systems across lighting conditions and skin tones. It proposes safeguards including opt-out alternatives, retention limits, and on-device matching.",
  },
]

export const revisionSubmissions = [
  {
    owner: "isabel", daysAgo: 6, institution: "De La Salle University", campus: "Main",
    title: "Rooftop Hydroponic Lettuce Production for Urban Households in Manila",
    topics: ["Agriculture & Food", "Environment & Sustainability"], dateStarted: "2025-07", dateEnded: "2026-05",
    contributors: ["Maria Isabel Lim", "Carmela Joy Sison"],
    links: ["https://github.com/dlsu-urban-farm/rooftop-hydroponics"],
    abstract: "This project compares nutrient film technique and deep water culture hydroponic setups for growing lettuce on residential rooftops in Malate, Manila, measuring yield, water use, and costs over four growing cycles.",
    reason: "Thank you for the submission. Please add your adviser to the contributors, link the dataset or results instead of only the code repository, and expand the abstract to summarize the yield and cost results from the four growing cycles.",
  },
  {
    owner: "paolo", daysAgo: 3, institution: "Polytechnic University of the Philippines", campus: "Main",
    title: "Library Seat Occupancy Sensors for the PUP Ninoy Aquino Library",
    topics: ["Smart Cities & IoT", "Education & Learning"], dateStarted: "2025-08", dateEnded: "2026-06",
    contributors: ["Paolo Araneta", "Kyle Bryan Esguerra"],
    links: ["https://github.com/pup-mobility-lab/library-seat-sensors"],
    abstract: "Students often walk across campus only to find the library full. This project installs low-power occupancy sensors under study tables and publishes live seat availability on a web page and campus kiosks.",
    reason: "The project looks useful. Before approval, please describe how the occupancy data is anonymized and retained, add the date range of the sensor deployment results, and confirm the library's permission to publish the floor layout.",
  },
]

export const proposals = [
  { project: "P01", sender: "rafael", daysAgo: 9, message: "Hi Andrea! Our DRRM group in Iligan is looking at river sensors for the Mandulog River. Would you be open to a short call about how you set the street-level thresholds with the barangay officers? We could share our school evacuation simulation data in return." },
  { project: "P02", sender: "lea", daysAgo: 14, message: "Your field-photo approach helped a lot with our abaca grading model. We would like to try your MobileNetV3 training recipe on fiber images and cite your dataset. Could we coordinate on a joint short paper for the Bicol research conference?" },
  { project: "P09", sender: "jerome", daysAgo: 20, message: "We monitor cacao fermentation boxes with similar sensors. I think your battery sizing for cloudy days could help our cooperatives that dry beans in the rainy season. Interested in comparing notes on low-cost temperature probes?" },
  { project: "P17", sender: "isabel", daysAgo: 4, message: "Hello! I'm studying informal credit among sari-sari stores and Barangay Tulong looks like a great place to show residents how livelihood funds are allocated. Would your team be open to adding a livelihood program view for our partner barangay in Pasay?" },
]

// Second versions for three projects, to show version history on the detail page.
export const revisions = {
  P01: { afterDays: 21, apply: (values) => ({ ...values, links: [...values.links, "https://data.upd.edu.ph/datasets/bantay-baha-marikina-2025"] }) },
  P04: { afterDays: 30, apply: (values) => ({ ...values, links: [...values.links, "https://github.com/kwentong-bayan/teacher-worksheets"] }) },
  P17: { afterDays: 12, apply: (values, idOf) => ({ ...values, referenceProjectIds: [...values.referenceProjectIds, idOf("P21")] }) },
}
